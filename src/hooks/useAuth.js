import { useCallback, useEffect, useState } from "react";
import {
  EmailAuthProvider,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  linkWithCredential,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import { getFirebaseServices } from "../services/firebase.js";

const PROFILE_KEY = "personal-expense-tracker:guest-profile:v1";

function loadGuestName() {
  try {
    return window.localStorage.getItem(PROFILE_KEY) || "";
  } catch {
    return "";
  }
}

export function useAuth() {
  const services = getFirebaseServices();
  const isFirebase = Boolean(services?.auth);
  const [user, setUser] = useState(() => services?.auth?.currentUser ?? null);
  const [guestName, setGuestNameState] = useState(loadGuestName);
  const [authError, setAuthError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!services?.auth) return undefined;
    const unsubscribe = onAuthStateChanged(services.auth, (nextUser) => {
      setUser(nextUser);
    });
    return () => unsubscribe();
  }, [services]);

  const setGuestName = useCallback((name) => {
    const clean = name.trim().slice(0, 40);
    setGuestNameState(clean);
    try {
      window.localStorage.setItem(PROFILE_KEY, clean);
    } catch {
      // Ignore storage errors.
    }
  }, []);

  const signInEmail = useCallback(
    async (email, password) => {
      if (!services?.auth) return;
      setAuthError("");
      setBusy(true);
      try {
        await signInWithEmailAndPassword(services.auth, email, password);
      } catch (err) {
        setAuthError(err instanceof Error ? err.message : "Sign-in failed.");
        throw err;
      } finally {
        setBusy(false);
      }
    },
    [services],
  );

  const registerEmail = useCallback(
    async (email, password) => {
      if (!services?.auth) return;
      setAuthError("");
      setBusy(true);
      try {
        if (services.auth.currentUser?.isAnonymous) {
          const cred = EmailAuthProvider.credential(email, password);
          await linkWithCredential(services.auth.currentUser, cred);
        } else {
          await createUserWithEmailAndPassword(services.auth, email, password);
        }
      } catch (err) {
        setAuthError(err instanceof Error ? err.message : "Sign-up failed.");
        throw err;
      } finally {
        setBusy(false);
      }
    },
    [services],
  );

  const signInGoogle = useCallback(async () => {
    if (!services?.auth) return;
    setAuthError("");
    setBusy(true);
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(services.auth, provider);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : "Google sign-in failed.",
      );
      throw err;
    } finally {
      setBusy(false);
    }
  }, [services]);

  const logout = useCallback(async () => {
    if (!services?.auth) return;
    setAuthError("");
    await signOut(services.auth);
  }, [services]);

  const displayLabel = user && !user.isAnonymous
    ? user.displayName || user.email || "Account"
    : guestName || "Account";

  return {
    isFirebase,
    user,
    guestName,
    displayLabel,
    authError,
    busy,
    setGuestName,
    signInEmail,
    registerEmail,
    signInGoogle,
    logout,
  };
}
