const MAX_AMOUNT_CENTS = 9999999999; // 99,999,999.99
const AMOUNT_REGEX = /^\d+(?:\.\d{1,2})?$/;

export function parseAmountToCents(raw) {
  if (raw === null || raw === undefined) return null;

  let text;
  if (typeof raw === "number") {
    if (!Number.isFinite(raw) || raw <= 0) return null;
    text = String(raw);
  } else if (typeof raw === "string") {
    text = raw.trim().replace(/,/g, "");
  } else {
    return null;
  }

  if (!AMOUNT_REGEX.test(text)) {
    return null;
  }

  const [wholePart, fracPart = ""] = text.split(".");
  const dollars = Number(wholePart);
  const cents = Number(fracPart.padEnd(2, "0"));
  if (!Number.isSafeInteger(dollars) || !Number.isSafeInteger(cents)) {
    return null;
  }

  const totalCents = dollars * 100 + cents;
  if (totalCents < 1 || totalCents > MAX_AMOUNT_CENTS) {
    return null;
  }

  return totalCents;
}

export function centsToInputString(amountCents) {
  const safe = Number.isInteger(amountCents) && amountCents >= 0 ? amountCents : 0;
  const whole = Math.floor(safe / 100);
  const frac = String(safe % 100).padStart(2, "0");
  return `${whole}.${frac}`;
}
