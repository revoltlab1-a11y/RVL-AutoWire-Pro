"use client";

import { getApps, initializeApp, type FirebaseApp } from "firebase/app";
import {
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
  type Auth,
  type User,
} from "firebase/auth";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export function isFirebaseConfigured(): boolean {
  return Boolean(
    firebaseConfig.apiKey &&
      firebaseConfig.authDomain &&
      firebaseConfig.projectId &&
      firebaseConfig.appId
  );
}

let cachedApp: FirebaseApp | null = null;
let cachedAuth: Auth | null = null;

export function getFirebaseApp(): FirebaseApp {
  if (!isFirebaseConfigured()) {
    throw new Error(
      "Google / Firebase is not configured yet. Add NEXT_PUBLIC_FIREBASE_* keys in Netlify Environment Variables."
    );
  }
  if (!cachedApp) {
    cachedApp = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
  }
  return cachedApp;
}

function getFirebaseAuth(): Auth {
  const app = getFirebaseApp();
  if (!cachedAuth) {
    cachedAuth = getAuth(app);
    setPersistence(cachedAuth, browserLocalPersistence).catch(() => undefined);
  }
  return cachedAuth;
}

export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const raw = process.env.NEXT_PUBLIC_ADMIN_EMAILS || "revoltlab1@gmail.com";
  const allowList = raw
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  return allowList.includes(email.trim().toLowerCase());
}

export function warmUpFirebaseAuth(): void {
  if (!isFirebaseConfigured()) return;
  try {
    getFirebaseAuth();
  } catch {
    // Ignore warmup failure
  }
}

export async function signInWithGoogleFirebase(): Promise<User | null> {
  const auth = getFirebaseAuth();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });

  try {
    const cred = await signInWithPopup(auth, provider);
    return cred.user;
  } catch (err) {
    const code = (err as { code?: string })?.code ?? "";
    if (
      code === "auth/popup-blocked" ||
      code === "auth/operation-not-supported-in-this-environment"
    ) {
      // Mobile browsers (especially iOS Safari / PWA) block popups; use full-page redirect
      await signInWithRedirect(auth, provider);
      return null;
    }
    throw err;
  }
}

export async function completeGoogleRedirectIfPending(): Promise<User | null> {
  if (!isFirebaseConfigured()) return null;
  const auth = getFirebaseAuth();
  const result = await getRedirectResult(auth);
  if (result?.user) {
    return result.user;
  }
  if (auth.currentUser) {
    return auth.currentUser;
  }
  return await new Promise<User | null>((resolve) => {
    const timer = setTimeout(() => {
      unsub();
      resolve(null);
    }, 1200);
    const unsub = onAuthStateChanged(auth, (user) => {
      if (user) {
        clearTimeout(timer);
        unsub();
        resolve(user);
      }
    });
  });
}

export async function signInWithEmailFirebase(
  email: string,
  password: string
): Promise<User> {
  const auth = getFirebaseAuth();
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return cred.user;
}

export async function registerWithEmailFirebase(params: {
  email: string;
  password: string;
  displayName: string;
}): Promise<User> {
  const auth = getFirebaseAuth();
  const cred = await createUserWithEmailAndPassword(
    auth,
    params.email.trim(),
    params.password
  );
  if (params.displayName.trim()) {
    await updateProfile(cred.user, { displayName: params.displayName.trim() }).catch(
      () => undefined
    );
  }
  return cred.user;
}

export async function sendFirebasePasswordReset(email: string): Promise<void> {
  const auth = getFirebaseAuth();
  await sendPasswordResetEmail(auth, email.trim());
}

export async function signOutFirebase(): Promise<void> {
  if (!isFirebaseConfigured()) return;
  try {
    const auth = getFirebaseAuth();
    await signOut(auth);
  } catch {
    // Ignore signout error when offline
  }
}
