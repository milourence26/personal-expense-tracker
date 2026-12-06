# Personal Expense Tracker

A responsive personal finance application built with **React**, **JavaScript**, **Firebase**, and **Chart.js** for logging income and expenses, organizing transactions by category, inspecting monthly summaries, and visualizing spending trends.

## Features

- **Income & Expense Entry:** Add, edit, and delete transactions with exact integer-cent math, category-type validation, and accessible form error summaries.
- **Categories & History:** 5 income categories and 9 expense categories with search, type, category, and month/All-Time filtering.
- **Monthly Summaries:** Real-time KPI cards for Total Income, Total Expenses, Net Balance, and Savings Rate.
- **Financial Charts (Chart.js):** 6-month Income vs. Expenses grouped bar chart and Expenses by Category doughnut chart paired with an accessible percentage breakdown list.
- **Firebase + Zero-Friction Demo Mode:** Syncs live to Firebase Firestore (`users/{uid}/transactions`) when configured, and automatically falls back to a pre-seeded `localStorage` Demo Mode when Firebase keys are not present.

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
2. Enable **Authentication → Anonymous** sign-in and create a **Cloud Firestore** database.
3. Copy `.env.example` to `.env.local` and fill in your Firebase web app config values (`VITE_FIREBASE_*`).
4. Deploy the included security rules (`firestore.rules`) to restrict each user to their own `users/{userId}/transactions` collection.
5. Restart `npm run dev` — the header status switches from **Local Demo Storage** to **Firebase Synced**.
