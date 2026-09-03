import { initializeApp, getApps } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyDxV-R3h1gRGCIedm7ydmu_I5ZRCSsZhKM",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "crest-816f1.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "crest-816f1",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "crest-816f1.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "625745446325",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:625745446325:web:bf293c145cffda6eb445fc",
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || "G-7X2Z3157MK"
};

export const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const db = getFirestore(app);
