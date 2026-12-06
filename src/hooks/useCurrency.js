import { useEffect, useState } from "react";
import {
  SUPPORTED_CURRENCIES,
  setActiveCurrency,
} from "../config/currency.js";

const STORAGE_KEY = "expense-tracker-currency";

function getInitialCurrency() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (SUPPORTED_CURRENCIES.some((c) => c.code === saved)) {
      setActiveCurrency(saved);
      return saved;
    }
  } catch {
    // Ignore storage failures.
  }
  setActiveCurrency("PHP");
  return "PHP";
}

export function useCurrency() {
  const [currency, setCurrencyState] = useState(getInitialCurrency);

  useEffect(() => {
    setActiveCurrency(currency);
    try {
      window.localStorage.setItem(STORAGE_KEY, currency);
    } catch {
      // Ignore storage failures.
    }
  }, [currency]);

  const setCurrency = (nextCode) => {
    if (!SUPPORTED_CURRENCIES.some((c) => c.code === nextCode)) return;
    setActiveCurrency(nextCode);
    setCurrencyState(nextCode);
  };

  return { currency, setCurrency };
}
