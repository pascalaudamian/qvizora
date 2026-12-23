import crypto from 'crypto';

export const SUSPICIOUS_SPEED_THRESHOLD_MS = 320;
const MAX_AUDIT_EVENTS = 200;
const MAX_SEEN_NONCES = 15000;
const MAX_REDEEMED_RECEIPTS = 20000;
const DEFAULT_RECEIPT_TTL_MS = 1000 * 60 * 60 * 24; // 24 hours

export type AntiCheatEventKind =
  | 'rate_limit'
  | 'duplicate'
  | 'replay'
  | 'suspicious_speed'
  | 'auth_mismatch'
  | 'ws_flood'
  | 'receipt_invalid';

export type AntiCheatSeverity = 'low' | 'medium' | 'high';

export type AntiCheatAction =
  | 'logged'
  | 'flagged_for_review'
  | 'rejected'
  | 'rate_limited';

export interface AntiCheatAuditEvent {
  at: number;
  timestamp: string;
  kind: AntiCheatEventKind;
  playerId: string;
  matchId: string;
  detectionReason: string;
  detail: string;
  severity: AntiCheatSeverity;
  actionTaken: AntiCheatAction;
}

export interface SignedRewardReceipt {
  receiptId: string;
  keyVersion: string;
  roomCode: string;
  matchId: string;
  playerId: string;
  score: number;
  xpAwarded: number;
  qCoinsAwarded: number;
  ratingDelta: number;
  issuedAt: number;
  expiresAt: number;
  signature: string;
}

export interface RewardVerificationResult {
  ok: boolean;
  reason?: string;
  keyVersionUsed?: string;
  alreadyRedeemed?: boolean;
}

export class RateLimiter {
  private readonly buckets = new Map<string, number[]>();

  allow(key: string, maxRequests: number, windowMs: number, now: number = Date.now()): boolean {
    const cutoff = now - windowMs;
    const prev = this.buckets.get(key) || [];
    const recent = prev.filter((ts) => ts > cutoff);
    if (recent.length >= maxRequests) {
      this.buckets.set(key, recent);
      return false;
    }
    recent.push(now);
    this.buckets.set(key, recent);
    if (this.buckets.size > 6000) {
      this.prune(cutoff);
    }
    return true;
  }

  private prune(cutoff: number): void {
    for (const [k, list] of this.buckets.entries()) {
      const kept = list.filter((ts) => ts > cutoff);
      if (kept.length === 0) this.buckets.delete(k);
      else this.buckets.set(k, kept);
    }
  }
}

export class ReplayGuard {
  private readonly seenNonces = new Set<string>();
  private readonly nonceQueue: string[] = [];

  issueQuestionToken(): string {
    return crypto.randomBytes(16).toString('hex');
  }

  validateAndConsume(params: {
    expectedToken?: string | null;
    providedToken?: string;
    playerId: string;
    clientNonce?: string;
    requireToken: boolean;
  }): { ok: boolean; reason?: string } {
    if (params.expectedToken) {
      if (params.providedToken) {
        const expectedBuf = Buffer.from(params.expectedToken, 'utf8');
        const providedBuf = Buffer.from(params.providedToken, 'utf8');
        if (
          expectedBuf.length !== providedBuf.length ||
          !crypto.timingSafeEqual(expectedBuf, providedBuf)
        ) {
          return { ok: false, reason: 'Stale or mismatched question token.' };
        }
      } else if (params.requireToken) {
        return { ok: false, reason: 'Missing required question token.' };
      }
    }

    if (params.clientNonce) {
      const cleaned = params.clientNonce.trim().slice(0, 96);
      if (cleaned.length < 4) {
        return { ok: false, reason: 'Malformed replay nonce.' };
      }
      const compositeKey = `${params.playerId}:${cleaned}`;
      if (this.seenNonces.has(compositeKey)) {
        return { ok: false, reason: 'Replayed submission nonce detected.' };
      }
      this.seenNonces.add(compositeKey);
      this.nonceQueue.push(compositeKey);
      while (this.nonceQueue.length > MAX_SEEN_NONCES) {
        const oldest = this.nonceQueue.shift();
        if (oldest) this.seenNonces.delete(oldest);
      }
    }

    return { ok: true };
  }
}

export const MAX_MATCH_SCORE_LIMIT = 25000;
export const MAX_MATCH_XP_LIMIT = 1500;
export const MAX_MATCH_QCOINS_LIMIT = 250;
export const MAX_MATCH_ELO_DELTA = 60;

export class RewardReceiptSigner {
  private readonly currentSecret: Buffer;
  private readonly currentKeyVersion: string;
  private readonly previousSecret: Buffer | null;
  private readonly previousKeyVersion: string;
  private readonly usesEnvSecret: boolean;
  private readonly redeemedReceipts = new Map<string, number>();

  constructor(options?: {
    currentSecret?: string;
    previousSecret?: string;
    currentKeyVersion?: string;
    previousKeyVersion?: string;
  }) {
    const envSecret = (options?.currentSecret ?? process.env.REWARD_SIGNING_SECRET)?.trim();
    const prevEnvSecret = (
      options?.previousSecret ?? process.env.REWARD_SIGNING_SECRET_PREVIOUS
    )?.trim();

    if (envSecret && envSecret.length >= 16) {
      this.currentSecret = Buffer.from(envSecret, 'utf8');
      this.usesEnvSecret = true;
    } else {
      this.currentSecret = crypto.randomBytes(32);
      this.usesEnvSecret = false;
    }
    this.currentKeyVersion =
      (options?.currentKeyVersion ?? process.env.REWARD_SIGNING_KEY_VERSION)?.trim() || 'v1';

    if (prevEnvSecret && prevEnvSecret.length >= 16) {
      this.previousSecret = Buffer.from(prevEnvSecret, 'utf8');
      this.previousKeyVersion =
        (options?.previousKeyVersion ?? process.env.REWARD_SIGNING_PREVIOUS_KEY_VERSION)?.trim() ||
        'v0';
    } else {
      this.previousSecret = null;
      this.previousKeyVersion = '';
    }
  }

  hasPersistentSecret(): boolean {
    return this.usesEnvSecret;
  }

  hasRotationSecret(): boolean {
    return this.previousSecret !== null;
  }

  private buildCanonicalPayload(r: Omit<SignedRewardReceipt, 'signature'>): string {
    return [
      r.receiptId,
      r.keyVersion,
      r.matchId,
      r.roomCode,
      r.playerId,
      r.score,
      r.xpAwarded,
      r.qCoinsAwarded,
      r.ratingDelta,
      r.issuedAt,
      r.expiresAt,
    ].join('|');
  }

  private computeHmac(payload: string, secret: Buffer): string {
    return crypto.createHmac('sha256', secret).update(payload).digest('hex');
  }

  private safeCompareHex(a: string, b: string): boolean {
    if (typeof a !== 'string' || typeof b !== 'string') return false;
    if (!/^[0-9a-f]{64}$/i.test(a) || !/^[0-9a-f]{64}$/i.test(b)) return false;
    const bufA = Buffer.from(a.toLowerCase(), 'hex');
    const bufB = Buffer.from(b.toLowerCase(), 'hex');
    if (bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
  }

  signReceipt(params: {
    roomCode: string;
    matchId?: string;
    playerId: string;
    score: number;
    xpAwarded?: number;
    qCoinsAwarded?: number;
    ratingDelta?: number;
    issuedAt?: number;
    ttlMs?: number;
  }): SignedRewardReceipt {
    const issuedAt = params.issuedAt ?? Date.now();
    const expiresAt = issuedAt + Math.max(60_000, params.ttlMs ?? DEFAULT_RECEIPT_TTL_MS);
    const receiptId = `rcpt_${crypto.randomBytes(10).toString('hex')}`;
    const matchId = (params.matchId || `${params.roomCode}-${issuedAt}`).slice(0, 64);

    const unsigned: Omit<SignedRewardReceipt, 'signature'> = {
      receiptId,
      keyVersion: this.currentKeyVersion,
      roomCode: params.roomCode.slice(0, 16),
      matchId,
      playerId: params.playerId.slice(0, 128),
      score: Math.max(0, Math.min(MAX_MATCH_SCORE_LIMIT, Math.round(params.score))),
      xpAwarded: Math.max(0, Math.min(MAX_MATCH_XP_LIMIT, Math.round(params.xpAwarded ?? 0))),
      qCoinsAwarded: Math.max(
        0,
        Math.min(MAX_MATCH_QCOINS_LIMIT, Math.round(params.qCoinsAwarded ?? 0))
      ),
      ratingDelta: Math.max(
        -MAX_MATCH_ELO_DELTA,
        Math.min(MAX_MATCH_ELO_DELTA, Math.round(params.ratingDelta ?? 0))
      ),
      issuedAt,
      expiresAt,
    };

    const payload = this.buildCanonicalPayload(unsigned);
    const signature = this.computeHmac(payload, this.currentSecret);
    return { ...unsigned, signature };
  }

  verifyReceipt(
    receipt: Partial<SignedRewardReceipt>,
    now: number = Date.now()
  ): RewardVerificationResult {
    if (!receipt || typeof receipt !== 'object') {
      return { ok: false, reason: 'Missing receipt object.' };
    }
    if (
      typeof receipt.receiptId !== 'string' ||
      !receipt.receiptId.startsWith('rcpt_') ||
      typeof receipt.keyVersion !== 'string' ||
      typeof receipt.matchId !== 'string' ||
      typeof receipt.roomCode !== 'string' ||
      typeof receipt.playerId !== 'string' ||
      typeof receipt.signature !== 'string' ||
      typeof receipt.score !== 'number' ||
      typeof receipt.xpAwarded !== 'number' ||
      typeof receipt.qCoinsAwarded !== 'number' ||
      typeof receipt.ratingDelta !== 'number' ||
      typeof receipt.issuedAt !== 'number' ||
      typeof receipt.expiresAt !== 'number'
    ) {
      return { ok: false, reason: 'Malformed receipt payload.' };
    }

    if (
      receipt.score < 0 ||
      receipt.score > MAX_MATCH_SCORE_LIMIT ||
      receipt.xpAwarded < 0 ||
      receipt.xpAwarded > MAX_MATCH_XP_LIMIT ||
      receipt.qCoinsAwarded < 0 ||
      receipt.qCoinsAwarded > MAX_MATCH_QCOINS_LIMIT ||
      receipt.ratingDelta < -MAX_MATCH_ELO_DELTA ||
      receipt.ratingDelta > MAX_MATCH_ELO_DELTA
    ) {
      return { ok: false, reason: 'Reward amounts exceed server-authorized limits.' };
    }

    if (receipt.issuedAt > now + 60_000) {
      return { ok: false, reason: 'Receipt timestamp is in the future.' };
    }
    if (now > receipt.expiresAt) {
      return { ok: false, reason: 'Receipt has expired.' };
    }

    const payload = this.buildCanonicalPayload({
      receiptId: receipt.receiptId,
      keyVersion: receipt.keyVersion,
      roomCode: receipt.roomCode,
      matchId: receipt.matchId,
      playerId: receipt.playerId,
      score: receipt.score,
      xpAwarded: receipt.xpAwarded,
      qCoinsAwarded: receipt.qCoinsAwarded,
      ratingDelta: receipt.ratingDelta,
      issuedAt: receipt.issuedAt,
      expiresAt: receipt.expiresAt,
    });

    const expectedCurrent = this.computeHmac(payload, this.currentSecret);
    if (this.safeCompareHex(receipt.signature, expectedCurrent)) {
      return { ok: true, keyVersionUsed: this.currentKeyVersion };
    }

    if (this.previousSecret) {
      const expectedPrev = this.computeHmac(payload, this.previousSecret);
      if (this.safeCompareHex(receipt.signature, expectedPrev)) {
        return { ok: true, keyVersionUsed: this.previousKeyVersion };
      }
    }

    return { ok: false, reason: 'Invalid HMAC-SHA256 receipt signature.' };
  }

  redeemReceipt(
    receipt: Partial<SignedRewardReceipt>,
    expectedPlayerId: string,
    now: number = Date.now()
  ): RewardVerificationResult {
    const check = this.verifyReceipt(receipt, now);
    if (!check.ok) return check;
    if (receipt.playerId !== expectedPlayerId) {
      return { ok: false, reason: 'Receipt belongs to a different player.' };
    }
    const id = receipt.receiptId!;
    if (this.redeemedReceipts.has(id)) {
      return { ok: false, alreadyRedeemed: true, reason: 'Receipt already redeemed.' };
    }
    this.redeemedReceipts.set(id, now);
    if (this.redeemedReceipts.size > MAX_REDEEMED_RECEIPTS) {
      const oldestKey = this.redeemedReceipts.keys().next().value;
      if (oldestKey) this.redeemedReceipts.delete(oldestKey);
    }
    return check;
  }
}

export class AntiCheatGuard {
  readonly rateLimiter = new RateLimiter();
  readonly replayGuard = new ReplayGuard();
  readonly receiptSigner = new RewardReceiptSigner();

  private rateLimitedCount = 0;
  private duplicateRejectedCount = 0;
  private replayRejectedCount = 0;
  private suspiciousSpeedCount = 0;
  private readonly events: AntiCheatAuditEvent[] = [];

  recordEvent(
    kind: AntiCheatEventKind,
    playerId: string,
    detail: string,
    options?: {
      matchId?: string;
      severity?: AntiCheatSeverity;
      actionTaken?: AntiCheatAction;
    }
  ): void {
    if (kind === 'rate_limit' || kind === 'ws_flood') this.rateLimitedCount += 1;
    else if (kind === 'duplicate') this.duplicateRejectedCount += 1;
    else if (kind === 'replay' || kind === 'receipt_invalid') this.replayRejectedCount += 1;
    else if (kind === 'suspicious_speed') this.suspiciousSpeedCount += 1;

    const severity: AntiCheatSeverity =
      options?.severity ||
      (kind === 'replay' || kind === 'auth_mismatch' || kind === 'receipt_invalid'
        ? 'high'
        : kind === 'suspicious_speed' || kind === 'ws_flood'
        ? 'medium'
        : 'low');

    const actionTaken: AntiCheatAction =
      options?.actionTaken ||
      (kind === 'suspicious_speed'
        ? 'flagged_for_review'
        : kind === 'rate_limit' || kind === 'ws_flood'
        ? 'rate_limited'
        : 'rejected');

    const now = Date.now();
    this.events.unshift({
      at: now,
      timestamp: new Date(now).toISOString(),
      kind,
      playerId: playerId.slice(0, 48),
      matchId: (options?.matchId || 'n/a').slice(0, 64),
      detectionReason: detail.slice(0, 140),
      detail: detail.slice(0, 140),
      severity,
      actionTaken,
    });
    if (this.events.length > MAX_AUDIT_EVENTS) {
      this.events.length = MAX_AUDIT_EVENTS;
    }
  }

  // Response under 320ms is strictly a suspicious review signal, NEVER automatic ban proof
  isSuspiciousSpeed(responseMs: number): boolean {
    return Number.isFinite(responseMs) && responseMs >= 0 && responseMs < SUSPICIOUS_SPEED_THRESHOLD_MS;
  }

  getSummary() {
    return {
      rateLimitedCount: this.rateLimitedCount,
      duplicateRejectedCount: this.duplicateRejectedCount,
      replayRejectedCount: this.replayRejectedCount,
      suspiciousSpeedCount: this.suspiciousSpeedCount,
      recentEvents: this.events.slice(0, 50),
    };
  }
}
