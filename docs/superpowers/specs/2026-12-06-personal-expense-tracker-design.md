# Personal Expense Tracker — Design Specification

**Date:** 2026-12-06
**Location:** `personal-expense-tracker/` (standalone project folder separate from `my_portfolio/`)
**Stack:** React (Vite), JavaScript (ESM, no TypeScript), Firebase (Firestore + Anonymous/Email Auth), Chart.js (`chart.js` + `react-chartjs-2`), Lucide React icons, Vitest + React Testing Library.

---

## 1. Intent & Why

Build a practical, portfolio-ready **Personal Expense Tracker** that lets users log income and expenses, organize transactions by category, review transaction history, inspect monthly financial summaries, and visualize cash flow and spending breakdowns with Chart.js—backed by Firebase Firestore.

Because this project is both a real utility and a portfolio showcase (Project #06 in `my_portfolio`), it must work cleanly out of the box even before Firebase credentials are configured, while seamlessly persisting to Firebase Firestore as soon as environment variables are provided.

---

## 2. Goals, Non-Goals, and Anti-Goals

### Goals
- **Income & Expense Entry:** Fast creation, editing, and deletion of transactions with strict validation (positive amounts, valid dates, valid category matching transaction type, optional note).
- **Transaction Categories:** Curated default categories split by type (income vs. expense), each with an SVG icon, accessible label, and distinct color token.
- **Transaction History:** Chronological list (newest first) filterable by month (or All Time), transaction type, category, and search text.
- **Monthly Summaries:** Month navigator (`YYYY-MM`, prev/next, All Time) showing Total Income, Total Expenses, Net Balance, and Savings Rate with exact cent-level math (no floating-point rounding drift).
- **Financial Charts (Chart.js):**
  1. **Monthly Cash Flow** — Grouped vertical bar chart comparing monthly income vs. expenses across the 6-month window ending in the selected month.
  2. **Expenses by Category** — Doughnut chart paired with a sorted category breakdown list (amount + percentage) so insights never rely on color alone.
- **Firebase Persistence + Seamless Demo Fallback:** Real-time Firestore sync (`users/{uid}/transactions` via Firebase Auth anonymous sign-in by default, with optional email/password upgrade) when `VITE_FIREBASE_*` keys exist; automatic `localStorage`-backed Demo Mode with realistic seed data and a clear status banner when keys are absent.
- **Responsive & Accessible UI:** Clean financial dashboard aesthetic (IBM Plex Sans + Fira Code tabular numerals, light/dark themes, ≥ 4.5:1 contrast, keyboard navigation, focusable form error summary, `prefers-reduced-motion` support).

### Non-Goals
- Multi-currency conversion or live exchange rates (single configurable display currency, defaulting to PHP `₱` / `en-PH` or USD `$` via one config constant — defaulting to `PHP` to match the portfolio locale, easily changeable in `src/config/currency.js`).
- Bank API syncing (Plaid, Open Banking), receipt OCR, or recurring bill cron jobs.
- Multi-user shared household budgets or role-based admin dashboards.
- Backend Node/Express server (Firebase SDK communicates directly from the React client secured by `firestore.rules`).

### Anti-Goals
- Showing a blank screen or runtime crash when Firebase `.env` variables are not yet populated.
- Floating-point currency bugs (e.g., `$19.99 + $0.01 = $20.000000000000004`).
- Clearing a user's form inputs after a validation or network failure.
- Using emojis as UI icons or encoding chart/badge meaning solely through color.

---

## 3. Global Constraints

- **Project folder:** `personal-expense-tracker/` at workspace root (`c:\Users\Melloie\Desktop\my_portfolio\personal-expense-tracker`), completely isolated from `my_portfolio/`.
- **Language:** Plain JavaScript (`.js` / `.jsx`, ESM) with React 19 + Vite 6.
- **Database:** Firebase Firestore (`firebase` v11 modular SDK), with security rules in `firestore.rules` restricting each authenticated user to `users/{userId}/transactions/{txId}`.
- **Charts:** `chart.js` v4 + `react-chartjs-2` v5.
- **Currency & Math:** All monetary amounts are stored and aggregated as **integer cents** (`amountCents`, positive integer `>= 1` and `<= 9999999999`) and formatted at display time via `Intl.NumberFormat`.
- **Dates:** Stored as ISO calendar date strings `YYYY-MM-DD` (avoiding timezone shift bugs when grouping by month `YYYY-MM`).
- **Styling:** Custom CSS with semantic design tokens (`src/styles/tokens.css`, `src/styles/app.css`), supporting Light and Dark themes (`[data-theme="light" | "dark"]`), `IBM Plex Sans` for UI copy and `Fira Code` / `tabular-nums` for numbers.
- **Accessibility:** WCAG AA contrast (≥ 4.5:1), visible `:focus-visible` outlines, accessible SVG icons (`lucide-react`), focusable form error summary on failed submit, and text/table equivalents alongside Chart.js canvases.
- **Testing:** `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, `jsdom`.

---

## 4. Approaches Considered

| Approach | Summary | Trade-offs |
|---|---|---|
| **A. Direct Firestore Only (No Fallback)** | React components call Firestore SDK directly; requires Firebase `.env` before the app renders anything. | Simplest code, but breaks immediately if cloned or opened without `.env` keys; harder to unit-test UI components cleanly. |
| **B. Repository Pattern: Firestore + Local Demo Fallback (Selected)** | A `transactionRepository` module abstracts CRUD + live subscription. Uses Firebase Auth (anonymous sign-in) + Firestore when `VITE_FIREBASE_*` is configured; falls back to `localStorage` seeded with 3 months of sample data otherwise. | Slightly more setup (~1 extra adapter file), but guarantees zero-friction local dev, live portfolio demos without a login wall, real Firebase sync when configured, and clean unit tests. |
| **C. Firebase + Custom Express API** | Put Node/Express in front of Firestore. | Unnecessary server overhead and conflicts with the requested React + Firebase architecture. |

**Selected Approach:** **Approach B (Repository Pattern with Firestore + Local Demo Fallback)** — our default call since the user asked to proceed directly to planning; easily switched to requiring email/password auth later without rewriting UI components.

---

## 5. Data Model & Firestore Schema

### Transaction Record (`users/{uid}/transactions/{id}`)
```js
{
  id: "tx_...",              // Firestore document ID (or UUID in local mode)
  type: "expense" | "income",
  amountCents: 45000,        // Positive integer cents (e.g., 450.00 -> 45000)
  categoryId: "food",        // Must match a category valid for `type`
  date: "2026-12-04",        // Local ISO date string YYYY-MM-DD
  description: "Weekly groceries", // Required trimmed string (1..120 chars)
  note: "Supermarket run",   // Optional trimmed string (0..300 chars)
  createdAt: 1796515200000,  // Epoch ms (Firestore serverTimestamp -> converted to ms on read)
  updatedAt: 1796515200000   // Epoch ms
}
```

### Default Categories (`src/domain/categories.js`)
- **Income:** `salary` (Salary), `freelance` (Freelance), `investments` (Investments), `gifts` (Gifts), `other-income` (Other Income)
- **Expense:** `food` (Food & Dining), `housing` (Housing & Rent), `transport` (Transportation), `utilities` (Utilities), `healthcare` (Healthcare), `shopping` (Shopping), `entertainment` (Entertainment), `education` (Education), `other-expense` (Other Expense)

---

## 6. UI Layout & Design System

```text
+------------------------------------------------------------------------+
| [Logo] Personal Expense Tracker   [< Dec 2026 >] [All Time]  [Theme]   |
| (Demo Mode banner if Firebase env not set, with "Reset Demo Data")     |
+------------------------------------------------------------------------+
| [Total Income]   [Total Expenses]   [Net Balance]   [Savings Rate]     |
+------------------------------------------------------------------------+
| Monthly Cash Flow (6-mo Bar)       | Expenses by Category (Doughnut    |
| (Income vs Expense + summary text) |  + sorted % & amount list)        |
+------------------------------------+-----------------------------------+
| Add / Edit Transaction Form        | Transaction History               |
| - Type toggle (Expense / Income)   | [Search] [Type] [Category]        |
| - Amount, Date, Category           | - List of rows w/ icon, category, |
| - Description, Note                |   date, formatted amount,         |
| - Focusable error summary + Submit |   Edit / Delete actions           |
+------------------------------------+-----------------------------------+
```

- **Color Palette (verified via UI/UX Pro Max):**
  - Dark mode (default): Background `#0F172A`, Surface `#192134`, Muted Surface `#101A34`, Text `#F8FAFC`, Muted Text `#94A3B8`, Border `rgba(255,255,255,0.10)`.
  - Light mode: Background `#F8FAFC`, Surface `#FFFFFF`, Muted Surface `#F1F5F9`, Text `#0F172A`, Muted Text `#475569`, Border `#E2E8F0`.
  - Semantic accents: Primary `#1E40AF` (light) / `#3B82F6` (dark), Income `#059669` (light) / `#34D399` (dark), Expense `#DC2626` (light) / `#F87171` (dark).
- **Typography:** `IBM Plex Sans` for headings/body, `Fira Code` + `font-variant-numeric: tabular-nums` for monetary amounts and percentages.
- **Responsive Breakpoints:** 4-column KPI grid → 2-column at `<= 960px` → 1-column at `<= 520px`; 2-column charts and workspace panels stack vertically at `<= 960px`.
