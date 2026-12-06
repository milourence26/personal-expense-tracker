import { useCallback, useEffect, useState } from "react";
import { doc, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import { DEFAULT_DEMO_BUDGETS } from "../domain/budgets.js";
import { getFirebaseServices } from "../services/firebase.js";

const STORAGE_KEY = "personal-expense-tracker:budgets:v2";

function loadLocalBudgets() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch {
    // Fallback cleanly to empty budgets.
  }
  return {};
}

function saveLocalBudgets(budgets) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(budgets));
  } catch {
    // Ignore storage write errors.
  }
}

export function useBudgets(userId = null) {
  const [budgets, setBudgets] = useState(loadLocalBudgets);

  useEffect(() => {
    if (!userId) return undefined;
    const services = getFirebaseServices();
    if (!services?.db) return undefined;

    const docRef = doc(services.db, "users", userId, "settings", "budgets");
    const unsubscribe = onSnapshot(
      docRef,
      (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.data();
          const limits =
            data?.limits &&
            typeof data.limits === "object" &&
            !Array.isArray(data.limits)
              ? data.limits
              : {};
          saveLocalBudgets(limits);
          setBudgets(limits);
        } else {
          setBudgets({});
        }
      },
      () => {
        // Keep local copy if Firestore read is unavailable.
      },
    );

    return () => unsubscribe();
  }, [userId]);

  const persistBudgets = useCallback(
    (next) => {
      saveLocalBudgets(next);
      if (!userId) return;
      const services = getFirebaseServices();
      if (!services?.db) return;
      const docRef = doc(services.db, "users", userId, "settings", "budgets");
      setDoc(
        docRef,
        { limits: next, updatedAt: serverTimestamp() },
        { merge: true },
      ).catch(() => {
        // Ignore transient offline sync errors; Firestore retries when online.
      });
    },
    [userId],
  );

  const setCategoryBudget = useCallback(
    (categoryId, limitCents) => {
      setBudgets((prev) => {
        const next = { ...prev };
        if (!limitCents || limitCents <= 0) {
          delete next[categoryId];
        } else {
          next[categoryId] = limitCents;
        }
        persistBudgets(next);
        return next;
      });
    },
    [persistBudgets],
  );

  const replaceBudgets = useCallback(
    (nextBudgets) => {
      const clean =
        nextBudgets &&
        typeof nextBudgets === "object" &&
        !Array.isArray(nextBudgets)
          ? { ...nextBudgets }
          : {};
      persistBudgets(clean);
      setBudgets(clean);
    },
    [persistBudgets],
  );

  const clearBudgets = useCallback(() => {
    replaceBudgets({});
  }, [replaceBudgets]);

  const loadSampleBudgets = useCallback(() => {
    replaceBudgets({ ...DEFAULT_DEMO_BUDGETS });
  }, [replaceBudgets]);

  return {
    budgets,
    setCategoryBudget,
    replaceBudgets,
    clearBudgets,
    loadSampleBudgets,
  };
}
