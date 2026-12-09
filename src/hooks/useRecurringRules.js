import { useCallback, useEffect, useState } from "react";
import { doc, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import { createSeedRecurringRules } from "../domain/recurring.js";
import { getFirebaseServices } from "../services/firebase.js";

const STORAGE_KEY = "personal-expense-tracker:recurring:v2";
const AUTOPOST_KEY = "personal-expense-tracker:autopost:v1";

function loadAutoPostPref() {
  try {
    const raw = window.localStorage.getItem(AUTOPOST_KEY);
    if (raw === "0") return false;
  } catch {
    // Default enabled.
  }
  return true;
}

function loadLocalRules() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch {
    // Fallback cleanly to empty recurring rules.
  }
  return [];
}

function saveLocalRules(rules) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(rules));
  } catch {
    // Ignore storage write errors.
  }
}

export function useRecurringRules(userId = null) {
  const [rules, setRules] = useState(loadLocalRules);
  const [autoPostEnabled, setAutoPostEnabled] = useState(loadAutoPostPref);

  const toggleAutoPost = useCallback(() => {
    setAutoPostEnabled((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(AUTOPOST_KEY, next ? "1" : "0");
      } catch {
        // Ignore storage write errors.
      }
      return next;
    });
  }, []);

  useEffect(() => {
    if (!userId) return undefined;
    const services = getFirebaseServices();
    if (!services?.db) return undefined;

    const docRef = doc(services.db, "users", userId, "settings", "recurring");
    const unsubscribe = onSnapshot(
      docRef,
      (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.data();
          const remoteRules = Array.isArray(data?.rules) ? data.rules : [];
          saveLocalRules(remoteRules);
          setRules(remoteRules);
        } else {
          setRules([]);
        }
      },
      () => {
        // Keep local copy if Firestore read is unavailable.
      },
    );

    return () => unsubscribe();
  }, [userId]);

  const persistRules = useCallback(
    (next) => {
      saveLocalRules(next);
      if (!userId) return;
      const services = getFirebaseServices();
      if (!services?.db) return;
      const docRef = doc(services.db, "users", userId, "settings", "recurring");
      setDoc(
        docRef,
        { rules: next, updatedAt: serverTimestamp() },
        { merge: true },
      ).catch(() => {
        // Ignore transient offline sync errors.
      });
    },
    [userId],
  );

  const addRule = useCallback(
    (ruleInput) => {
      const nextRule = {
        ...ruleInput,
        id: `rec_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        active: true,
      };
      setRules((prev) => {
        const next = [nextRule, ...prev];
        persistRules(next);
        return next;
      });
    },
    [persistRules],
  );

  const toggleRule = useCallback(
    (id) => {
      setRules((prev) => {
        const next = prev.map((r) =>
          r.id === id ? { ...r, active: !r.active } : r,
        );
        persistRules(next);
        return next;
      });
    },
    [persistRules],
  );

  const deleteRule = useCallback(
    (id) => {
      setRules((prev) => {
        const next = prev.filter((r) => r.id !== id);
        persistRules(next);
        return next;
      });
    },
    [persistRules],
  );

  const replaceRules = useCallback(
    (nextRules) => {
      const clean = Array.isArray(nextRules) ? [...nextRules] : [];
      persistRules(clean);
      setRules(clean);
    },
    [persistRules],
  );

  const clearRules = useCallback(() => {
    replaceRules([]);
  }, [replaceRules]);

  const loadSampleRules = useCallback(() => {
    replaceRules(createSeedRecurringRules());
  }, [replaceRules]);

  return {
    rules,
    autoPostEnabled,
    toggleAutoPost,
    addRule,
    toggleRule,
    deleteRule,
    replaceRules,
    clearRules,
    loadSampleRules,
  };
}
