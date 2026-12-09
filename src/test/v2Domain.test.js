// @vitest-environment node
import { describe, it, expect } from "vitest";
import { suggestCategory } from "../domain/autoCategorize";
import { computeBudgetProgress } from "../domain/budgets";
import {
  findAutoPostableRecurringTransactions,
  findDueRecurringTransactions,
  createSeedRecurringRules,
} from "../domain/recurring";
import {
  exportTransactionsToCsv,
  parseTransactionsCsv,
} from "../domain/csv";
import {
  computeMonthOverMonthDeltas,
  computeDailySpendingSeries,
  filterTransactions,
} from "../domain/analytics";

describe("autoCategorize", () => {
  it("suggests matching expense and income categories from description keywords", () => {
    expect(suggestCategory("Grab ride to office", "expense")).toBe("transport");
    expect(suggestCategory("Meralco electricity bill", "expense")).toBe("utilities");
    expect(suggestCategory("Starbucks coffee and lunch", "expense")).toBe("food");
    expect(suggestCategory("Monthly payroll salary", "income")).toBe("salary");
    expect(suggestCategory("Client freelance invoice", "income")).toBe("freelance");
    expect(suggestCategory("Random misc note", "expense")).toBeNull();
  });
});

describe("budgets", () => {
  it("computes spent, remaining, percent, and status (ok / warning / over)", () => {
    const txs = [
      { id: "1", type: "expense", amountCents: 450000, categoryId: "food", date: "2026-12-03" },
      { id: "2", type: "expense", amountCents: 1600000, categoryId: "housing", date: "2026-12-02" },
      { id: "3", type: "expense", amountCents: 100000, categoryId: "transport", date: "2026-12-04" },
    ];
    const budgets = {
      food: 500000,      // 90% -> warning
      housing: 1500000,  // 106.7% -> over
      transport: 300000, // 33.3% -> ok
    };

    const progress = computeBudgetProgress(txs, budgets);
    const byId = Object.fromEntries(progress.map((p) => [p.categoryId, p]));

    expect(byId.housing.status).toBe("over");
    expect(byId.housing.remainingCents).toBe(-100000);
    expect(byId.food.status).toBe("warning");
    expect(byId.food.percentage).toBe(90);
    expect(byId.transport.status).toBe("ok");
  });
});

describe("recurring transactions", () => {
  it("finds due monthly rules for target month and skips already-posted occurrences idempotently", () => {
    const rules = createSeedRecurringRules();
    expect(rules.length).toBeGreaterThanOrEqual(3);

    const existing = [
      {
        id: "tx-existing",
        type: "income",
        amountCents: 4500000,
        categoryId: "salary",
        date: "2027-01-01",
        description: "Monthly software developer salary",
        recurringKey: `${rules[0].id}:2027-01`,
      },
    ];

    const due = findDueRecurringTransactions(rules, existing, "2027-01");
    expect(due.some((item) => item.recurringKey === `${rules[0].id}:2027-01`)).toBe(false);
    expect(due.length).toBe(rules.filter((r) => r.active).length - 1);
    expect(due[0].date).toMatch(/^2027-01-\d{2}$/);
  });

  it("clamps dayOfMonth safely for shorter months like February", () => {
    const rules = [
      {
        id: "rec-31",
        type: "expense",
        amountCents: 100000,
        categoryId: "utilities",
        description: "End of month bill",
        dayOfMonth: 31,
        active: true,
        wallet: "Bank",
      },
    ];
    const due = findDueRecurringTransactions(rules, [], "2026-02");
    expect(due).toHaveLength(1);
    expect(due[0].date).toBe("2026-02-28");
  });

  it("auto-posts only current-month rules whose scheduled day has arrived or passed", () => {
    const rules = [
      {
        id: "rec-day1",
        type: "income",
        amountCents: 4500000,
        categoryId: "salary",
        description: "Salary",
        dayOfMonth: 1,
        active: true,
      },
      {
        id: "rec-day9",
        type: "expense",
        amountCents: 120000,
        categoryId: "utilities",
        description: "Internet",
        dayOfMonth: 9,
        active: true,
      },
      {
        id: "rec-day25",
        type: "expense",
        amountCents: 50000,
        categoryId: "entertainment",
        description: "Future subscription",
        dayOfMonth: 25,
        active: true,
      },
    ];

    const autoPostable = findAutoPostableRecurringTransactions(
      rules,
      [],
      "2026-12-09",
    );
    expect(autoPostable.map((item) => item.recurringKey)).toEqual([
      "rec-day1:2026-12",
      "rec-day9:2026-12",
    ]);
  });
});

describe("CSV export and import", () => {
  it("exports RFC 4180 CSV with formula-injection protection", () => {
    const csv = exportTransactionsToCsv([
      {
        date: "2026-12-06",
        type: "expense",
        amountCents: 12550,
        categoryId: "food",
        wallet: "E-Wallet",
        description: '=SUM(A1:A2), "quoted"',
        note: "+cmd",
      },
    ]);

    expect(csv.split("\n")[0]).toBe("date,type,amount,categoryId,wallet,description,note");
    expect(csv).toContain("125.50");
    expect(csv).toContain("'=SUM(A1:A2)");
    expect(csv).toContain("'+cmd");
  });

  it("parses valid CSV rows and reports invalid rows cleanly", () => {
    const rawCsv = [
      "date,type,amount,categoryId,wallet,description,note",
      '2026-12-05,expense,350.25,food,Cash,"Lunch, café",Team meal',
      "2026-12-01,income,50000,salary,Bank,Payroll,",
      "bad-date,expense,-10,food,Cash,Broken row,",
    ].join("\n");

    const result = parseTransactionsCsv(rawCsv);
    expect(result.validRows).toHaveLength(2);
    expect(result.validRows[0]).toMatchObject({
      date: "2026-12-05",
      type: "expense",
      amountCents: 35025,
      categoryId: "food",
      wallet: "Cash",
      description: "Lunch, café",
    });
    expect(result.invalidRows).toHaveLength(1);
    expect(result.invalidRows[0].rowNumber).toBe(4);
  });
});

describe("v2 analytics enhancements", () => {
  it("computes month-over-month percentage deltas and daily spending series", () => {
    const txs = [
      { id: "1", type: "income", amountCents: 100000, categoryId: "salary", date: "2026-11-01", createdAt: 1 },
      { id: "2", type: "expense", amountCents: 50000, categoryId: "food", date: "2026-11-05", createdAt: 2 },
      { id: "3", type: "income", amountCents: 120000, categoryId: "salary", date: "2026-12-01", createdAt: 3 },
      { id: "4", type: "expense", amountCents: 40000, categoryId: "food", date: "2026-12-02", createdAt: 4 },
      { id: "5", type: "expense", amountCents: 20000, categoryId: "transport", date: "2026-12-02", createdAt: 5 },
    ];

    const deltas = computeMonthOverMonthDeltas(txs, "2026-12");
    expect(deltas.previousLabel).toBe("Nov 2026");
    expect(deltas.incomeDeltaPct).toBe(20);
    expect(deltas.expenseDeltaPct).toBe(20);

    const daily = computeDailySpendingSeries(txs, "2026-12");
    expect(daily).toHaveLength(31);
    expect(daily[1]).toEqual({ day: "02", date: "2026-12-02", expenseCents: 60000 });

    const sortedDesc = filterTransactions(txs, { monthKey: "2026-12", sortBy: "amount-desc" });
    expect(sortedDesc.map((t) => t.id)).toEqual(["3", "4", "5"]);
    const sortedAsc = filterTransactions(txs, { monthKey: "2026-12", sortBy: "amount-asc" });
    expect(sortedAsc.map((t) => t.id)).toEqual(["5", "4", "3"]);
  });
});
