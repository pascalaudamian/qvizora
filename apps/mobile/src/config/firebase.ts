import { initializeApp, getApps, getApp } from 'firebase/app';
import { initializeAuth, getAuth, getReactNativePersistence } from 'firebase/auth';
import { getFirestore, initializeFirestore } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Shared Firebase configuration matching web & Cloud Functions.
 * Only public client Firebase identifiers live here (never secrets).
 */
export const FIREBASE_CONFIG = {
  projectId: 'commanding-coil-k8f9p',
  appId: '1:59708658802:web:25da333cae519aa45b1eeb',
  apiKey: 'AIzaSyAIrC4k2J3lUw0JSCORSgYB_btj7znOyYw',
  authDomain: 'commanding-coil-k8f9p.firebaseapp.com',
  firestoreDatabaseId: 'ai-studio-8b5ad364-2a58-4d20-9f0b-2a91ee880643',
  storageBucket: 'commanding-coil-k8f9p.firebasestorage.app',
  messagingSenderId: '59708658802',
};

const app = getApps().length > 0 ? getApp() : initializeApp(FIREBASE_CONFIG);

export const auth = (() => {
  try {
    return initializeAuth(app, {
      persistence: getReactNativePersistence(AsyncStorage),
    });
  } catch {
    return getAuth(app);
  }
})();

/** Explicit named Firestore Enterprise database ID shared with web & Functions */
export const db = (() => {
  try {
    return initializeFirestore(
      app,
      {
        experimentalForceLongPolling: true,
        experimentalLongPollingOptions: { timeoutSeconds: 20 },
      },
      FIREBASE_CONFIG.firestoreDatabaseId
    );
  } catch {
    return getFirestore(app, FIREBASE_CONFIG.firestoreDatabaseId);
  }
})();
