import { useCallback, useEffect, useMemo, useState } from "react";
import { getTransactionRepository } from "../services/transactionRepository.js";

export function useTransactions(customRepo) {
  const repo = useMemo(
    () => customRepo ?? getTransactionRepository(),
    [customRepo],
  );
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    setError("");
    const unsubscribe = repo.subscribe(
      (records) => {
        setTransactions(records);
        setLoading(false);
      },
      (err) => {
        setError(
          err instanceof Error
            ? err.message
            : "Failed to load transactions from storage.",
        );
        setLoading(false);
      },
    );

    return () => {
      if (typeof unsubscribe === "function") unsubscribe();
    };
  }, [repo]);

  const addTransaction = useCallback(
    async (payload) => {
      setError("");
      return repo.add(payload);
    },
    [repo],
  );

  const updateTransaction = useCallback(
    async (id, payload) => {
      setError("");
      return repo.update(id, payload);
    },
    [repo],
  );

  const deleteTransaction = useCallback(
    async (id) => {
      setError("");
      return repo.remove(id);
    },
    [repo],
  );

  const clearAllTransactions = useCallback(async () => {
    setError("");
    if (typeof repo.clearAll === "function") {
      await repo.clearAll();
      return;
    }
    for (const tx of transactions) {
      await repo.remove(tx.id);
    }
  }, [repo, transactions]);

  const loadSampleTransactions = useCallback(
    async (monthKey) => {
      setError("");
      if (typeof repo.loadSampleData === "function") {
        await repo.loadSampleData(monthKey);
      }
    },
    [repo],
  );

  return {
    transactions,
    loading,
    error,
    mode: repo.mode,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    clearAllTransactions,
    loadSampleTransactions:
      typeof repo.loadSampleData === "function"
        ? loadSampleTransactions
        : undefined,
  };
}
