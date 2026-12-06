import { initializeApp, getApps } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const REQUIRED_ENV_KEYS = [
  "VITE_FIREBASE_API_KEY",
  "VITE_FIREBASE_AUTH_DOMAIN",
  "VITE_FIREBASE_PROJECT_ID",
  "VITE_FIREBASE_APP_ID",
];

let cachedServices = null;

export function isFirebaseConfigured(env = import.meta.env ?? {}) {
  return REQUIRED_ENV_KEYS.every((key) => {
    const value = env[key];
    return typeof value === "string" && value.trim().length > 0;
  });
}

export function getFirebaseServices(env = import.meta.env ?? {}) {
  if (!isFirebaseConfigured(env)) {
    return null;
  }

  if (cachedServices) {
    return cachedServices;
  }

  const firebaseConfig = {
    apiKey: env.VITE_FIREBASE_API_KEY,
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || undefined,
    messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || undefined,
    appId: env.VITE_FIREBASE_APP_ID,
  };

  const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
  const db = getFirestore(app);
  const auth = getAuth(app);

  cachedServices = { app, db, auth };
  return cachedServices;
}
