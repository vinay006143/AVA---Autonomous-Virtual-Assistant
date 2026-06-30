import { initializeApp } from 'firebase/app';
import { getAuth, signInWithPopup, GoogleAuthProvider, onAuthStateChanged, User } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

// Initialize Firebase App
const app = initializeApp(firebaseConfig);

// Initialize Auth
export const auth = getAuth(app);

// Initialize Firestore with the specific custom database ID
export const db = getFirestore(app, (firebaseConfig as any).firestoreDatabaseId || "(default)");

// Create Google Auth Provider
export const provider = new GoogleAuthProvider();

// Add the scopes required for Google Calendar, Gmail, and Google Tasks
provider.addScope('https://www.googleapis.com/auth/calendar.events');
provider.addScope('https://www.googleapis.com/auth/gmail.readonly');
provider.addScope('https://www.googleapis.com/auth/tasks');

// In-memory token store
let cachedAccessToken: string | null = null;
let isSigningIn = false;

// Initialize auth state listener
export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user) {
      // Check if we have a token stored in sessionStorage temporarily or we wait for login
      // Session storage is slightly persistent across reloads but let's follow the strict "in-memory only" guide
      // If cachedAccessToken is empty but user is logged in, we might need them to click sign in again, 
      // or we can store the token in-memory and ask for login on fresh start.
      if (cachedAccessToken) {
        if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
      } else {
        // Since Firebase token doesn't persist across full reload easily without popup, 
        // we can store it in sessionStorage or let them sign-in to restore the credentials token.
        // The skill says: "You MUST implement in-memory caching for the access token. Do NOT store the access token in localStorage or sessionStorage."
        // We will strictly follow this instruction!
        if (onAuthFailure) onAuthFailure();
      }
    } else {
      cachedAccessToken = null;
      if (onAuthFailure) onAuthFailure();
    }
  });
};

// Main Sign-in method
export const googleSignIn = async (): Promise<{ user: User; accessToken: string } | null> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Failed to get Google Access Token from Auth Result');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error: any) {
    console.error('Sign in error:', error);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

// Retrieve Token
export const getAccessToken = async (): Promise<string | null> => {
  return cachedAccessToken;
};

// Sign Out
export const logout = async () => {
  await auth.signOut();
  cachedAccessToken = null;
};
