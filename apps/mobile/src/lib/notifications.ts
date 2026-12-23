import { Platform } from 'react-native';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { db } from '../config/firebase';
import { parseRoomCodeFromUrl } from '@qvizora/shared';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

/**
 * Configure Android notification channels for match invites and alerts.
 */
async function ensureAndroidChannels(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync('qvizora-invites', {
    name: 'Room & Rematch Invites',
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 180, 120, 180],
    lightColor: '#22D3EE',
  });
  await Notifications.setNotificationChannelAsync('qvizora-matches', {
    name: 'Match & Season Alerts',
    importance: Notifications.AndroidImportance.DEFAULT,
    lightColor: '#F5B731',
  });
}

function toSafeTokenDocId(token: string): string {
  return token.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
}

/**
 * Request native push permission, obtain an Expo Push Token, and persist it
 * under /users_private/{uid}/push_tokens/{tokenId} (protected by Firestore rules).
 */
export async function registerForPushNotificationsAsync(uid: string): Promise<string | null> {
  if (!Device.isDevice) {
    return null;
  }

  await ensureAndroidChannels();

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  if (finalStatus !== 'granted') {
    return null;
  }

  const projectId =
    process.env.EXPO_PUBLIC_EAS_PROJECT_ID ||
    Constants.expoConfig?.extra?.eas?.projectId ||
    Constants.easConfig?.projectId;

  const tokenResult = await Notifications.getExpoPushTokenAsync(
    projectId && projectId !== 'replace-with-eas-project-id' ? { projectId } : undefined
  );
  const token = tokenResult.data;

  const docId = toSafeTokenDocId(token);
  const tokenRef = doc(db, 'users_private', uid, 'push_tokens', docId);
  const mutableFields = {
    token,
    platform: Platform.OS === 'ios' ? 'ios' : 'android',
    deviceName: (Device.modelName || 'Mobile Device').slice(0, 80),
    appVersion: String(Constants.expoConfig?.version || '1.0.0').slice(0, 32),
    enabled: true,
    updatedAt: serverTimestamp(),
  };

  const existing = await getDoc(tokenRef);
  if (existing.exists()) {
    // Only touch fields permitted by firestore.rules update allowlist
    await updateDoc(tokenRef, mutableFields);
  } else {
    await setDoc(tokenRef, {
      uid,
      ...mutableFields,
      createdAt: serverTimestamp(),
    });
  }

  return token;
}

/**
 * Subscribe to push notification taps and invoke `onRoomCode` with any room
 * deep-link payload contained in the notification.
 */
export function subscribeToNotificationDeepLinks(
  onRoomCode: (roomCode: string) => void
): () => void {
  const handleResponse = (response: Notifications.NotificationResponse | null) => {
    if (!response) return;
    const data = response.notification.request.content.data as Record<string, unknown> | undefined;
    const directCode = typeof data?.roomCode === 'string' ? data.roomCode : null;
    const urlCode = typeof data?.url === 'string' ? parseRoomCodeFromUrl(data.url) : null;
    const target = directCode || urlCode;
    if (target) onRoomCode(target.toUpperCase());
  };

  void Notifications.getLastNotificationResponseAsync().then(handleResponse);
  const subscription = Notifications.addNotificationResponseReceivedListener(handleResponse);
  return () => subscription.remove();
}
