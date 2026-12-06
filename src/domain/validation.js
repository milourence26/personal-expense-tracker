import { getCategoryById, WALLETS } from "./categories.js";
import { parseAmountToCents } from "./money.js";

const ISO_DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

function isValidCalendarDate(dateStr) {
  if (typeof dateStr !== "string") return false;
  const match = ISO_DATE_REGEX.exec(dateStr.trim());
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;

  const check = new Date(Date.UTC(year, month - 1, day));
  return (
    check.getUTCFullYear() === year &&
    check.getUTCMonth() === month - 1 &&
    check.getUTCDate() === day
  );
}

export function validateTransactionInput(input = {}) {
  const errors = {};
  const type = input.type;
  if (type !== "income" && type !== "expense") {
    errors.type = "Choose either Income or Expense.";
  }

  const amountCents = parseAmountToCents(input.amount);
  if (amountCents === null) {
    errors.amount = "Enter a positive amount with up to 2 decimal places.";
  }

  const category = getCategoryById(input.categoryId);
  if (!category) {
    errors.categoryId = "Select a valid category.";
  } else if ((type === "income" || type === "expense") && category.type !== type) {
    errors.categoryId = `Selected category does not match ${type}.`;
  }

  const date = typeof input.date === "string" ? input.date.trim() : "";
  if (!isValidCalendarDate(date)) {
    errors.date = "Enter a valid date (YYYY-MM-DD).";
  }

  const description = typeof input.description === "string" ? input.description.trim() : "";
  if (description.length === 0) {
    errors.description = "Enter a short description for this transaction.";
  } else if (description.length > 120) {
    errors.description = "Description must be 120 characters or fewer.";
  }

  const note = typeof input.note === "string" ? input.note.trim() : "";
  if (note.length > 300) {
    errors.note = "Note must be 300 characters or fewer.";
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  const normalized = {
    type,
    amountCents,
    categoryId: category.id,
    date,
    description,
    note,
  };

  if (typeof input.wallet === "string" && WALLETS.includes(input.wallet.trim())) {
    normalized.wallet = input.wallet.trim();
  }

  return {
    valid: true,
    errors: {},
    normalized,
  };
}
