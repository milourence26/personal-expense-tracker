# Personal Expense Tracker

A responsive, user-friendly personal finance web app built with **React**, **JavaScript**, **Firebase**, and **Chart.js** for logging income and expenses, tracking budgets, automating recurring entries, and visualizing spending trends.

## Features

- **Custom Brand Identity:** Vector SVG logo and matching favicon with dark and light themes.
- **Income & Expense Entry:** Add, edit, and delete transactions with exact integer-cent math, smart keyword auto-categorization, wallet tags (`Cash`, `Bank`, `E-Wallet`, `Credit Card`), and focusable form error summaries.
- **Monthly Summaries & Multi-Currency:** Live KPI cards (Total Income, Total Expenses, Net Balance, Savings Rate) with month-over-month percentage deltas and live currency switching (`PHP`, `USD`, `EUR`, `GBP`, `JPY`).
- **Financial Charts (Chart.js):** Toggle between **6-Month Cash Flow** (grouped bar) and **Daily Spending** (line trend), plus **Expenses by Category** (doughnut + accessible percentage breakdown).
- **Budgets & Recurring Automation:** Set monthly category budgets with 80%/100% progress alerts, and define recurring salary/bill rules with idempotent 1-click posting.
- **CSV Import & Export:** Formula-safe CSV export and validated CSV statement import with a downloadable template.
- **Optional Accounts & Zero-Friction Demo Mode:** Works immediately in browser Demo Mode when Firebase env vars are absent; when Firebase is configured, supports automatic anonymous sync plus optional Email/Password or Google Sign-In (`users/{uid}/transactions` secured by `firestore.rules`).

## Getting Started

```bash
npm install
npm run dev
```

Run tests and production build:

```bash
npm test
npm run build
```

## Connecting Firebase

1. Create a Firebase project at [console.firebase.google.com](https://console.firebase.google.com/).
2. Enable **Authentication** (Anonymous, plus Email/Password and Google if you want optional sign-in) and create a **Cloud Firestore** database.
3. Copy `.env.example` to `.env.local` and fill in your Firebase web app config values (`VITE_FIREBASE_*`).
4. Deploy the included security rules (`firestore.rules`).
5. Restart `npm run dev` — the header switches from **Local Demo Storage** to **Firebase Synced**.
