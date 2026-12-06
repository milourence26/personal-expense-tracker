// @vitest-environment node
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

function hexToRgb(hex) {
  const clean = hex.replace("#", "").trim();
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function relativeLuminance([r, g, b]) {
  const toLinear = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function contrastRatio(hexA, hexB) {
  const l1 = relativeLuminance(hexToRgb(hexA));
  const l2 = relativeLuminance(hexToRgb(hexB));
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function extractBlock(css, selector) {
  const idx = css.indexOf(selector);
  if (idx === -1) return "";
  const start = css.indexOf("{", idx);
  const end = css.indexOf("}", start);
  return css.slice(start + 1, end);
}

function extractVar(block, name) {
  const regex = new RegExp(`${name}\\s*:\\s*(#[0-9a-fA-F]{6})`);
  const match = regex.exec(block);
  return match ? match[1] : null;
}

describe("WCAG AA color contrast tokens", () => {
  const tokensCss = readFileSync(
    resolve(process.cwd(), "src/styles/tokens.css"),
    "utf8",
  );
  const darkBlock = extractBlock(tokensCss, ":root");
  const lightBlock = extractBlock(tokensCss, '[data-theme="light"]');

  it("ensures primary, danger/expense, and income button fills meet 4.5:1 with white text", () => {
    const darkPrimary = extractVar(darkBlock, "--color-primary");
    const darkOnPrimary = extractVar(darkBlock, "--color-on-primary");
    expect(contrastRatio(darkPrimary, darkOnPrimary)).toBeGreaterThanOrEqual(4.5);

    const darkDangerBg =
      extractVar(darkBlock, "--color-expense-solid") ??
      extractVar(darkBlock, "--color-expense");
    expect(contrastRatio(darkDangerBg, "#ffffff")).toBeGreaterThanOrEqual(4.5);

    const lightIncomeSolid =
      extractVar(lightBlock, "--color-income-solid") ??
      extractVar(lightBlock, "--color-income");
    expect(contrastRatio(lightIncomeSolid, "#ffffff")).toBeGreaterThanOrEqual(4.5);
  });

  it("ensures light-mode income text meets 4.5:1 on both surface and muted backgrounds", () => {
    const lightIncome = extractVar(lightBlock, "--color-income");
    const lightSurface = extractVar(lightBlock, "--color-surface");
    const lightMuted = extractVar(lightBlock, "--color-muted");

    expect(contrastRatio(lightIncome, lightSurface)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(lightIncome, lightMuted)).toBeGreaterThanOrEqual(4.5);
  });
});
