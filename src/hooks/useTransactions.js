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

  const resetDemoData = useCallback(async () => {
    if (typeof repo.resetDemoData === "function") {
      setError("");
      await repo.resetDemoData();
    }
  }, [repo]);

  return {
    transactions,
    loading,
    error,
    mode: repo.mode,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    resetDemoData:
      typeof repo.resetDemoData === "function" ? resetDemoData : undefined,
  };
}
