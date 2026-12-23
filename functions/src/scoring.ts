import crypto from 'crypto';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { defineSecret } from 'firebase-functions/params';

export const REWARD_SIGNING_SECRET = defineSecret('REWARD_SIGNING_SECRET');
export const REWARD_SIGNING_SECRET_PREVIOUS = defineSecret('REWARD_SIGNING_SECRET_PREVIOUS');

export const DATABASE_ID = 'ai-studio-8b5ad364-2a58-4d20-9f0b-2a91ee880643';

export const MAX_MATCH_SCORE_LIMIT = 25000;
export const MAX_MATCH_XP_LIMIT = 1500;
export const MAX_MATCH_QCOINS_LIMIT = 250;
export const MAX_MATCH_ELO_DELTA = 60;

export function getDb() {
  return getFirestore(DATABASE_ID);
}

export type LeagueId = 'bronze' | 'silver' | 'gold' | 'diamond' | 'elite';

/** Matches src/shared/competitive.ts LEAGUE_DIVISIONS verbatim */
export function getLeagueForMmr(mmr: number): LeagueId {
  const safe = Math.max(0, Math.round(mmr || 0));
  if (safe >= 1900) return 'elite';
  if (safe >= 1600) return 'diamond';
  if (safe >= 1300) return 'gold';
  if (safe >= 1000) return 'silver';
  return 'bronze';
}

/** Matches src/shared/constants.ts calculateLevelFromXp verbatim */
export function calculateLevelFromXp(xp: number): number {
  const safeXp = Math.max(0, Math.floor(xp || 0));
  return Math.max(1, Math.min(500, Math.floor(safeXp / 500) + 1));
}

export function computeEloDelta(
  playerMmr: number,
  opponentMmr: number,
  score: 0 | 0.5 | 1,
  kFactor: number
): number {
  const expected = 1 / (1 + Math.pow(10, (opponentMmr - playerMmr) / 400));
  return Math.max(-MAX_MATCH_ELO_DELTA, Math.min(MAX_MATCH_ELO_DELTA, Math.round(kFactor * (score - expected))));
}

/** Canonical receipt matching src/server/antiCheat.ts SignedRewardReceipt verbatim */
export interface SignedRewardReceiptPayload {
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
}

export function buildCanonicalReceiptPayload(r: SignedRewardReceiptPayload): string {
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

export function signRewardPayload(r: SignedRewardReceiptPayload, secret: string): string {
  const canonical = buildCanonicalReceiptPayload(r);
  return crypto.createHmac('sha256', secret).update(canonical).digest('hex');
}

function safeCompareHex(a: string, b: string): boolean {
  if (!/^[a-f0-9]{64}$/i.test(a) || !/^[a-f0-9]{64}$/i.test(b)) return false;
  const bufA = Buffer.from(a.toLowerCase(), 'hex');
  const bufB = Buffer.from(b.toLowerCase(), 'hex');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function verifyRewardSignature(
  payload: SignedRewardReceiptPayload,
  signatureHex: string,
  currentSecret: string,
  previousSecret?: string | null
): boolean {
  const expectedCurrent = signRewardPayload(payload, currentSecret);
  if (safeCompareHex(expectedCurrent, signatureHex)) return true;
  if (previousSecret && previousSecret.length >= 16) {
    const expectedPrev = signRewardPayload(payload, previousSecret);
    if (safeCompareHex(expectedPrev, signatureHex)) return true;
  }
  return false;
}

/**
 * Authoritative, idempotent Firestore transaction that verifies a server-signed
 * reward receipt (matching server.ts antiCheat.ts format), checks expiry,
 * supports zero-downtime key rotation, rejects replay attacks, and atomically
 * credits player XP, level, Q-Coins, and Elo MMR.
 */
export async function redeemRewardReceiptAtomic(
  payload: SignedRewardReceiptPayload,
  signature: string,
  currentSecret: string,
  previousSecret?: string | null,
  now: number = Date.now()
): Promise<{ alreadyRedeemed: boolean; newBalance: number; newMmr: number; newLevel: number }> {
  if (!payload.receiptId.startsWith('rcpt_')) {
    throw new Error('INVALID_RECEIPT_ID');
  }
  if (payload.issuedAt > now + 60_000) {
    throw new Error('RECEIPT_FUTURE_TIMESTAMP');
  }
  if (now > payload.expiresAt) {
    throw new Error('RECEIPT_EXPIRED');
  }
  if (!verifyRewardSignature(payload, signature, currentSecret, previousSecret)) {
    throw new Error('INVALID_SIGNATURE');
  }
  if (
    payload.score < 0 ||
    payload.score > MAX_MATCH_SCORE_LIMIT ||
    payload.qCoinsAwarded < 0 ||
    payload.qCoinsAwarded > MAX_MATCH_QCOINS_LIMIT ||
    payload.xpAwarded < 0 ||
    payload.xpAwarded > MAX_MATCH_XP_LIMIT
  ) {
    throw new Error('REWARD_OUT_OF_BOUNDS');
  }
  if (Math.abs(payload.ratingDelta) > MAX_MATCH_ELO_DELTA) {
    throw new Error('MMR_DELTA_OUT_OF_BOUNDS');
  }

  const db = getDb();
  const receiptRef = db.collection('reward_receipts').doc(payload.receiptId);
  const profileRef = db.collection('users_public').doc(payload.playerId);

  return db.runTransaction(async (tx) => {
    const existingReceipt = await tx.get(receiptRef);
    if (existingReceipt.exists) {
      const profileSnap = await tx.get(profileRef);
      const data = profileSnap.data() || {};
      const xpVal = Number(data.xp || 0);
      return {
        alreadyRedeemed: true,
        newBalance: Number(data.qCoins || 0),
        newMmr: Number(data.mmr ?? 1000),
        newLevel: calculateLevelFromXp(xpVal),
      };
    }

    const profileSnap = await tx.get(profileRef);
    if (!profileSnap.exists) {
      throw new Error('PROFILE_NOT_FOUND');
    }
    const profile = profileSnap.data()!;
    const currentCoins = Number(profile.qCoins || 0);
    const currentXp = Number(profile.xp || 0);
    const currentMmr = Number(profile.mmr ?? 1000);
    const currentPeak = Number(profile.peakMmr ?? currentMmr);

    const nextCoins = Math.max(0, currentCoins + Math.round(payload.qCoinsAwarded));
    const nextXp = Math.max(0, currentXp + Math.round(payload.xpAwarded));
    const nextLevel = calculateLevelFromXp(nextXp);
    const nextMmr = Math.max(0, Math.min(5000, currentMmr + Math.round(payload.ratingDelta)));
    const nextPeak = Math.max(currentPeak, nextMmr);

    tx.set(receiptRef, {
      receiptId: payload.receiptId,
      keyVersion: payload.keyVersion,
      uid: payload.playerId,
      roomCode: payload.roomCode,
      matchId: payload.matchId,
      score: Math.round(payload.score),
      qCoins: Math.round(payload.qCoinsAwarded),
      xp: Math.round(payload.xpAwarded),
      ratingDelta: Math.round(payload.ratingDelta),
      signature,
      claimedAt: FieldValue.serverTimestamp(),
    });

    tx.update(profileRef, {
      qCoins: nextCoins,
      xp: nextXp,
      level: nextLevel,
      mmr: nextMmr,
      peakMmr: nextPeak,
      league: getLeagueForMmr(nextMmr),
      updatedAt: FieldValue.serverTimestamp(),
    });

    return { alreadyRedeemed: false, newBalance: nextCoins, newMmr: nextMmr, newLevel: nextLevel };
  });
}
