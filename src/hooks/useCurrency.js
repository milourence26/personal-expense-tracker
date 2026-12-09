import { useEffect, useState } from "react";
import {
  BASE_CURRENCY,
  DEFAULT_FX_RATES,
  SUPPORTED_CURRENCIES,
  getExchangeRate,
  setActiveCurrency,
  setExchangeRates,
} from "../config/currency.js";
import {
  fetchLiveFxRates,
  isFxCacheFresh,
  loadCachedFxRates,
  saveCachedFxRates,
} from "../services/fxRates.js";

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
  setActiveCurrency(BASE_CURRENCY);
  return BASE_CURRENCY;
}

function getInitialFxState() {
  const cached = loadCachedFxRates();
  if (cached?.rates) {
    setExchangeRates(cached.rates);
    return {
      rates: cached.rates,
      date: cached.date ?? null,
      source: cached.source ?? "live",
    };
  }
  setExchangeRates(DEFAULT_FX_RATES);
  return {
    rates: { ...DEFAULT_FX_RATES },
    date: null,
    source: "fallback",
  };
}

export function useCurrency() {
  const [currency, setCurrencyState] = useState(getInitialCurrency);
  const [fxState, setFxState] = useState(getInitialFxState);

  useEffect(() => {
    setActiveCurrency(currency);
    try {
      window.localStorage.setItem(STORAGE_KEY, currency);
    } catch {
      // Ignore storage failures.
    }
  }, [currency]);

  useEffect(() => {
    // Skip network requests inside Vitest / test environments.
    if (import.meta.env?.MODE === "test") return undefined;

    const cached = loadCachedFxRates();
    if (isFxCacheFresh(cached)) return undefined;

    let active = true;
    fetchLiveFxRates().then((result) => {
      if (!active) return;
      if (result.source === "live") {
        setExchangeRates(result.rates);
        saveCachedFxRates(result);
        setFxState({
          rates: result.rates,
          date: result.date,
          source: "live",
        });
      }
    });

    return () => {
      active = false;
    };
  }, []);

  const setCurrency = (nextCode) => {
    if (!SUPPORTED_CURRENCIES.some((c) => c.code === nextCode)) return;
    setActiveCurrency(nextCode);
    setCurrencyState(nextCode);
  };

  const activeRate = getExchangeRate(currency, fxState.rates);

  return {
    currency,
    setCurrency,
    fxRates: fxState.rates,
    fxDate: fxState.date,
    fxSource: fxState.source,
    activeRate,
  };
}
