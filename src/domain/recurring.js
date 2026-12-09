export function createSeedRecurringRules() {
  return [
    {
      id: "rec-salary",
      type: "income",
      amountCents: 4500000,
      categoryId: "salary",
      description: "Monthly software developer salary",
      note: "Auto-posted payroll",
      wallet: "Bank",
      dayOfMonth: 1,
      active: true,
    },
    {
      id: "rec-rent",
      type: "expense",
      amountCents: 1450000,
      categoryId: "housing",
      description: "Apartment rent",
      note: "Monthly lease",
      wallet: "Bank",
      dayOfMonth: 2,
      active: true,
    },
    {
      id: "rec-utilities",
      type: "expense",
      amountCents: 320000,
      categoryId: "utilities",
      description: "Electricity & fiber internet",
      note: "Monthly recurring bills",
      wallet: "E-Wallet",
      dayOfMonth: 5,
      active: true,
    },
  ];
}

function getDaysInMonth(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function formatRecurringDate(monthKey, dayOfMonth) {
  const [yearStr, monthStr] = String(monthKey).split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  const maxDay = getDaysInMonth(year, month);
  const clampedDay = Math.min(Math.max(1, Number(dayOfMonth) || 1), maxDay);
  return `${yearStr}-${monthStr}-${String(clampedDay).padStart(2, "0")}`;
}

export function findDueRecurringTransactions(
  rules = [],
  existingTransactions = [],
  monthKey,
) {
  if (!monthKey) return [];

  const postedKeys = new Set(
    existingTransactions
      .map((tx) => tx.recurringKey)
      .filter((key) => typeof key === "string" && key.length > 0),
  );

  // Also avoid duplicating demo seed items that match rule description+month+type+amount
  const existingSignatures = new Set(
    existingTransactions
      .filter((tx) => typeof tx.date === "string" && tx.date.slice(0, 7) === monthKey)
      .map((tx) => `${tx.type}|${tx.categoryId}|${tx.amountCents}|${tx.description}`),
  );

  const due = [];
  for (const rule of rules) {
    if (!rule.active) continue;
    const recurringKey = `${rule.id}:${monthKey}`;
    if (postedKeys.has(recurringKey)) continue;

    const sig = `${rule.type}|${rule.categoryId}|${rule.amountCents}|${rule.description}`;
    if (existingSignatures.has(sig)) continue;

    due.push({
      type: rule.type,
      amountCents: rule.amountCents,
      categoryId: rule.categoryId,
      date: formatRecurringDate(monthKey, rule.dayOfMonth),
      description: rule.description,
      note: rule.note ?? "",
      wallet: rule.wallet ?? "Bank",
      recurringKey,
    });
  }

  return due;
}

export function findAutoPostableRecurringTransactions(
  rules = [],
  existingTransactions = [],
  todayDateString,
) {
  if (typeof todayDateString !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(todayDateString)) {
    return [];
  }
  const currentMonthKey = todayDateString.slice(0, 7);
  const dueForMonth = findDueRecurringTransactions(
    rules,
    existingTransactions,
    currentMonthKey,
  );
  return dueForMonth.filter((item) => item.date <= todayDateString);
}
