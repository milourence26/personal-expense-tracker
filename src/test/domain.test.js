// @vitest-environment node
import { describe, it, expect } from "vitest";
import {
  CATEGORIES,
  getCategoriesByType,
  getCategoryById,
  getDefaultCategoryId,
} from "../domain/categories";
import { parseAmountToCents, centsToInputString } from "../domain/money";
import { validateTransactionInput } from "../domain/validation";

describe("categories", () => {
  it("exposes 5 income and 9 expense categories with lookup helpers", () => {
    const income = getCategoriesByType("income");
    const expense = getCategoriesByType("expense");

    expect(income.map((c) => c.id)).toEqual([
      "salary",
      "freelance",
      "investments",
      "gifts",
      "other-income",
    ]);
    expect(expense.map((c) => c.id)).toEqual([
      "food",
      "housing",
      "transport",
      "utilities",
      "healthcare",
      "shopping",
      "entertainment",
      "education",
      "other-expense",
    ]);
    expect(CATEGORIES).toHaveLength(14);
    expect(getCategoryById("food")?.label).toBe("Food & Dining");
    expect(getDefaultCategoryId("income")).toBe("salary");
    expect(getDefaultCategoryId("expense")).toBe("food");
  });
});

describe("money parsing and formatting", () => {
  it("parses valid amounts to exact integer cents without IEEE-754 drift", () => {
    expect(parseAmountToCents("19.99")).toBe(1999);
    expect(parseAmountToCents("100")).toBe(10000);
    expect(parseAmountToCents("0.01")).toBe(1);
    expect(parseAmountToCents("1,250.50")).toBe(125050);
    expect(parseAmountToCents(" 42.5 ")).toBe(4250);
    expect(parseAmountToCents(19.99)).toBe(1999);
  });

  it("rejects empty, zero, negative, over-precision, scientific, and non-numeric amounts", () => {
    const invalidInputs = [
      "",
      "   ",
      "0",
      "0.00",
      "-5",
      "-0.01",
      "12.345",
      "1e5",
      "abc",
      "12.3.4",
      Infinity,
      NaN,
      null,
      undefined,
      "100000000.00",
    ];
    for (const raw of invalidInputs) {
      expect(parseAmountToCents(raw)).toBeNull();
    }
  });

  it("converts integer cents back to decimal input string", () => {
    expect(centsToInputString(1999)).toBe("19.99");
    expect(centsToInputString(10000)).toBe("100.00");
    expect(centsToInputString(5)).toBe("0.05");
  });
});

describe("validateTransactionInput", () => {
  const validInput = {
    type: "expense",
    amount: "450.75",
    categoryId: "food",
    date: "2026-12-04",
    description: "  Weekly groceries  ",
    note: "  Supermarket run  ",
  };

  it("normalizes valid transaction input with integer cents and trimmed text", () => {
    const result = validateTransactionInput(validInput);
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual({});
    expect(result.normalized).toEqual({
      type: "expense",
      amountCents: 45075,
      categoryId: "food",
      date: "2026-12-04",
      description: "Weekly groceries",
      note: "Supermarket run",
    });
  });

  it("rejects mismatched transaction type and categoryId", () => {
    const result = validateTransactionInput({
      ...validInput,
      type: "income",
      categoryId: "food",
    });
    expect(result.valid).toBe(false);
    expect(result.errors.categoryId).toBeTruthy();
  });

  it("rejects invalid dates, blank descriptions, and overlong text", () => {
    const result = validateTransactionInput({
      type: "expense",
      amount: "0",
      categoryId: "food",
      date: "2026-02-30",
      description: "   ",
      note: "a".repeat(301),
    });
    expect(result.valid).toBe(false);
    expect(result.errors.amount).toBeTruthy();
    expect(result.errors.date).toBeTruthy();
    expect(result.errors.description).toBeTruthy();
    expect(result.errors.note).toBeTruthy();
  });
});
