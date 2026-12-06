import { getCategoryById } from "./categories.js";

const MONTH_ABBR = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function parseMonthKey(monthKey) {
  const [yearStr, monthStr] = String(monthKey).split("-");
  return {
    year: Number(yearStr),
    month: Number(monthStr),
  };
}

export function getCurrentMonthKey(now = new Date()) {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

export function getTodayDateString(now = new Date()) {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function shiftMonthKey(monthKey, deltaMonths) {
  const { year, month } = parseMonthKey(monthKey);
  const totalMonths = year * 12 + (month - 1) + deltaMonths;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonth = ((totalMonths % 12) + 12) % 12 + 1;
  return `${targetYear}-${String(targetMonth).padStart(2, "0")}`;
}

export function formatMonthLabel(monthKey) {
  const { year, month } = parseMonthKey(monthKey);
  const abbr = MONTH_ABBR[month - 1] ?? "";
  return `${abbr} ${year}`.trim();
}

export function getMonthRange(endMonthKey, count = 6) {
  const keys = [];
  for (let offset = -(count - 1); offset <= 0; offset += 1) {
    keys.push(shiftMonthKey(endMonthKey, offset));
  }
  return keys;
}

export function filterTransactions(transactions = [], filters = {}) {
  const {
    monthKey = null,
    type = "all",
    categoryId = "all",
    query = "",
    sortBy = "newest",
  } = filters;

  const normalizedQuery = query.trim().toLowerCase();

  return transactions
    .filter((tx) => {
      if (
        monthKey &&
        (typeof tx.date !== "string" || tx.date.slice(0, 7) !== monthKey)
      ) {
        return false;
      }
      if (type && type !== "all" && tx.type !== type) {
        return false;
      }
      if (categoryId && categoryId !== "all" && tx.categoryId !== categoryId) {
        return false;
      }
      if (normalizedQuery) {
        const category = getCategoryById(tx.categoryId);
        const haystack = [
          tx.description ?? "",
          tx.note ?? "",
          tx.wallet ?? "",
          category?.label ?? "",
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(normalizedQuery)) {
          return false;
        }
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === "amount-desc") {
        const diff = (b.amountCents ?? 0) - (a.amountCents ?? 0);
        if (diff !== 0) return diff;
      } else if (sortBy === "amount-asc") {
        const diff = (a.amountCents ?? 0) - (b.amountCents ?? 0);
        if (diff !== 0) return diff;
      }
      const dateCmp = String(b.date ?? "").localeCompare(String(a.date ?? ""));
      if (dateCmp !== 0) return dateCmp;
      return (b.createdAt ?? 0) - (a.createdAt ?? 0);
    });
}

export function computeSummary(transactions = []) {
  let incomeCents = 0;
  let expenseCents = 0;

  for (const tx of transactions) {
    const cents = Number.isInteger(tx.amountCents) ? tx.amountCents : 0;
    if (tx.type === "income") {
      incomeCents += cents;
    } else if (tx.type === "expense") {
      expenseCents += cents;
    }
  }

  const netCents = incomeCents - expenseCents;
  const savingsRate =
    incomeCents > 0
      ? Math.round(((incomeCents - expenseCents) / incomeCents) * 1000) / 10
      : null;

  return {
    incomeCents,
    expenseCents,
    netCents,
    savingsRate,
    count: transactions.length,
  };
}

export function computeMonthlySeries(transactions = [], endMonthKey, months = 6) {
  const range = getMonthRange(endMonthKey, months);
  const buckets = new Map(
    range.map((key) => [
      key,
      {
        monthKey: key,
        label: formatMonthLabel(key),
        incomeCents: 0,
        expenseCents: 0,
      },
    ]),
  );

  for (const tx of transactions) {
    const key = typeof tx.date === "string" ? tx.date.slice(0, 7) : "";
    const bucket = buckets.get(key);
    if (!bucket) continue;

    const cents = Number.isInteger(tx.amountCents) ? tx.amountCents : 0;
    if (tx.type === "income") {
      bucket.incomeCents += cents;
    } else if (tx.type === "expense") {
      bucket.expenseCents += cents;
    }
  }

  return range.map((key) => buckets.get(key));
}

export function computeCategoryBreakdown(transactions = [], type = "expense") {
  const totals = new Map();
  let grandTotal = 0;

  for (const tx of transactions) {
    if (tx.type !== type) continue;
    const cents = Number.isInteger(tx.amountCents) ? tx.amountCents : 0;
    grandTotal += cents;
    const existing = totals.get(tx.categoryId) ?? { totalCents: 0, count: 0 };
    existing.totalCents += cents;
    existing.count += 1;
    totals.set(tx.categoryId, existing);
  }

  if (grandTotal === 0) {
    return [];
  }

  return Array.from(totals.entries())
    .map(([categoryId, stats]) => {
      const category = getCategoryById(categoryId);
      return {
        categoryId,
        label: category?.label ?? categoryId,
        color: category?.color ?? "#64748B",
        totalCents: stats.totalCents,
        percentage: Math.round((stats.totalCents / grandTotal) * 1000) / 10,
        count: stats.count,
      };
    })
    .sort((a, b) => b.totalCents - a.totalCents);
}

function pctDelta(current, previous) {
  if (!previous || previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

export function computeMonthOverMonthDeltas(transactions = [], monthKey) {
  if (!monthKey) {
    return {
      previousLabel: null,
      incomeDeltaPct: null,
      expenseDeltaPct: null,
    };
  }

  const prevMonthKey = shiftMonthKey(monthKey, -1);
  const currentSummary = computeSummary(
    filterTransactions(transactions, { monthKey }),
  );
  const prevSummary = computeSummary(
    filterTransactions(transactions, { monthKey: prevMonthKey }),
  );

  return {
    previousLabel: formatMonthLabel(prevMonthKey),
    incomeDeltaPct: pctDelta(currentSummary.incomeCents, prevSummary.incomeCents),
    expenseDeltaPct: pctDelta(currentSummary.expenseCents, prevSummary.expenseCents),
  };
}

export function computeDailySpendingSeries(transactions = [], monthKey) {
  if (!monthKey) return [];
  const { year, month } = parseMonthKey(monthKey);
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const totals = new Array(daysInMonth).fill(0);

  for (const tx of transactions) {
    if (tx.type !== "expense") continue;
    if (typeof tx.date !== "string" || !tx.date.startsWith(`${monthKey}-`)) {
      continue;
    }
    const dayNum = Number(tx.date.slice(8, 10));
    if (dayNum >= 1 && dayNum <= daysInMonth && Number.isInteger(tx.amountCents)) {
      totals[dayNum - 1] += tx.amountCents;
    }
  }

  return totals.map((expenseCents, idx) => {
    const day = String(idx + 1).padStart(2, "0");
    return {
      day,
      date: `${monthKey}-${day}`,
      expenseCents,
    };
  });
}
