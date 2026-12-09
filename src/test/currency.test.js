import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  DEFAULT_FX_RATES,
  convertFromBaseCents,
  formatCurrency,
  setActiveCurrency,
  setExchangeRates,
} from "../config/currency";
import { fetchLiveFxRates } from "../services/fxRates";

describe("formatCurrency and live FX conversion", () => {
  beforeEach(() => {
    setActiveCurrency("PHP");
    setExchangeRates(DEFAULT_FX_RATES);
  });

  it("formats positive and negative cents accurately without drift in base PHP", () => {
    expect(formatCurrency(123456)).toMatch(/1,234\.56/);
    expect(formatCurrency(-5000)).toMatch(/-.*50\.00/);
  });

  it("supports explicit plus sign for positive values when showSign is true", () => {
    expect(formatCurrency(25000, { showSign: true })).toMatch(/^\+.*250\.00/);
    expect(formatCurrency(0, { showSign: true })).toMatch(/^[^+-].*0\.00/);
  });

  it("converts base PHP cents into target currencies using active FX rates", () => {
    setExchangeRates({ USD: 0.02, EUR: 0.015 });
    expect(convertFromBaseCents(5000000, "USD")).toBe(100000);
    expect(formatCurrency(5000000, { currencyCode: "USD" })).toBe("$1,000.00");
    expect(formatCurrency(5700000, { currencyCode: "USD", rates: DEFAULT_FX_RATES })).toBe(
      "$980.40",
    );
  });

  it("fetches live FX rates and falls back gracefully when offline", async () => {
    const okFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        base: "PHP",
        date: "2026-12-09",
        rates: { USD: 0.0175, EUR: 0.0163, GBP: 0.0138, JPY: 2.68 },
      }),
    });

    const live = await fetchLiveFxRates(okFetch);
    expect(live.source).toBe("live");
    expect(live.date).toBe("2026-12-09");
    expect(live.rates.USD).toBe(0.0175);

    const failFetch = vi.fn().mockRejectedValue(new Error("Network down"));
    const fallback = await fetchLiveFxRates(failFetch);
    expect(fallback.source).toBe("fallback");
    expect(fallback.rates.USD).toBe(DEFAULT_FX_RATES.USD);
  });
});
