import { FieldValue } from 'firebase-admin/firestore';
import { getDb } from './scoring';

const EXPO_PUSH_ENDPOINT = 'https://exp.host/--/api/v2/push/send';

export interface ExpoPushPayload {
  recipientUid: string;
  type: 'room_invite' | 'rematch_invite' | 'turn_reminder' | 'season_reward' | 'tournament';
  title: string;
  body: string;
  roomCode?: string;
}

interface ExpoTicket {
  status: 'ok' | 'error';
  message?: string;
  details?: { error?: string };
}

function isExpoPushToken(token: string): boolean {
  return /^(ExponentPushToken|ExpoPushToken)\[[A-Za-z0-9_-]+\]$/.test(token);
}

/**
 * Send a native push notification to every enabled Expo device token belonging
 * to `recipientUid`, persist an in-app notification record, and automatically
 * prune stale `DeviceNotRegistered` tokens.
 */
export async function sendPushToUser(
  payload: ExpoPushPayload
): Promise<{ sent: number; pruned: number }> {
  const db = getDb();
  const safeCode = payload.roomCode
    ? payload.roomCode.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12)
    : undefined;
  const deepLink = safeCode ? `qvizora://room/${safeCode}` : undefined;

  // Store recipient-scoped in-app notification first
  await db.collection('notifications').add({
    recipientUid: payload.recipientUid,
    type: payload.type,
    title: payload.title.slice(0, 100),
    body: payload.body.slice(0, 240),
    ...(safeCode ? { roomCode: safeCode } : {}),
    ...(deepLink ? { deepLink } : {}),
    read: false,
    createdAt: FieldValue.serverTimestamp(),
  });

  const tokensSnap = await db
    .collection('users_private')
    .doc(payload.recipientUid)
    .collection('push_tokens')
    .where('enabled', '==', true)
    .limit(10)
    .get();

  if (tokensSnap.empty) return { sent: 0, pruned: 0 };

  const validDocs = tokensSnap.docs.filter((docSnap) => {
    const token = String(docSnap.data().token || '');
    return isExpoPushToken(token);
  });

  if (validDocs.length === 0) return { sent: 0, pruned: 0 };

  const messages = validDocs.map((docSnap) => ({
    to: String(docSnap.data().token),
    sound: 'default',
    title: payload.title.slice(0, 100),
    body: payload.body.slice(0, 240),
    channelId: payload.type === 'room_invite' || payload.type === 'rematch_invite'
      ? 'qvizora-invites'
      : 'qvizora-matches',
    data: {
      type: payload.type,
      ...(safeCode ? { roomCode: safeCode } : {}),
      ...(deepLink ? { url: deepLink } : {}),
    },
  }));

  const response = await fetch(EXPO_PUSH_ENDPOINT, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Accept-Encoding': 'gzip, deflate',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(messages),
  });

  if (!response.ok) {
    throw new Error(`Expo push API returned HTTP ${response.status}`);
  }

  const result = (await response.json()) as { data?: ExpoTicket[] };
  const tickets = result.data || [];
  let sent = 0;
  let pruned = 0;

  for (let i = 0; i < tickets.length; i++) {
    const ticket = tickets[i];
    if (ticket.status === 'ok') {
      sent += 1;
    } else if (ticket.details?.error === 'DeviceNotRegistered' && validDocs[i]) {
      await validDocs[i].ref.delete();
      pruned += 1;
    }
  }

  return { sent, pruned };
}
