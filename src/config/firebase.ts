import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth, signInAnonymously } from 'firebase/auth';
import { FIREBASE_CONFIG } from './settings';

// Initialize Firebase
const app = initializeApp(FIREBASE_CONFIG);

// Initialize Firestore with named database
export const db = getFirestore(app, 'flashcard-db2');

// Initialize Auth
export const auth = getAuth(app);

// Sign in anonymously (call after passcode verified)
export async function signInAnonymousUser(): Promise<void> {
  try {
    await signInAnonymously(auth);
  } catch (error) {
    console.error('Anonymous auth error:', error);
  }
}
