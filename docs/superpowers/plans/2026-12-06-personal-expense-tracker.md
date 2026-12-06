# Personal Expense Tracker Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a responsive, Firebase-backed Personal Expense Tracker web app (with automatic local Demo Mode fallback) in its own standalone `personal-expense-tracker/` folder using React, JavaScript, Firebase, and Chart.js.

**Architecture:** Clean layered client architecture: pure domain modules (`src/domain/*`) handle categories, integer-cent money math, validation, filtering, and monthly/chart aggregations; a repository abstraction (`src/services/transactionRepository.js`) swaps transparently between Firebase Auth + Firestore (`users/{uid}/transactions`) when `VITE_FIREBASE_*` keys are configured and a `localStorage`-backed Demo Mode otherwise; accessible React UI components render KPI summaries, Chart.js visualizations, transaction forms, and filterable history.

**Tech Stack:** React 19, Vite 6, JavaScript (ESM), Firebase JS SDK v11 (Firestore + Auth), Chart.js v4 + `react-chartjs-2` v5, `lucide-react`, Vitest + React Testing Library + jsdom.

**Spec:** `docs/superpowers/specs/2026-12-06-personal-expense-tracker-design.md`

## Global Constraints

- **Project folder:** `personal-expense-tracker/` at workspace root (`c:\Users\Melloie\Desktop\my_portfolio\personal-expense-tracker`), initialized as its own git repository separate from `my_portfolio/`.
- **Language:** Plain JavaScript (`.js` / `.jsx`, ESM) — no TypeScript.
- **Database & Security:** Firebase Firestore (`firebase` v11 modular SDK), with `firestore.rules` restricting access to `users/{userId}/transactions/{txId}` for `request.auth.uid == userId`.
- **Charts:** `chart.js` v4 + `react-chartjs-2` v5.
- **Currency & Math:** All amounts stored and aggregated as positive integer cents (`amountCents`, `1..9999999999`) and formatted via `Intl.NumberFormat` (default currency `PHP`, locale `en-PH`, centralized in `src/config/currency.js`).
- **Dates:** Stored and grouped as local ISO calendar strings `YYYY-MM-DD` (never converted through `new Date(isoString)` UTC parsing).
- **Styling & Accessibility:** Custom CSS semantic tokens (`IBM Plex Sans` + `Fira Code` / `tabular-nums`), light/dark theme toggle, WCAG AA contrast (≥ 4.5:1), SVG icons only (`lucide-react`, no emojis), focusable error summary that preserves form input on failed submit, and text/table equivalents alongside Chart.js canvases.
- **Testing:** `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`, `jsdom`.

## Review Focus

1. **Invalid and tricky decimal amounts** (`"19.99"`, `"0"`, `"-5"`, `"12.345"`, `"1e5"`, `"abc"`, `""`) — must convert cleanly to exact integer cents without IEEE-754 drift or return a validation error while keeping user input intact (pinned in Tasks 2 and 6).
2. **Transaction type / category mismatch** — switching `type` between `expense` and `income` in the form must reset `categoryId` to a valid category for the new type, and validation must reject mismatched `(type, categoryId)` pairs (pinned in Tasks 2 and 6).
3. **Month-boundary timezone drift** (`"2026-12-01"`, `"2026-01-31"`) — month extraction (`YYYY-MM`), 6-month window generation across year boundaries (e.g., `2026-02` back to `2025-09`), and sorting must use pure string/calendar math, never `new Date("YYYY-MM-DD").getMonth()` (pinned in Task 3).
4. **Missing Firebase env vars or corrupted `localStorage` JSON** — app must never crash on startup; missing env selects Demo Mode, and corrupted `localStorage` resets cleanly to seed data (pinned in Task 4).
5. **Zero-income and empty-month edge cases** — when a selected month has 0 transactions or `incomeCents === 0` with `expenseCents > 0`, `savingsRate` must be `null` (rendered as `"—"`, never `NaN`/`-Infinity`) and charts/list must show accessible empty states (pinned in Tasks 3, 5, and 7).

---

## File Structure Map

```text
personal-expense-tracker/
├── .env.example                        # Firebase VITE_FIREBASE_* template
├── .gitignore                          # node_modules, dist, .env, .env.local
├── firestore.rules                     # Per-user Firestore security rules
├── index.html                          # Entry HTML + Google Fonts (IBM Plex Sans, Fira Code)
├── package.json                        # Scripts (dev, build, preview, test) & dependencies
├── vite.config.js                      # Vite + React + Vitest jsdom config
├── README.md                           # Setup, Firebase configuration, and usage guide
└── src/
    ├── main.jsx                        # React root mount
    ├── App.jsx                         # Top-level composition & state wiring
    ├── config/
    │   └── currency.js                 # Currency/locale config + formatCurrency()
    ├── domain/
    │   ├── categories.js               # Income & expense category catalog + lookup helpers
    │   ├── money.js                    # parseAmountToCents(), centsToInputString()
    │   ├── validation.js               # validateTransactionInput()
    │   └── analytics.js                # Month math, summaries, 6-mo cashflow, category totals, filters
    ├── services/
    │   ├── firebase.js                 # Conditional Firebase App/Auth/Firestore initialization
    │   ├── seedData.js                 # Deterministic 3-month demo transactions relative to current month
    │   ├── localTransactionRepo.js     # localStorage repository with subscriber notification
    │   ├── firestoreTransactionRepo.js # Firestore users/{uid}/transactions repository
    │   └── transactionRepository.js    # Mode-selecting facade (firestore vs demo)
    ├── hooks/
    │   ├── useTheme.js                 # Light/dark theme state persisted to localStorage
    │   └── useTransactions.js          # Live subscription + CRUD actions + loading/error state
    ├── components/
    │   ├── HeaderBar.jsx               # Brand, month navigator, All Time toggle, theme toggle, mode banner
    │   ├── SummaryCards.jsx            # Income, Expenses, Net Balance, Savings Rate KPI cards
    │   ├── ChartsPanel.jsx             # Monthly Cash Flow bar chart + Category doughnut & accessible list
    │   ├── TransactionForm.jsx         # Add/Edit transaction form with focusable error summary
    │   └── TransactionList.jsx         # Search, filters, transaction rows, edit & delete confirmation
    ├── styles/
    │   ├── tokens.css                  # Semantic color, typography, spacing tokens (dark & light)
    │   └── app.css                     # Responsive layout, cards, form, list, chart styles
    └── test/
        ├── setup.js                    # @testing-library/jest-dom + cleanup
        ├── currency.test.js
        ├── domain.test.js
        ├── analytics.test.js
        ├── repository.test.js
        ├── HeaderAndSummary.test.jsx
        ├── TransactionFormAndList.test.jsx
        └── AppIntegration.test.jsx
```

---

### Task 1: Project Scaffold, Config & Currency Module

**Files:**
- Create: `personal-expense-tracker/package.json`
- Create: `personal-expense-tracker/vite.config.js`
- Create: `personal-expense-tracker/index.html`
- Create: `personal-expense-tracker/.env.example`
- Create: `personal-expense-tracker/.gitignore`
- Create: `personal-expense-tracker/firestore.rules`
- Create: `personal-expense-tracker/src/test/setup.js`
- Create: `personal-expense-tracker/src/config/currency.js`
- Test: `personal-expense-tracker/src/test/currency.test.js`

**Interfaces:**
- Consumes: none
- Produces:
  - `CURRENCY_CONFIG`: `{ code: "PHP", locale: "en-PH" }`
  - `formatCurrency(amountCents: number, options?: { showSign?: boolean }) -> string`

- [ ] **Step 1: Initialize git repo and scaffold project config files**

Initialize `git init` inside `personal-expense-tracker/`. Create:
- `package.json` with `"type": "module"`, scripts (`dev`, `build`, `preview`, `test: "vitest run"`, `test:watch: "vitest"`), dependencies (`react`, `react-dom`, `firebase`, `chart.js`, `react-chartjs-2`, `lucide-react`), and devDependencies (`vite`, `@vitejs/plugin-react`, `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`).
- `vite.config.js` configuring `@vitejs/plugin-react` and Vitest (`environment: "jsdom"`, `setupFiles: "./src/test/setup.js"`, `globals: true`).
- `index.html` loading `IBM Plex Sans` (400/500/600/700) and `Fira Code` (400/500/600) from Google Fonts, with `<div id="root"></div>` and `<script type="module" src="/src/main.jsx"></script>`.
- `.env.example` listing `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`.
- `.gitignore` ignoring `node_modules/`, `dist/`, `.env`, `.env.local`, `coverage/`.
- `firestore.rules` allowing read/write only on `/databases/{database}/documents/users/{userId}/transactions/{txId}` when `request.auth != null && request.auth.uid == userId`, with basic field validation (`type in ['income', 'expense']`, `amountCents is int && amountCents > 0`, `date is string`, `description is string`).
- `src/test/setup.js` importing `@testing-library/jest-dom/vitest`.

- [ ] **Step 2: Install dependencies**

Run: `npm install` (in `personal-expense-tracker/`)
Expected: exits 0 and creates `node_modules/` and `package-lock.json`.

- [ ] **Step 3: Write the failing currency test**

Create `src/test/currency.test.js`:
```js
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
```

- [ ] **Step 4: Run test to verify it fails**

Run: `npm test -- src/test/currency.test.js`
Expected: FAIL because `../config/currency` does not exist.

- [ ] **Step 5: Implement `src/config/currency.js`**

Export `CURRENCY_CONFIG = { code: "PHP", locale: "en-PH" }` and `formatCurrency(amountCents, { showSign = false } = {})` using `Intl.NumberFormat(CURRENCY_CONFIG.locale, { style: "currency", currency: CURRENCY_CONFIG.code })` on `amountCents / 100`, prepending `"+"` only when `showSign && amountCents > 0`.

- [ ] **Step 6: Run test to verify it passes**

Run: `npm test -- src/test/currency.test.js`
Expected: PASS (2 tests).

- [ ] **Step 7: Commit**

```bash
git add .
git commit -m "chore: scaffold React + Vite project, Firebase rules, and currency config"
```

---

### Task 2: Domain Layer — Categories, Money Parsing & Validation

**Files:**
- Create: `personal-expense-tracker/src/domain/categories.js`
- Create: `personal-expense-tracker/src/domain/money.js`
- Create: `personal-expense-tracker/src/domain/validation.js`
- Test: `personal-expense-tracker/src/test/domain.test.js`

**Interfaces:**
- Consumes: none
- Produces:
  - `CATEGORIES`: array of `{ id: string, label: string, type: "income" | "expense", color: string, icon: string }`
  - `getCategoriesByType(type: "income" | "expense") -> Category[]`
  - `getCategoryById(id: string) -> Category | undefined`
  - `getDefaultCategoryId(type: "income" | "expense") -> string`
  - `parseAmountToCents(raw: string | number) -> number | null`
  - `centsToInputString(amountCents: number) -> string`
  - `validateTransactionInput(input: { type, amount, categoryId, date, description, note }) -> { valid: boolean, errors: Record<string, string>, normalized?: { type, amountCents, categoryId, date, description, note } }`

- [ ] **Step 1: Write failing tests covering categories, tricky decimals, and type/category validation**

Create `src/test/domain.test.js` asserting:
- `getCategoriesByType("income")` returns all 5 income categories (`salary`, `freelance`, `investments`, `gifts`, `other-income`) and `getCategoriesByType("expense")` returns all 9 expense categories (`food`, `housing`, `transport`, `utilities`, `healthcare`, `shopping`, `entertainment`, `education`, `other-expense`).
- `parseAmountToCents("19.99") === 1999`, `parseAmountToCents("100") === 10000`, `parseAmountToCents("0.01") === 1`, `parseAmountToCents("1,250.50") === 125050`.
- **Review Focus #1:** `parseAmountToCents` returns `null` for `""`, `"0"`, `"0.00"`, `"-5"`, `"12.345"`, `"1e5"`, `"abc"`, `Infinity`, `NaN`, and values exceeding `99999999.99`.
- `centsToInputString(1999) === "19.99"`.
- **Review Focus #2:** `validateTransactionInput` rejects `{ type: "income", categoryId: "food", ... }` with a `categoryId` error, rejects invalid dates like `"2026-02-30"` or `""`, rejects blank descriptions, and returns normalized `{ amountCents, description (trimmed), note (trimmed), date, type, categoryId }` on valid input.

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/test/domain.test.js`
Expected: FAIL (modules not found).

- [ ] **Step 3: Implement `categories.js`, `money.js`, and `validation.js`**

- `src/domain/categories.js`: define the 5 income and 9 expense categories with distinct accessible hex colors and Lucide icon identifiers (`Briefcase`, `Laptop`, `TrendingUp`, `Gift`, `PlusCircle`, `Utensils`, `Home`, `Car`, `Zap`, `HeartPulse`, `ShoppingBag`, `Film`, `GraduationCap`, `Tag`), plus `getCategoriesByType`, `getCategoryById`, `getDefaultCategoryId`.
- `src/domain/money.js`: parse strictly via regex `/^\d+(\.\d{1,2})?$/` after trimming and stripping commas (rejecting scientific notation, negatives, and >2 decimal places), converting dollars + padded cents via integer arithmetic (`dollars * 100 + cents`) so IEEE-754 floats are never involved.
- `src/domain/validation.js`: validate `type` (`"income" | "expense"`), `amount` via `parseAmountToCents`, `categoryId` exists and matches `type`, `date` matches `/^\d{4}-\d{2}-\d{2}$/` and represents a real calendar date, `description` trimmed length `1..120`, `note` trimmed length `0..300`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/test/domain.test.js`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/domain src/test/domain.test.js
git commit -m "feat: add transaction categories, exact cent money parser, and validator"
```

---

### Task 3: Domain Analytics, Month Math & Filtering

**Files:**
- Create: `personal-expense-tracker/src/domain/analytics.js`
- Test: `personal-expense-tracker/src/test/analytics.test.js`

**Interfaces:**
- Consumes: `getCategoryById` from `src/domain/categories.js`
- Produces:
  - `getCurrentMonthKey(now?: Date) -> string` (`"YYYY-MM"`)
  - `shiftMonthKey(monthKey: string, deltaMonths: number) -> string`
  - `formatMonthLabel(monthKey: string) -> string` (e.g. `"Dec 2026"`)
  - `getMonthRange(endMonthKey: string, count: number) -> string[]` (oldest to newest)
  - `filterTransactions(transactions: Tx[], filters: { monthKey?: string | null, type?: "all" | "income" | "expense", categoryId?: string, query?: string }) -> Tx[]` (sorted newest `date` desc, then `createdAt` desc)
  - `computeSummary(transactions: Tx[]) -> { incomeCents: number, expenseCents: number, netCents: number, savingsRate: number | null, count: number }`
  - `computeMonthlySeries(transactions: Tx[], endMonthKey: string, months?: number) -> Array<{ monthKey: string, label: string, incomeCents: number, expenseCents: number }>`
  - `computeCategoryBreakdown(transactions: Tx[], type?: "expense" | "income") -> Array<{ categoryId: string, label: string, color: string, totalCents: number, percentage: number, count: number }>` (sorted `totalCents` desc)

- [ ] **Step 1: Write failing tests covering timezone-safe months, filtering, summaries, and zero-income edge cases**

Create `src/test/analytics.test.js` asserting:
- **Review Focus #3:** `shiftMonthKey("2026-01", -1) === "2025-12"`, `shiftMonthKey("2026-12", 1) === "2027-01"`, `getMonthRange("2026-02", 6)` returns `["2025-09", "2025-10", "2025-11", "2025-12", "2026-01", "2026-02"]`, and transactions dated `"2026-12-01"` and `"2026-12-31"` both filter into `"2026-12"` via string prefix `tx.date.slice(0, 7)` (never `new Date(tx.date)`).
- `filterTransactions` filters by `monthKey` (`null` means All Time), `type`, `categoryId`, and case-insensitive substring match across `description`, `note`, and category `label`, returning newest-first order.
- `computeSummary` calculates exact integer sums (`incomeCents`, `expenseCents`, `netCents = incomeCents - expenseCents`) and `savingsRate = Math.round(((incomeCents - expenseCents) / incomeCents) * 1000) / 10`.
- **Review Focus #5:** `computeSummary([])` returns `{ incomeCents: 0, expenseCents: 0, netCents: 0, savingsRate: null, count: 0 }`; `computeSummary([{ type: "expense", amountCents: 5000, ... }])` returns `savingsRate: null` (never `NaN` or `-Infinity`).
- `computeMonthlySeries` returns 6 buckets with zeroed months when no data exists in a bucket.
- `computeCategoryBreakdown` sums expense categories sorted descending with percentages rounded to 1 decimal place, returning `[]` when there are no matching transactions.

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/test/analytics.test.js`
Expected: FAIL (`../domain/analytics` not found).

- [ ] **Step 3: Implement `src/domain/analytics.js`**

Implement all exported pure functions using integer year/month arithmetic (`year * 12 + (month - 1) + deltaMonths`) and `tx.date.slice(0, 7)` string slicing so timezone offsets can never shift a transaction into the wrong month.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/test/analytics.test.js`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/domain/analytics.js src/test/analytics.test.js
git commit -m "feat: add timezone-safe monthly analytics, filtering, and chart aggregations"
```

---

### Task 4: Persistence Layer — Firebase, Local Demo Fallback & Repository Facade

**Files:**
- Create: `personal-expense-tracker/src/services/firebase.js`
- Create: `personal-expense-tracker/src/services/seedData.js`
- Create: `personal-expense-tracker/src/services/localTransactionRepo.js`
- Create: `personal-expense-tracker/src/services/firestoreTransactionRepo.js`
- Create: `personal-expense-tracker/src/services/transactionRepository.js`
- Test: `personal-expense-tracker/src/test/repository.test.js`

**Interfaces:**
- Consumes: `shiftMonthKey`, `getCurrentMonthKey` from `src/domain/analytics.js`
- Produces:
  - `isFirebaseConfigured(env?: Record<string, string>) -> boolean`
  - `createSeedTransactions(anchorMonthKey?: string) -> Tx[]` (12 realistic income + expense transactions spanning the last 3 months)
  - `createLocalTransactionRepo(storage?: Storage, storageKey?: string) -> TransactionRepo`
  - `createFirestoreTransactionRepo({ db, auth }) -> TransactionRepo`
  - `transactionRepository` (default singleton): `{ mode: "firebase" | "demo", subscribe(onData, onError) -> unsubscribe, add(payload) -> Promise<Tx>, update(id, payload) -> Promise<Tx>, remove(id) -> Promise<void>, resetDemoData?() -> Promise<void> }`

- [ ] **Step 1: Write failing repository tests**

Create `src/test/repository.test.js` asserting:
- **Review Focus #4:** `isFirebaseConfigured({})` returns `false` and `isFirebaseConfigured` returns `true` only when all required `VITE_FIREBASE_*` keys are non-empty; `createLocalTransactionRepo` seeded against corrupted `localStorage` (`"{bad json"`) recovers cleanly with valid seed transactions instead of throwing.
- `createLocalTransactionRepo` supports `subscribe` (immediately emits current list), `add` (assigns `id`, `createdAt`, `updatedAt`, persists to storage, notifies subscribers), `update` (updates matching record + `updatedAt`), `remove` (removes record), and `resetDemoData` (restores seed data).
- `createFirestoreTransactionRepo` with mocked `firebase/firestore` and `firebase/auth` calls `signInAnonymously` when `auth.currentUser` is null, subscribes to `users/{uid}/transactions` ordered by `date` desc, and maps `add`/`update`/`remove` to `addDoc`, `updateDoc`, `deleteDoc`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/test/repository.test.js`
Expected: FAIL (service modules not found).

- [ ] **Step 3: Implement Firebase client, seed data, local repo, Firestore repo, and unified facade**

- `src/services/firebase.js`: export `isFirebaseConfigured(env = import.meta.env)` and `getFirebaseServices()` (lazy singleton returning `{ app, db, auth }` or `null` when unconfigured).
- `src/services/seedData.js`: generate 12 realistic transactions across `anchorMonthKey`, `-1` month, and `-2` months (Salary, Freelance, Rent, Groceries, Utilities, Transport, Dining, Healthcare, Education, Entertainment) so charts look meaningful immediately on first launch.
- `src/services/localTransactionRepo.js`: safe `JSON.parse` with fallback to `createSeedTransactions()`, in-memory subscriber `Set`, and `resetDemoData()`.
- `src/services/firestoreTransactionRepo.js`: ensures anonymous auth via `ensureSignedIn(auth)`, uses `collection(db, "users", uid, "transactions")`, `onSnapshot`, `addDoc`, `updateDoc`, `deleteDoc`, converting Firestore `Timestamp` to epoch ms on read.
- `src/services/transactionRepository.js`: selects Firestore repo when `getFirebaseServices()` is non-null, otherwise local Demo repo.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/test/repository.test.js`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/services src/test/repository.test.js
git commit -m "feat: add Firebase Firestore and local demo transaction repositories"
```

---

### Task 5: Design Tokens, Theme Hook, Header & Monthly KPI Summary Cards

**Files:**
- Create: `personal-expense-tracker/src/styles/tokens.css`
- Create: `personal-expense-tracker/src/styles/app.css`
- Create: `personal-expense-tracker/src/hooks/useTheme.js`
- Create: `personal-expense-tracker/src/components/HeaderBar.jsx`
- Create: `personal-expense-tracker/src/components/SummaryCards.jsx`
- Test: `personal-expense-tracker/src/test/HeaderAndSummary.test.jsx`

**Interfaces:**
- Consumes: `formatCurrency` (`src/config/currency.js`), `formatMonthLabel`, `shiftMonthKey` (`src/domain/analytics.js`)
- Produces:
  - `useTheme() -> { theme: "dark" | "light", toggleTheme: () => void }`
  - `<HeaderBar monthKey={string | null} onSelectMonth={fn} mode={"firebase" | "demo"} onResetDemo={fn} theme={string} onToggleTheme={fn} />`
  - `<SummaryCards summary={{ incomeCents, expenseCents, netCents, savingsRate, count }} periodLabel={string} />`

- [ ] **Step 1: Write failing component tests for HeaderBar and SummaryCards**

Create `src/test/HeaderAndSummary.test.jsx` asserting:
- `HeaderBar` displays formatted month (e.g., `"Dec 2026"`), invokes `onSelectMonth("2026-11")` on Previous click, `onSelectMonth("2027-01")` on Next click, toggles `"All Time"` (`null`), shows the Demo Mode banner + `"Reset Demo Data"` button when `mode === "demo"`, and hides that banner when `mode === "firebase"`.
- `SummaryCards` renders formatted Income, Expenses, Net Balance, and Savings Rate (`"42.5%"` when positive).
- **Review Focus #5:** `SummaryCards` renders `"—"` (never `"NaN%"` or `"-Infinity%"`) when `savingsRate === null`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/test/HeaderAndSummary.test.jsx`
Expected: FAIL (components not found).

- [ ] **Step 3: Implement design tokens, responsive stylesheet, `useTheme`, `HeaderBar`, and `SummaryCards`**

- `src/styles/tokens.css`: define `:root` (dark default: `#0F172A` bg, `#192134` card, `#F8FAFC` text, `#94A3B8` muted, `#3B82F6` primary, `#34D399` income, `#F87171` expense) and `[data-theme="light"]` (`#F8FAFC` bg, `#FFFFFF` card, `#0F172A` text, `#475569` muted, `#1E40AF` primary, `#059669` income, `#DC2626` expense), font families (`IBM Plex Sans`, `Fira Code`), spacing, radii, `:focus-visible` ring, and `@media (prefers-reduced-motion: reduce)`.
- `src/styles/app.css`: responsive container (`max-width: 1200px`), 4-col KPI grid (`<=960px` 2-col, `<=520px` 1-col), 2-col chart & workspace grids stacking cleanly on mobile (`375px` safe, zero horizontal overflow), `tabular-nums` on monetary values.
- `src/hooks/useTheme.js`: reads/writes `localStorage.getItem("expense-tracker-theme")`, applies `document.documentElement.dataset.theme`.
- `src/components/HeaderBar.jsx` & `src/components/SummaryCards.jsx`: use `lucide-react` icons (`Wallet`, `ChevronLeft`, `ChevronRight`, `Sun`, `Moon`, `RotateCcw`, `TrendingUp`, `TrendingDown`, `Scale`, `Percent`) with `aria-hidden="true"` on decorative icons and accessible `aria-label` on icon-only buttons.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/test/HeaderAndSummary.test.jsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/styles src/hooks/useTheme.js src/components/HeaderBar.jsx src/components/SummaryCards.jsx src/test/HeaderAndSummary.test.jsx
git commit -m "feat: add design tokens, theme hook, header navigator, and KPI summary cards"
```

---

### Task 6: Transaction Form & Filterable Transaction History

**Files:**
- Create: `personal-expense-tracker/src/components/TransactionForm.jsx`
- Create: `personal-expense-tracker/src/components/TransactionList.jsx`
- Test: `personal-expense-tracker/src/test/TransactionFormAndList.test.jsx`

**Interfaces:**
- Consumes: `getCategoriesByType`, `getCategoryById`, `getDefaultCategoryId` (`src/domain/categories.js`), `centsToInputString` (`src/domain/money.js`), `validateTransactionInput` (`src/domain/validation.js`), `formatCurrency` (`src/config/currency.js`)
- Produces:
  - `<TransactionForm editingTransaction={Tx | null} defaultDate={string} onSubmit={async (normalized) => void} onCancelEdit={() => void} />`
  - `<TransactionList transactions={Tx[]} filters={{ type, categoryId, query }} onFiltersChange={fn} onEdit={(tx) => void} onDelete={async (id) => void} />`

- [ ] **Step 1: Write failing tests for form validation, input preservation, type switching, and list filters**

Create `src/test/TransactionFormAndList.test.jsx` asserting:
- **Review Focus #1:** Submitting an invalid amount (`"12.345"` or `"-10"`) renders a focusable `role="alert"` error summary linking to the invalid field, sets `aria-invalid="true"`, and **preserves** the user's entered description, amount, and date (does not clear the form).
- **Review Focus #2:** Switching transaction type from `Expense` to `Income` updates the Category `<select>` options to income categories and resets `categoryId` to `"salary"`.
- Valid submission calls `onSubmit` with normalized integer cents (`amountCents`), and resets form fields only after `onSubmit` resolves; if `onSubmit` rejects, shows an error banner while keeping all entered values.
- Editing mode pre-populates all fields from `editingTransaction` and shows `"Save Changes"` + `"Cancel"`.
- `TransactionList` renders transactions with category badges + formatted signed amounts, filters via search/type/category controls, requires two-step inline confirmation before calling `onDelete(id)`, and displays an accessible empty state when no transactions match.

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/test/TransactionFormAndList.test.jsx`
Expected: FAIL (components not found).

- [ ] **Step 3: Implement `TransactionForm.jsx` and `TransactionList.jsx`**

- `TransactionForm.jsx`: segmented Expense/Income toggle (`aria-pressed`), labeled inputs for Amount, Category (filtered by `type`), Date (`type="date"`), Description, and optional Note; blur validation only after non-empty input; full validation on submit with `errorSummaryRef.current.focus()` and anchor links to field IDs; never clears values on validation or submission failure.
- `TransactionList.jsx`: search input, type filter (`All`, `Income`, `Expense`), category filter, transaction list items with Lucide category icon, date, note preview, signed tabular amount, Edit button, and inline Delete -> Confirm/Cancel buttons.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/test/TransactionFormAndList.test.jsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/TransactionForm.jsx src/components/TransactionList.jsx src/test/TransactionFormAndList.test.jsx
git commit -m "feat: add accessible transaction form and filterable transaction history"
```

---

### Task 7: Chart.js Financial Visualizations, App Integration & Full Verification

**Files:**
- Create: `personal-expense-tracker/src/components/ChartsPanel.jsx`
- Create: `personal-expense-tracker/src/hooks/useTransactions.js`
- Create: `personal-expense-tracker/src/App.jsx`
- Create: `personal-expense-tracker/src/main.jsx`
- Create: `personal-expense-tracker/README.md`
- Test: `personal-expense-tracker/src/test/AppIntegration.test.jsx`

**Interfaces:**
- Consumes: `transactionRepository` (`src/services/transactionRepository.js`), analytics helpers (`src/domain/analytics.js`), `HeaderBar`, `SummaryCards`, `TransactionForm`, `TransactionList`, `useTheme`
- Produces:
  - `<ChartsPanel monthlySeries={...} categoryBreakdown={...} theme={"dark" | "light"} />`
  - `useTransactions(repo?) -> { transactions, loading, error, mode, addTransaction, updateTransaction, deleteTransaction, resetDemoData }`
  - `<App repo?={TransactionRepo} />`

- [ ] **Step 1: Write failing integration tests covering ChartsPanel and end-to-end App flows**

Create `src/test/AppIntegration.test.jsx` (mocking `react-chartjs-2`'s `Bar` and `Doughnut` to render lightweight accessible test containers exposing their `data` prop):
- Renders seeded transactions in Demo Mode, displays both chart panels and the sorted accessible category breakdown list (category name, formatted amount, and `%`).
- Adding a new expense transaction via `TransactionForm` immediately updates the KPI cards (`Total Expenses`, `Net Balance`), adds the item to `TransactionList`, and updates the category breakdown.
- Editing and deleting a transaction updates KPI totals and history consistently.
- **Review Focus #5:** Navigating to an empty month (e.g. a future month with 0 transactions) displays `"—"` for Savings Rate and accessible empty-state messages in both the category chart panel and transaction history without errors.

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/test/AppIntegration.test.jsx`
Expected: FAIL (components/App not found).

- [ ] **Step 3: Implement `ChartsPanel.jsx`, `useTransactions.js`, `App.jsx`, `main.jsx`, and `README.md`**

- `src/components/ChartsPanel.jsx`: register required Chart.js components (`CategoryScale`, `LinearScale`, `BarElement`, `ArcElement`, `Tooltip`, `Legend`), render:
  1. **Monthly Cash Flow** (`Bar` chart comparing Income vs Expenses over 6 months, currency-formatted Y-axis and tooltips, plus concise screen-reader/visible summary caption).
  2. **Expenses by Category** (`Doughnut` chart paired with a visible sorted breakdown list displaying color swatch + label + exact currency total + percentage, and an accessible empty state when `categoryBreakdown.length === 0`).
- `src/hooks/useTransactions.js`: subscribes to `repo.subscribe`, exposes `addTransaction`, `updateTransaction`, `deleteTransaction`, `resetDemoData`, `loading`, `error`, and `mode`.
- `src/App.jsx`: wires `useTheme`, `useTransactions`, selected `monthKey`, `filters`, and `editingTransaction` across `HeaderBar`, `SummaryCards`, `ChartsPanel`, `TransactionForm`, and `TransactionList`.
- `src/main.jsx`: imports `tokens.css` and `app.css`, mounts `<App />` in `React.StrictMode`.
- `README.md`: documents local setup (`npm install`, `npm run dev`, `npm test`), how Demo Mode works automatically, and step-by-step Firebase setup (copy `.env.example` -> `.env`, enable Anonymous Auth & Firestore, deploy `firestore.rules`).

- [ ] **Step 4: Run full test suite and production build**

Run: `npm test`
Expected: ALL test suites PASS.

Run: `npm run build`
Expected: Vite production build succeeds cleanly into `dist/` with 0 errors.

- [ ] **Step 5: Commit**

```bash
git add src/components/ChartsPanel.jsx src/hooks/useTransactions.js src/App.jsx src/main.jsx src/test/AppIntegration.test.jsx README.md
git commit -m "feat: add Chart.js visualizations, full app integration, and README"
```
