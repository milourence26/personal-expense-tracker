import { describe, it, expect } from "vitest";
import { formatCurrency } from "../config/currency";

describe("formatCurrency", () => {
  it("formats positive and negative cents accurately without drift", () => {
    expect(formatCurrency(123456)).toMatch(/1,234\.56/);
    expect(formatCurrency(-5000)).toMatch(/-.*50\.00/);
  });

  it("supports explicit plus sign for positive values when showSign is true", () => {
    expect(formatCurrency(25000, { showSign: true })).toMatch(/^\+.*250\.00/);
    expect(formatCurrency(0, { showSign: true })).toMatch(/^[^+-].*0\.00/);
  });
});
