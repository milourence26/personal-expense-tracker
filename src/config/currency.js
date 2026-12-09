export const BASE_CURRENCY = "PHP";

export const SUPPORTED_CURRENCIES = [
  { code: "PHP", locale: "en-PH", label: "PHP (₱)", symbol: "₱" },
  { code: "USD", locale: "en-US", label: "USD ($)", symbol: "$" },
  { code: "EUR", locale: "de-DE", label: "EUR (€)", symbol: "€" },
  { code: "GBP", locale: "en-GB", label: "GBP (£)", symbol: "£" },
  { code: "JPY", locale: "ja-JP", label: "JPY (¥)", symbol: "¥" },
];

// Fallback reference rates relative to 1 PHP when offline or before live fetch resolves.
export const DEFAULT_FX_RATES = Object.freeze({
  PHP: 1,
  USD: 0.0172,
  EUR: 0.0161,
  GBP: 0.0136,
  JPY: 2.65,
});

export const CURRENCY_CONFIG = {
  code: BASE_CURRENCY,
  locale: "en-PH",
};

let activeFxRates = { ...DEFAULT_FX_RATES };

const FORMATTER_CACHE = new Map();

function getFormatter(code = CURRENCY_CONFIG.code) {
  if (FORMATTER_CACHE.has(code)) {
    return FORMATTER_CACHE.get(code);
  }
  const meta =
    SUPPORTED_CURRENCIES.find((item) => item.code === code) ?? CURRENCY_CONFIG;
  const fmt = new Intl.NumberFormat(meta.locale, {
    style: "currency",
    currency: meta.code,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  FORMATTER_CACHE.set(meta.code, fmt);
  return fmt;
}

export function setActiveCurrency(code) {
  const match = SUPPORTED_CURRENCIES.find((item) => item.code === code);
  if (match) {
    CURRENCY_CONFIG.code = match.code;
    CURRENCY_CONFIG.locale = match.locale;
  }
}

export function setExchangeRates(ratesMap = {}) {
  const next = { ...DEFAULT_FX_RATES };
  for (const item of SUPPORTED_CURRENCIES) {
    const val = Number(ratesMap[item.code]);
    if (Number.isFinite(val) && val > 0) {
      next[item.code] = val;
    }
  }
  next[BASE_CURRENCY] = 1;
  activeFxRates = next;
}

export function getExchangeRate(code = CURRENCY_CONFIG.code, rates = activeFxRates) {
  const target = code || CURRENCY_CONFIG.code;
  if (target === BASE_CURRENCY) return 1;
  const rate = Number(rates?.[target]);
  if (Number.isFinite(rate) && rate > 0) return rate;
  return DEFAULT_FX_RATES[target] ?? 1;
}

export function convertFromBaseCents(
  amountCents,
  targetCode = CURRENCY_CONFIG.code,
  rates = activeFxRates,
) {
  if (!Number.isFinite(amountCents) || amountCents === 0) return 0;
  const rate = getExchangeRate(targetCode, rates);
  if (rate === 1) return Math.round(amountCents);
  return Math.round(amountCents * rate);
}

export function formatCurrency(
  amountCents,
  { showSign = false, currencyCode, convert = true, rates } = {},
) {
  const resolvedCode = currencyCode ?? CURRENCY_CONFIG.code;
  const safeBaseCents =
    Number.isFinite(amountCents) && amountCents !== 0 ? amountCents : 0;
  const displayCents = convert
    ? convertFromBaseCents(safeBaseCents, resolvedCode, rates ?? activeFxRates)
    : Math.round(safeBaseCents);
  const normalizedCents = displayCents === 0 ? 0 : displayCents;
  const formatted = getFormatter(resolvedCode).format(normalizedCents / 100);
  if (showSign && normalizedCents > 0) {
    return `+${formatted}`;
  }
  return formatted;
}
