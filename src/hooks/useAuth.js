import { useCallback, useEffect, useState } from "react";
import {
  EmailAuthProvider,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  linkWithCredential,
  linkWithPopup,
  onAuthStateChanged,
  signInWithCredential,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import { getFirebaseServices } from "../services/firebase.js";
import {
  mergeSnapshotIntoUser,
  snapshotUserCloudData,
} from "../services/migrateUserData.js";

const PROFILE_KEY = "personal-expense-tracker:guest-profile:v1";

function loadGuestName() {
  try {
    return window.localStorage.getItem(PROFILE_KEY) || "";
  } catch {
    return "";
  }
}

function buildMigrationNotice({
  migratedTransactions,
  migratedBudgets,
  migratedRules,
}) {
  const parts = [];
  if (migratedTransactions > 0) {
    parts.push(
      `${migratedTransactions} ${migratedTransactions === 1 ? "transaction" : "transactions"}`,
    );
  }
  if (migratedBudgets > 0) {
    parts.push(
      `${migratedBudgets} ${migratedBudgets === 1 ? "budget" : "budgets"}`,
    );
  }
  if (migratedRules > 0) {
    parts.push(
      `${migratedRules} recurring ${migratedRules === 1 ? "rule" : "rules"}`,
    );
  }
  if (parts.length === 0) return "";
  return `Merged ${parts.join(", ")} from your guest session into your account.`;
}

export function useAuth() {
  const services = getFirebaseServices();
  const isFirebase = Boolean(services?.auth);
  const [user, setUser] = useState(() => services?.auth?.currentUser ?? null);
  const [guestName, setGuestNameState] = useState(loadGuestName);
  const [authError, setAuthError] = useState("");
  const [migrationNotice, setMigrationNotice] = useState("");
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
      setMigrationNotice("");
      setBusy(true);
      try {
        const anonUid = services.auth.currentUser?.isAnonymous
          ? services.auth.currentUser.uid
          : null;
        const snapshot = anonUid
          ? await snapshotUserCloudData(services.db, anonUid)
          : null;

        const credential = await signInWithEmailAndPassword(
          services.auth,
          email,
          password,
        );

        if (snapshot && credential?.user?.uid && credential.user.uid !== anonUid) {
          const result = await mergeSnapshotIntoUser(
            services.db,
            credential.user.uid,
            snapshot,
          );
          const msg = buildMigrationNotice(result);
          if (msg) setMigrationNotice(msg);
        }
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
      setMigrationNotice("");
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
    setMigrationNotice("");
    setBusy(true);
    try {
      const provider = new GoogleAuthProvider();
      const currentUser = services.auth.currentUser;

      if (currentUser?.isAnonymous) {
        const anonUid = currentUser.uid;
        const snapshot = await snapshotUserCloudData(services.db, anonUid);

        try {
          // Upgrade anonymous session in-place if this Google account is new to the app.
          await linkWithPopup(currentUser, provider);
          return;
        } catch (linkErr) {
          if (linkErr?.code !== "auth/credential-already-in-use") {
            throw linkErr;
          }

          // Existing Google account: sign into it and merge any guest session data cleanly.
          const pendingCred = GoogleAuthProvider.credentialFromError(linkErr);
          const signedIn = pendingCred
            ? await signInWithCredential(services.auth, pendingCred)
            : await signInWithPopup(services.auth, provider);

          if (signedIn?.user?.uid && signedIn.user.uid !== anonUid) {
            const result = await mergeSnapshotIntoUser(
              services.db,
              signedIn.user.uid,
              snapshot,
            );
            const msg = buildMigrationNotice(result);
            if (msg) setMigrationNotice(msg);
          }
          return;
        }
      }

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
    setMigrationNotice("");
    await signOut(services.auth);
  }, [services]);

  const clearMigrationNotice = useCallback(() => {
    setMigrationNotice("");
  }, []);

  const displayLabel =
    user && !user.isAnonymous
      ? user.displayName || user.email || "Account"
      : guestName || "Account";

  return {
    isFirebase,
    user,
    guestName,
    displayLabel,
    authError,
    migrationNotice,
    clearMigrationNotice,
    busy,
    setGuestName,
    signInEmail,
    registerEmail,
    signInGoogle,
    logout,
  };
}
