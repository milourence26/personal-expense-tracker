import { createSeedTransactions } from "./seedData.js";
import { getCurrentMonthKey } from "../domain/analytics.js";

const DEFAULT_STORAGE_KEY = "personal-expense-tracker:transactions:v2";

function getDefaultStorage() {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Restricted environments (e.g. sandboxed iframes) may deny localStorage access.
  }
  const memory = new Map();
  return {
    getItem: (k) => (memory.has(k) ? memory.get(k) : null),
    setItem: (k, v) => memory.set(k, String(v)),
    removeItem: (k) => memory.delete(k),
  };
}

function generateId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `tx_${crypto.randomUUID()}`;
  }
  return `tx_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isValidStoredArray(parsed) {
  return (
    Array.isArray(parsed) &&
    parsed.every(
      (item) =>
        item &&
        typeof item === "object" &&
        typeof item.id === "string" &&
        item.id.length > 0 &&
        (item.type === "income" || item.type === "expense") &&
        Number.isInteger(item.amountCents) &&
        item.amountCents > 0 &&
        typeof item.categoryId === "string" &&
        item.categoryId.length > 0 &&
        typeof item.date === "string" &&
        ISO_DATE_RE.test(item.date) &&
        typeof item.description === "string" &&
        item.description.trim().length > 0,
    )
  );
}

export function createLocalTransactionRepo(
  storage = getDefaultStorage(),
  storageKey = DEFAULT_STORAGE_KEY,
  anchorMonthKey = getCurrentMonthKey(),
  options = {},
) {
  const { seedOnEmpty = false } = options;
  const subscribers = new Set();

  function loadRecords() {
    try {
      const raw = storage.getItem(storageKey);
      if (raw !== null) {
        const parsed = JSON.parse(raw);
        if (isValidStoredArray(parsed)) {
          return parsed;
        }
      }
    } catch {
      // Corrupted storage falls back cleanly to an empty real-data workspace.
    }
    const initial = seedOnEmpty ? createSeedTransactions(anchorMonthKey) : [];
    saveRecords(initial);
    return initial;
  }

  function saveRecords(records) {
    try {
      storage.setItem(storageKey, JSON.stringify(records));
    } catch {
      // Ignore storage quota errors in restricted environments.
    }
  }

  let items = loadRecords();

  function emit() {
    const snapshot = items.map((tx) => ({ ...tx }));
    for (const listener of subscribers) {
      listener(snapshot);
    }
  }

  return {
    mode: "local",
    subscribe(onData) {
      subscribers.add(onData);
      onData(items.map((tx) => ({ ...tx })));
      return () => {
        subscribers.delete(onData);
      };
    },
    async add(payload) {
      const now = Date.now();
      const record = {
        ...payload,
        id: generateId(),
        createdAt: now,
        updatedAt: now,
      };
      items = [record, ...items];
      saveRecords(items);
      emit();
      return { ...record };
    },
    async update(id, payload) {
      const now = Date.now();
      let updatedRecord = null;
      items = items.map((tx) => {
        if (tx.id !== id) return tx;
        updatedRecord = {
          ...tx,
          ...payload,
          id: tx.id,
          createdAt: tx.createdAt,
          updatedAt: now,
        };
        return updatedRecord;
      });
      if (!updatedRecord) {
        throw new Error(`Transaction "${id}" not found.`);
      }
      saveRecords(items);
      emit();
      return { ...updatedRecord };
    },
    async remove(id) {
      items = items.filter((tx) => tx.id !== id);
      saveRecords(items);
      emit();
    },
    async clearAll() {
      items = [];
      saveRecords(items);
      emit();
    },
    async loadSampleData(targetMonthKey = anchorMonthKey) {
      items = createSeedTransactions(targetMonthKey);
      saveRecords(items);
      emit();
    },
  };
}
