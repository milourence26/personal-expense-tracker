import { useCallback, useState } from "react";
import { DEFAULT_DEMO_BUDGETS } from "../domain/budgets.js";

const STORAGE_KEY = "personal-expense-tracker:budgets:v1";

function loadBudgets() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch {
    // Fallback to default budgets.
  }
  return { ...DEFAULT_DEMO_BUDGETS };
}

function saveBudgets(budgets) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(budgets));
  } catch {
    // Ignore storage write errors.
  }
}

export function useBudgets() {
  const [budgets, setBudgets] = useState(loadBudgets);

  const setCategoryBudget = useCallback((categoryId, limitCents) => {
    setBudgets((prev) => {
      const next = { ...prev };
      if (!limitCents || limitCents <= 0) {
        delete next[categoryId];
      } else {
        next[categoryId] = limitCents;
      }
      saveBudgets(next);
      return next;
    });
  }, []);

  const resetBudgets = useCallback(() => {
    const fresh = { ...DEFAULT_DEMO_BUDGETS };
    saveBudgets(fresh);
    setBudgets(fresh);
  }, []);

  return { budgets, setCategoryBudget, resetBudgets };
}
