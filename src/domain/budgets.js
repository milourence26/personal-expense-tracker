import { getCategoryById } from "./categories.js";

export const DEFAULT_DEMO_BUDGETS = {
  housing: 1500000,
  food: 600000,
  utilities: 400000,
  transport: 250000,
};

export function computeBudgetProgress(transactions = [], budgets = {}) {
  const spentByCategory = new Map();
  for (const tx of transactions) {
    if (tx.type !== "expense") continue;
    const cents = Number.isInteger(tx.amountCents) ? tx.amountCents : 0;
    spentByCategory.set(
      tx.categoryId,
      (spentByCategory.get(tx.categoryId) ?? 0) + cents,
    );
  }

  return Object.entries(budgets)
    .filter(([, limitCents]) => Number.isInteger(limitCents) && limitCents > 0)
    .map(([categoryId, limitCents]) => {
      const category = getCategoryById(categoryId);
      const spentCents = spentByCategory.get(categoryId) ?? 0;
      const remainingCents = limitCents - spentCents;
      const percentage = Math.round((spentCents / limitCents) * 1000) / 10;
      const status =
        spentCents > limitCents
          ? "over"
          : percentage >= 80
            ? "warning"
            : "ok";

      return {
        categoryId,
        label: category?.label ?? categoryId,
        color: category?.color ?? "#64748B",
        limitCents,
        spentCents,
        remainingCents,
        percentage,
        status,
      };
    })
    .sort((a, b) => b.percentage - a.percentage);
}
