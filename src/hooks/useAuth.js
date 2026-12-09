import { useCallback, useEffect, useState } from "react";
import {
  EmailAuthProvider,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  getRedirectResult,
  linkWithCredential,
  linkWithPopup,
  onAuthStateChanged,
  signInWithCredential,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from "firebase/auth";
import { getFirebaseServices } from "../services/firebase.js";
import {
  mergeSnapshotIntoUser,
  snapshotUserCloudData,
} from "../services/migrateUserData.js";

const PROFILE_KEY = "personal-expense-tracker:guest-profile:v1";
const PENDING_MIGRATION_KEY = "personal-expense-tracker:pending-migration:v1";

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

function savePendingMigration(payload) {
  try {
    window.sessionStorage.setItem(PENDING_MIGRATION_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors in restricted browsers.
  }
}

function consumePendingMigration() {
  try {
    const raw = window.sessionStorage.getItem(PENDING_MIGRATION_KEY);
    if (!raw) return null;
    window.sessionStorage.removeItem(PENDING_MIGRATION_KEY);
    return JSON.parse(raw);
  } catch {
    return null;
  }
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

  // Complete any redirect-based Google sign-in (mobile/in-app browser fallback)
  // and merge any snapshotted guest session data into the signed-in account.
  useEffect(() => {
    if (!services?.auth) return undefined;
    let active = true;
    getRedirectResult(services.auth)
      .then(async (result) => {
        if (!active || !result?.user?.uid) return;
        const pending = consumePendingMigration();
        if (pending && pending.anonUid !== result.user.uid) {
          const merged = await mergeSnapshotIntoUser(
            services.db,
            result.user.uid,
            pending.snapshot,
          );
          const msg = buildMigrationNotice(merged);
          if (active && msg) setMigrationNotice(msg);
        }
      })
      .catch((err) => {
        if (!active) return;
        if (err?.code && err.code !== "auth/no-current-user") {
          setAuthError(
            err instanceof Error ? err.message : "Google sign-in failed.",
          );
        }
      });
    return () => {
      active = false;
    };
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

      // IMPORTANT: Call linkWithPopup / signInWithPopup immediately inside the
      // user-click gesture with ZERO preceding `await` so iOS Safari allows the popup.
      if (currentUser?.isAnonymous) {
        const anonUid = currentUser.uid;
        try {
          await linkWithPopup(currentUser, provider);
          return;
        } catch (linkErr) {
          if (linkErr?.code === "auth/credential-already-in-use") {
            // Existing Google account: currentUser is STILL the anonymous user,
            // so we can snapshot guest data now and complete sign-in without a 2nd popup!
            const snapshot = await snapshotUserCloudData(services.db, anonUid);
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

          if (
            linkErr?.code === "auth/popup-blocked" ||
            linkErr?.code === "auth/operation-not-supported-in-this-environment"
          ) {
            const snapshot = await snapshotUserCloudData(services.db, anonUid);
            savePendingMigration({ anonUid, snapshot });
            await signInWithRedirect(services.auth, provider);
            return;
          }

          throw linkErr;
        }
      }

      try {
        await signInWithPopup(services.auth, provider);
      } catch (popupErr) {
        if (
          popupErr?.code === "auth/popup-blocked" ||
          popupErr?.code === "auth/operation-not-supported-in-this-environment"
        ) {
          await signInWithRedirect(services.auth, provider);
          return;
        }
        throw popupErr;
      }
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
