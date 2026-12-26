import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
  type Firestore,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);

function createFirestoreClient(): Firestore {
  if (typeof window === 'undefined') {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
  try {
    return initializeFirestore(
      app,
      {
        // Use long-polling in browsers to avoid WebChannel streaming hangs/drops
        // inside sandboxed iframes and buffering proxies that emit code=unavailable.
        experimentalForceLongPolling: true,
        experimentalLongPollingOptions: { timeoutSeconds: 20 },
      },
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
}

export const db = createFirestoreClient();
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: Array<{
      providerId?: string | null;
      email?: string | null;
    }>;
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

let connectionTested = false;
let onlineListenerRegistered = false;

function getFirestoreErrorCode(error: unknown): string | undefined {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const code = (error as { code?: unknown }).code;
    return typeof code === 'string' ? code : undefined;
  }
  return undefined;
}

export async function testConnection(retryCount = 0): Promise<void> {
  if (connectionTested && retryCount === 0) return;

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    if (!onlineListenerRegistered && typeof window !== 'undefined') {
      onlineListenerRegistered = true;
      window.addEventListener(
        'online',
        () => {
          onlineListenerRegistered = false;
          connectionTested = false;
          void testConnection();
        },
        { once: true }
      );
    }
    return;
  }

  connectionTested = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    const code = getFirestoreErrorCode(error);
    const message = error instanceof Error ? error.message : String(error);

    // Default-deny firestore.rules blocks /test/connection with permission-denied,
    // which confirms the Firestore backend is reachable and config is valid.
    if (code === 'permission-denied' || code === 'not-found') {
      return;
    }

    const isTransientOffline =
      code === 'unavailable' ||
      message.toLowerCase().includes('the client is offline') ||
      message.toLowerCase().includes('could not reach cloud firestore');

    if (isTransientOffline) {
      if (retryCount < 1 && typeof window !== 'undefined') {
        window.setTimeout(() => {
          void testConnection(retryCount + 1);
        }, 2500);
        return;
      }
      console.warn(
        'Cloud Firestore is temporarily unreachable; operating in offline mode until connectivity recovers.'
      );
      return;
    }

    console.error('Firebase configuration error:', code ?? 'unknown', message);
  }
}

void testConnection();
