export const SUPPORTED_CURRENCIES = [
  { code: "PHP", locale: "en-PH", label: "PHP (₱)" },
  { code: "USD", locale: "en-US", label: "USD ($)" },
  { code: "EUR", locale: "de-DE", label: "EUR (€)" },
  { code: "GBP", locale: "en-GB", label: "GBP (£)" },
  { code: "JPY", locale: "ja-JP", label: "JPY (¥)" },
];

export const CURRENCY_CONFIG = {
  code: "PHP",
  locale: "en-PH",
};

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

export function formatCurrency(
  amountCents,
  { showSign = false, currencyCode } = {},
) {
  const safeCents =
    Number.isFinite(amountCents) && amountCents !== 0 ? amountCents : 0;
  const formatted = getFormatter(currencyCode).format(safeCents / 100);
  if (showSign && safeCents > 0) {
    return `+${formatted}`;
  }
  return formatted;
}
