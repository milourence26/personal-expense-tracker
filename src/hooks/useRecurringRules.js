import { useCallback, useState } from "react";
import { createSeedRecurringRules } from "../domain/recurring.js";

const STORAGE_KEY = "personal-expense-tracker:recurring:v1";

function loadRules() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch {
    // Fallback to seed recurring rules.
  }
  return createSeedRecurringRules();
}

function saveRules(rules) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(rules));
  } catch {
    // Ignore storage write errors.
  }
}

export function useRecurringRules() {
  const [rules, setRules] = useState(loadRules);

  const addRule = useCallback((ruleInput) => {
    const nextRule = {
      ...ruleInput,
      id: `rec_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      active: true,
    };
    setRules((prev) => {
      const next = [nextRule, ...prev];
      saveRules(next);
      return next;
    });
  }, []);

  const toggleRule = useCallback((id) => {
    setRules((prev) => {
      const next = prev.map((r) =>
        r.id === id ? { ...r, active: !r.active } : r,
      );
      saveRules(next);
      return next;
    });
  }, []);

  const deleteRule = useCallback((id) => {
    setRules((prev) => {
      const next = prev.filter((r) => r.id !== id);
      saveRules(next);
      return next;
    });
  }, []);

  const resetRules = useCallback(() => {
    const seeded = createSeedRecurringRules();
    saveRules(seeded);
    setRules(seeded);
  }, []);

  return { rules, addRule, toggleRule, deleteRule, resetRules };
}
