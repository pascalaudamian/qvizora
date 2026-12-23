import { initializeApp } from 'firebase-admin/app';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { onDocumentCreated } from 'firebase-functions/v2/firestore';
import { z } from 'zod';
import {
  DATABASE_ID,
  MAX_MATCH_ELO_DELTA,
  MAX_MATCH_QCOINS_LIMIT,
  MAX_MATCH_SCORE_LIMIT,
  MAX_MATCH_XP_LIMIT,
  REWARD_SIGNING_SECRET,
  REWARD_SIGNING_SECRET_PREVIOUS,
  redeemRewardReceiptAtomic,
  getDb,
} from './scoring';
import { sendPushToUser } from './notifications';

initializeApp({ projectId: 'commanding-coil-k8f9p' });

const redeemReceiptSchema = z.object({
  receiptId: z.string().min(8).max(64).regex(/^rcpt_[a-f0-9]+$/i),
  keyVersion: z.string().min(1).max(16),
  roomCode: z.string().min(2).max(16).regex(/^[a-zA-Z0-9_-]+$/),
  matchId: z.string().min(2).max(64),
  score: z.number().int().min(0).max(MAX_MATCH_SCORE_LIMIT),
  xpAwarded: z.number().int().min(0).max(MAX_MATCH_XP_LIMIT),
  qCoinsAwarded: z.number().int().min(0).max(MAX_MATCH_QCOINS_LIMIT),
  ratingDelta: z.number().int().min(-MAX_MATCH_ELO_DELTA).max(MAX_MATCH_ELO_DELTA),
  issuedAt: z.number().int().positive(),
  expiresAt: z.number().int().positive(),
  signature: z.string().regex(/^[a-f0-9]{64}$/i),
});

/**
 * Callable Cloud Function: redeemMatchReward
 * Verifies the caller's Firebase ID token, validates the HMAC-SHA256 signature
 * against REWARD_SIGNING_SECRET (with optional REWARD_SIGNING_SECRET_PREVIOUS
 * rotation), checks expiry, prevents replay via reward_receipts, and atomically
 * credits Q-Coins, XP, level, and Elo MMR.
 */
export const redeemMatchReward = onCall(
  {
    region: 'europe-west2',
    secrets: [REWARD_SIGNING_SECRET, REWARD_SIGNING_SECRET_PREVIOUS],
  },
  async (request) => {
    if (!request.auth?.uid) {
      throw new HttpsError('unauthenticated', 'Sign in required to claim match rewards.');
    }
    const parsed = redeemReceiptSchema.safeParse(request.data);
    if (!parsed.success) {
      throw new HttpsError('invalid-argument', 'Malformed reward receipt payload.');
    }

    const secret = REWARD_SIGNING_SECRET.value();
    if (!secret || secret.length < 16) {
      throw new HttpsError('failed-precondition', 'Reward signing secret is not configured.');
    }
    const prevSecret = (() => {
      try {
        return REWARD_SIGNING_SECRET_PREVIOUS.value() || null;
      } catch {
        return null;
      }
    })();

    try {
      return await redeemRewardReceiptAtomic(
        {
          receiptId: parsed.data.receiptId,
          keyVersion: parsed.data.keyVersion,
          roomCode: parsed.data.roomCode,
          matchId: parsed.data.matchId,
          playerId: request.auth.uid,
          score: parsed.data.score,
          xpAwarded: parsed.data.xpAwarded,
          qCoinsAwarded: parsed.data.qCoinsAwarded,
          ratingDelta: parsed.data.ratingDelta,
          issuedAt: parsed.data.issuedAt,
          expiresAt: parsed.data.expiresAt,
        },
        parsed.data.signature,
        secret,
        prevSecret
      );
    } catch (err) {
      const code = err instanceof Error ? err.message : 'UNKNOWN';
      if (code === 'INVALID_SIGNATURE') {
        throw new HttpsError('permission-denied', 'Invalid reward signature.');
      }
      if (code === 'RECEIPT_EXPIRED') {
        throw new HttpsError('deadline-exceeded', 'Reward receipt has expired.');
      }
      if (code === 'RECEIPT_FUTURE_TIMESTAMP' || code === 'INVALID_RECEIPT_ID') {
        throw new HttpsError('invalid-argument', 'Invalid reward receipt metadata.');
      }
      if (code === 'REWARD_OUT_OF_BOUNDS' || code === 'MMR_DELTA_OUT_OF_BOUNDS') {
        throw new HttpsError('out-of-range', 'Reward payload exceeds server caps.');
      }
      if (code === 'PROFILE_NOT_FOUND') {
        throw new HttpsError('not-found', 'Player profile not found.');
      }
      throw new HttpsError('internal', 'Failed to redeem reward receipt.');
    }
  }
);

const inviteSchema = z.object({
  recipientUid: z.string().min(1).max(128).regex(/^[a-zA-Z0-9_-]+$/),
  roomCode: z.string().min(4).max(12).regex(/^[a-zA-Z0-9]+$/),
  type: z.enum(['room_invite', 'rematch_invite']).default('room_invite'),
});

/**
 * Callable Cloud Function: sendRoomInvitePush
 * Allows an authenticated player to send a rate-limited native push invite
 * (opening directly to qvizora://room/CODE) to an existing player.
 */
export const sendRoomInvitePush = onCall({ region: 'europe-west2' }, async (request) => {
  if (!request.auth?.uid) {
    throw new HttpsError('unauthenticated', 'Sign in required to invite friends.');
  }
  const parsed = inviteSchema.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', 'Invalid invite payload.');
  }
  if (parsed.data.recipientUid === request.auth.uid) {
    throw new HttpsError('invalid-argument', 'Cannot invite yourself.');
  }

  const db = getDb();
  const [senderSnap, recipientSnap] = await Promise.all([
    db.collection('users_public').doc(request.auth.uid).get(),
    db.collection('users_public').doc(parsed.data.recipientUid).get(),
  ]);
  if (!recipientSnap.exists || recipientSnap.data()?.isBanned === true) {
    throw new HttpsError('not-found', 'Recipient player not available.');
  }
  if (senderSnap.data()?.isBanned === true) {
    throw new HttpsError('permission-denied', 'Account is restricted from sending invites.');
  }

  // Cooldown guard: prevent duplicate spam invites from same sender -> recipient within 30s
  const code = parsed.data.roomCode.toUpperCase();
  const cooldownRef = db
    .collection('notifications')
    .where('recipientUid', '==', parsed.data.recipientUid)
    .where('roomCode', '==', code)
    .limit(5);
  const recentSameRoom = await cooldownRef.get();
  const now = Date.now();
  const spammed = recentSameRoom.docs.some((docSnap) => {
    const createdAt = docSnap.data().createdAt?.toMillis?.() || 0;
    return now - createdAt < 30_000;
  });
  if (spammed) {
    throw new HttpsError('resource-exhausted', 'An invite for this room was already sent recently.');
  }

  const senderName = String(senderSnap.data()?.username || 'A QVIZORA rival').slice(0, 24);
  const title =
    parsed.data.type === 'rematch_invite'
      ? `${senderName} challenged you to a rematch!`
      : `${senderName} invited you to a live match`;
  const body = `Tap to join room ${code} in QVIZORA now.`;

  return sendPushToUser({
    recipientUid: parsed.data.recipientUid,
    type: parsed.data.type,
    title,
    body,
    roomCode: code,
  });
});

/**
 * Firestore Trigger: onMatchRecorded
 * Fires when a completed match is saved to the named Firestore database and
 * keeps recipient push alerts synced.
 */
export const onMatchRecorded = onDocumentCreated(
  {
    region: 'europe-west2',
    database: DATABASE_ID,
    document: 'matches/{matchId}',
  },
  async (event) => {
    const data = event.data?.data();
    if (!data) return;
    if (!data.isRanked || !Array.isArray(data.participantIds)) return;

    const delta = Number(data.ratingDelta || 0);
    if (Math.abs(delta) >= 25 && Math.abs(delta) <= 60 && typeof data.ownerId === 'string') {
      await sendPushToUser({
        recipientUid: data.ownerId,
        type: 'season_reward',
        title: delta > 0 ? `+${delta} Elo Rating Gain!` : `${delta} Elo Rating Update`,
        body: `Your ranked match in ${String(data.category || 'All Categories')} is complete.`,
      });
    }
  }
);
