export const CURRENCY_CONFIG = {
  code: "PHP",
  locale: "en-PH",
};

const formatter = new Intl.NumberFormat(CURRENCY_CONFIG.locale, {
  style: "currency",
  currency: CURRENCY_CONFIG.code,
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatCurrency(amountCents, { showSign = false } = {}) {
  const safeCents =
    Number.isFinite(amountCents) && amountCents !== 0 ? amountCents : 0;
  const formatted = formatter.format(safeCents / 100);
  if (showSign && safeCents > 0) {
    return `+${formatted}`;
  }
  return formatted;
}
