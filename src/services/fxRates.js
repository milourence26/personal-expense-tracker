import {
  BASE_CURRENCY,
  DEFAULT_FX_RATES,
  SUPPORTED_CURRENCIES,
} from "../config/currency.js";

const FX_CACHE_KEY = "expense-tracker-fx-rates:v1";
const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours
const FX_API_URL =
  "https://api.frankfurter.dev/v1/latest?base=PHP&symbols=USD,EUR,GBP,JPY";

export function loadCachedFxRates(storage = typeof window !== "undefined" ? window.localStorage : null) {
  if (!storage) return null;
  try {
    const raw = storage.getItem(FX_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed === "object" &&
      parsed.rates &&
      typeof parsed.fetchedAt === "number"
    ) {
      return parsed;
    }
  } catch {
    // Ignore corrupted cache.
  }
  return null;
}

export function saveCachedFxRates(
  payload,
  storage = typeof window !== "undefined" ? window.localStorage : null,
) {
  if (!storage) return;
  try {
    storage.setItem(FX_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors.
  }
}

export function isFxCacheFresh(cached, now = Date.now()) {
  return Boolean(
    cached &&
      typeof cached.fetchedAt === "number" &&
      now - cached.fetchedAt < CACHE_TTL_MS,
  );
}

export async function fetchLiveFxRates(fetchImpl = typeof fetch === "function" ? fetch : null) {
  if (!fetchImpl) {
    return {
      rates: { ...DEFAULT_FX_RATES },
      date: null,
      source: "fallback",
      fetchedAt: Date.now(),
    };
  }

  const controller =
    typeof AbortController !== "undefined" ? new AbortController() : null;
  const timeoutId = controller
    ? setTimeout(() => controller.abort(), 5000)
    : null;

  try {
    const response = await fetchImpl(FX_API_URL, {
      signal: controller?.signal,
    });
    if (!response.ok) {
      throw new Error(`FX API HTTP ${response.status}`);
    }
    const data = await response.json();
    const nextRates = { ...DEFAULT_FX_RATES, [BASE_CURRENCY]: 1 };
    let validCount = 0;

    for (const item of SUPPORTED_CURRENCIES) {
      if (item.code === BASE_CURRENCY) continue;
      const val = Number(data?.rates?.[item.code]);
      if (Number.isFinite(val) && val > 0) {
        nextRates[item.code] = val;
        validCount += 1;
      }
    }

    if (validCount === 0) {
      throw new Error("FX API returned no valid rates.");
    }

    return {
      rates: nextRates,
      date: typeof data?.date === "string" ? data.date : null,
      source: "live",
      fetchedAt: Date.now(),
    };
  } catch {
    return {
      rates: { ...DEFAULT_FX_RATES },
      date: null,
      source: "fallback",
      fetchedAt: Date.now(),
    };
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}
