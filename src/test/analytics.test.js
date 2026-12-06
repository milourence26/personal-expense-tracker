// @vitest-environment node
import { describe, it, expect } from "vitest";
import {
  getCurrentMonthKey,
  shiftMonthKey,
  formatMonthLabel,
  getMonthRange,
  filterTransactions,
  computeSummary,
  computeMonthlySeries,
  computeCategoryBreakdown,
} from "../domain/analytics";

const SAMPLE_TXS = [
  {
    id: "t1",
    type: "income",
    amountCents: 5000000,
    categoryId: "salary",
    date: "2026-12-01",
    description: "Monthly salary",
    note: "Direct deposit",
    createdAt: 1000,
  },
  {
    id: "t2",
    type: "expense",
    amountCents: 1500000,
    categoryId: "housing",
    date: "2026-12-01",
    description: "Apartment rent",
    note: "",
    createdAt: 2000,
  },
  {
    id: "t3",
    type: "expense",
    amountCents: 350050,
    categoryId: "food",
    date: "2026-12-31",
    description: "New Year groceries",
    note: "Supermarket",
    createdAt: 3000,
  },
  {
    id: "t4",
    type: "expense",
    amountCents: 149950,
    categoryId: "food",
    date: "2026-11-15",
    description: "Dinner with friends",
    note: "",
    createdAt: 500,
  },
  {
    id: "t5",
    type: "income",
    amountCents: 800000,
    categoryId: "freelance",
    date: "2026-11-20",
    description: "Landing page gig",
    note: "Client invoice",
    createdAt: 600,
  },
];

describe("month key helpers (timezone-safe)", () => {
  it("computes current month key and shifts across year boundaries accurately", () => {
    expect(getCurrentMonthKey(new Date(2026, 11, 6))).toBe("2026-12");
    expect(shiftMonthKey("2026-01", -1)).toBe("2025-12");
    expect(shiftMonthKey("2026-12", 1)).toBe("2027-01");
    expect(formatMonthLabel("2026-12")).toBe("Dec 2026");
    expect(getMonthRange("2026-02", 6)).toEqual([
      "2025-09",
      "2025-10",
      "2025-11",
      "2025-12",
      "2026-01",
      "2026-02",
    ]);
  });
});

describe("filterTransactions", () => {
  it("filters month boundaries using YYYY-MM string prefix without timezone drift", () => {
    const dec = filterTransactions(SAMPLE_TXS, { monthKey: "2026-12" });
    expect(dec.map((t) => t.id)).toEqual(["t3", "t2", "t1"]);
  });

  it("excludes transactions with missing or non-string dates when filtering by month", () => {
    const withMalformed = [
      ...SAMPLE_TXS,
      { id: "bad-1", type: "expense", amountCents: 100, categoryId: "food", date: null, description: "Bad 1" },
      { id: "bad-2", type: "expense", amountCents: 100, categoryId: "food", date: 20261201, description: "Bad 2" },
    ];
    const dec = filterTransactions(withMalformed, { monthKey: "2026-12" });
    expect(dec.map((t) => t.id)).toEqual(["t3", "t2", "t1"]);
  });

  it("supports All Time (null monthKey), type, categoryId, and search query filters", () => {
    const all = filterTransactions(SAMPLE_TXS, { monthKey: null });
    expect(all).toHaveLength(5);

    const foodOnly = filterTransactions(SAMPLE_TXS, {
      monthKey: null,
      type: "expense",
      categoryId: "food",
    });
    expect(foodOnly.map((t) => t.id)).toEqual(["t3", "t4"]);

    const byNoteOrCategory = filterTransactions(SAMPLE_TXS, {
      monthKey: null,
      query: "supermarket",
    });
    expect(byNoteOrCategory.map((t) => t.id)).toEqual(["t3"]);

    const byCategoryLabel = filterTransactions(SAMPLE_TXS, {
      monthKey: null,
      query: "freelance",
    });
    expect(byCategoryLabel.map((t) => t.id)).toEqual(["t5"]);
  });
});

describe("computeSummary", () => {
  it("computes exact integer cent totals and savings rate", () => {
    const dec = filterTransactions(SAMPLE_TXS, { monthKey: "2026-12" });
    const summary = computeSummary(dec);
    expect(summary).toEqual({
      incomeCents: 5000000,
      expenseCents: 1850050,
      netCents: 3149950,
      savingsRate: 63,
      count: 3,
    });
  });

  it("returns null savingsRate when empty or when income is zero", () => {
    expect(computeSummary([])).toEqual({
      incomeCents: 0,
      expenseCents: 0,
      netCents: 0,
      savingsRate: null,
      count: 0,
    });

    const expenseOnly = computeSummary([SAMPLE_TXS[1]]);
    expect(expenseOnly.incomeCents).toBe(0);
    expect(expenseOnly.expenseCents).toBe(1500000);
    expect(expenseOnly.netCents).toBe(-1500000);
    expect(expenseOnly.savingsRate).toBeNull();
  });
});

describe("computeMonthlySeries and computeCategoryBreakdown", () => {
  it("builds a 6-month series with zeroed empty months", () => {
    const series = computeMonthlySeries(SAMPLE_TXS, "2026-12", 6);
    expect(series).toHaveLength(6);
    expect(series[0]).toEqual({
      monthKey: "2026-07",
      label: "Jul 2026",
      incomeCents: 0,
      expenseCents: 0,
    });
    expect(series[4]).toEqual({
      monthKey: "2026-11",
      label: "Nov 2026",
      incomeCents: 800000,
      expenseCents: 149950,
    });
    expect(series[5]).toEqual({
      monthKey: "2026-12",
      label: "Dec 2026",
      incomeCents: 5000000,
      expenseCents: 1850050,
    });
  });

  it("ranks expense categories descending with percentages and returns empty array when none", () => {
    const dec = filterTransactions(SAMPLE_TXS, { monthKey: "2026-12" });
    const breakdown = computeCategoryBreakdown(dec, "expense");
    expect(breakdown).toHaveLength(2);
    expect(breakdown[0].categoryId).toBe("housing");
    expect(breakdown[0].totalCents).toBe(1500000);
    expect(breakdown[0].percentage).toBe(81.1);
    expect(breakdown[1].categoryId).toBe("food");
    expect(breakdown[1].totalCents).toBe(350050);
    expect(breakdown[1].percentage).toBe(18.9);

    expect(computeCategoryBreakdown([], "expense")).toEqual([]);
  });
});
