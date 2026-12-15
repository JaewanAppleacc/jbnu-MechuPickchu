import { getApp, getApps, initializeApp } from 'firebase/app';
import { connectAuthEmulator, createUserWithEmailAndPassword, getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore';

const env = import.meta.env;
const emulator = env.VITE_USE_FIREBASE_EMULATORS === 'true'
  || (env.DEV && env.VITE_USE_FIREBASE_EMULATORS !== 'false' && !env.VITE_FIREBASE_PROJECT_ID);
const configuration = emulator ? {
  apiKey: 'demo-local-key', projectId: 'demo-jbnu-campus', appId: '1:1:web:jbnu-demo',
} : {
  apiKey: env.VITE_FIREBASE_API_KEY, projectId: env.VITE_FIREBASE_PROJECT_ID,
  appId: env.VITE_FIREBASE_APP_ID, authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
};

export const firebaseStatus = emulator ? 'emulator' : configuration.apiKey && configuration.projectId && configuration.appId ? 'cloud' : 'unconfigured';
const initialized = getApps().length > 0;
const app = firebaseStatus === 'unconfigured' ? null : initialized ? getApp() : initializeApp(configuration);
const auth = app && getAuth(app);
export const db = app && getFirestore(app);

if (app && emulator && !initialized) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
}

export const mealAuth = auth && {
  watch: (onUser) => onAuthStateChanged(auth, onUser),
  signIn: (email, password) => signInWithEmailAndPassword(auth, email, password),
  signUp: (email, password) => createUserWithEmailAndPassword(auth, email, password),
  signOut: () => signOut(auth),
};
