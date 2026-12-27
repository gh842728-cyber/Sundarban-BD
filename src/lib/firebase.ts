import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getFirestore,
  initializeFirestore,
  memoryLocalCache,
  Firestore,
} from 'firebase/firestore';
import { getStorage, FirebaseStorage } from 'firebase/storage';
import firebaseConfig from '../../firebase-applet-config.json';

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
const databaseId = firebaseConfig.firestoreDatabaseId || '(default)';

let db: Firestore;
try {
  db = initializeFirestore(
    app,
    {
      experimentalAutoDetectLongPolling: true,
      localCache: memoryLocalCache(),
    },
    databaseId
  );
} catch {
  db = getFirestore(app, databaseId);
}

let storage: FirebaseStorage | null = null;
try {
  storage = getStorage(app);
} catch {
  storage = null;
}

export { db, storage };
export default app;
