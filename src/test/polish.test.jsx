import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, renderHook, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { formatCurrency } from "../config/currency";
import { getCategoryById } from "../domain/categories";
import { useTheme } from "../hooks/useTheme";
import { createFirestoreTransactionRepo } from "../services/firestoreTransactionRepo";

const firestoreMocks = vi.hoisted(() => ({
  collection: vi.fn((_db, ...segments) => ({ path: segments.join("/") })),
  doc: vi.fn((_db, ...segments) => ({ path: segments.join("/") })),
  query: vi.fn((colRef, ...constraints) => ({ colRef, constraints })),
  orderBy: vi.fn((field, dir) => ({ field, dir })),
  onSnapshot: vi.fn(),
  addDoc: vi.fn(),
  updateDoc: vi.fn(),
  deleteDoc: vi.fn(),
  serverTimestamp: vi.fn(() => "__SERVER_TS__"),
}));

const authMocks = vi.hoisted(() => ({
  signInAnonymously: vi.fn(),
}));

vi.mock("firebase/firestore", () => firestoreMocks);
vi.mock("firebase/auth", () => authMocks);

vi.mock("react-chartjs-2", () => ({
  Bar: ({ data, options, "aria-label": ariaLabel }) => (
    <div
      data-testid="polish-bar-chart"
      data-animation={String(options?.animation)}
      data-labels={data.labels.join(",")}
      aria-label={ariaLabel}
    />
  ),
  Doughnut: ({ data, options, "aria-label": ariaLabel }) => (
    <div
      data-testid="polish-doughnut-chart"
      data-animation={String(options?.animation)}
      data-labels={data.labels.join(",")}
      aria-label={ariaLabel}
    />
  ),
}));

import ChartsPanel from "../components/ChartsPanel";
import TransactionForm from "../components/TransactionForm";
import TransactionList from "../components/TransactionList";
import App from "../App";
import { createLocalTransactionRepo } from "../services/localTransactionRepo";

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

describe("Polish: currency, categories, theme, and auth readiness", () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.removeAttribute("data-theme");
    vi.clearAllMocks();
  });

  it("formats negative zero without a leading minus sign", () => {
    expect(formatCurrency(-0)).not.toMatch(/^-/);
  });

  it("gives utilities category an accessible darker amber fill for white icon contrast", () => {
    const utilities = getCategoryById("utilities");
    expect(utilities?.color).toBe("#B45309");
  });

  it("persists theme toggle to localStorage and documentElement.dataset.theme", () => {
    const { result } = renderHook(() => useTheme());
    expect(result.current.theme).toBe("light");
    expect(document.documentElement.dataset.theme).toBe("light");

    act(() => {
      result.current.toggleTheme();
    });
    expect(result.current.theme).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(window.localStorage.getItem("expense-tracker-theme-v2")).toBe("dark");
  });

  it("awaits auth.authStateReady before falling back to signInAnonymously", async () => {
    const fakeAuth = {
      currentUser: null,
      authStateReady: vi.fn(async () => {
        fakeAuth.currentUser = { uid: "restored-uid" };
      }),
    };
    firestoreMocks.addDoc.mockResolvedValue({ id: "tx-restored" });

    const repo = createFirestoreTransactionRepo({ db: {}, auth: fakeAuth });
    await repo.add({
      type: "expense",
      amountCents: 1000,
      categoryId: "food",
      date: "2026-12-06",
      description: "Tea",
      note: "",
    });

    expect(fakeAuth.authStateReady).toHaveBeenCalledTimes(1);
    expect(authMocks.signInAnonymously).not.toHaveBeenCalled();
  });
});

describe("Polish: focus management, charts reduced-motion, and demo reset", () => {
  it("focuses the target input when clicking an error-summary link and focuses submitError alert on rejection", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockRejectedValue(new Error("Save failed"));

    render(
      <TransactionForm
        editingTransaction={null}
        defaultDate="2026-12-06"
        onSubmit={onSubmit}
        onCancelEdit={vi.fn()}
      />,
    );

    await user.click(screen.getByRole("button", { name: /add expense/i }));
    const amountLink = screen.getByRole("link", {
      name: /enter a positive amount/i,
    });
    await user.click(amountLink);
    expect(screen.getByLabelText(/^amount$/i)).toHaveFocus();

    await user.type(screen.getByLabelText(/^amount$/i), "100");
    await user.type(screen.getByLabelText(/^description$/i), "Valid item");
    await user.click(screen.getByRole("button", { name: /add expense/i }));

    const submitAlert = await screen.findByText(/save failed/i);
    expect(submitAlert.closest('[role="alert"]')).toHaveFocus();
  });

  it("restores focus to Delete button when cancelling delete confirmation and supports dropdown filters", async () => {
    const user = userEvent.setup();
    const onFiltersChange = vi.fn();

    render(
      <TransactionList
        transactions={[
          {
            id: "tx-1",
            type: "expense",
            amountCents: 10000,
            categoryId: "food",
            date: "2026-12-05",
            description: "Lunch",
            note: "",
          },
        ]}
        filters={{ type: "all", categoryId: "all", query: "" }}
        onFiltersChange={onFiltersChange}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    await user.click(screen.getByRole("button", { name: /toggle filters/i }));
    await user.click(screen.getByRole("combobox", { name: /filter by type/i }));
    await user.click(screen.getByRole("option", { name: /^expenses$/i }));
    expect(onFiltersChange).toHaveBeenCalledWith({
      type: "expense",
      categoryId: "all",
      query: "",
    });

    await user.click(
      screen.getByRole("combobox", { name: /filter by category/i }),
    );
    await user.click(screen.getByRole("option", { name: /food & dining/i }));
    expect(onFiltersChange).toHaveBeenCalledWith({
      type: "all",
      categoryId: "food",
      query: "",
    });

    await user.click(screen.getByRole("button", { name: /delete lunch/i }));
    await user.click(screen.getByRole("button", { name: /^cancel$/i }));
    expect(screen.getByRole("button", { name: /delete lunch/i })).toHaveFocus();
  });

  it("displays explicit 6-month date range and disables Chart.js animations under prefers-reduced-motion", () => {
    const originalMatchMedia = window.matchMedia;
    window.matchMedia = vi.fn().mockReturnValue({ matches: true });

    try {
      render(
        <ChartsPanel
          monthlySeries={[
            { monthKey: "2026-07", label: "Jul 2026", incomeCents: 0, expenseCents: 0 },
            { monthKey: "2026-12", label: "Dec 2026", incomeCents: 50000, expenseCents: 20000 },
          ]}
          categoryBreakdown={[
            { categoryId: "food", label: "Food & Dining", color: "#F97316", totalCents: 20000, percentage: 100, count: 1 },
          ]}
          theme="dark"
          periodLabel="Dec 2026"
        />,
      );

      expect(screen.getByText(/Jul 2026 – Dec 2026/i)).toBeInTheDocument();
      expect(screen.getByTestId("polish-bar-chart")).toHaveAttribute(
        "data-animation",
        "false",
      );
      expect(screen.getByTestId("polish-doughnut-chart")).toHaveAttribute(
        "data-animation",
        "false",
      );
    } finally {
      window.matchMedia = originalMatchMedia;
    }
  });

  it("closes edit modal cleanly when cancelled and opens fresh Add Transaction on Log Income", async () => {
    const user = userEvent.setup();
    const repo = createLocalTransactionRepo(
      createMemoryStorage(),
      "test:reset-edit",
      "2026-12",
      { seedOnEmpty: true },
    );

    render(<App repo={repo} initialMonthKey="2026-12" />);

    await user.click(
      screen.getByRole("button", { name: /edit apartment rent/i }),
    );
    expect(
      screen.getByRole("dialog", { name: /edit transaction/i }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /^cancel$/i }));
    expect(
      screen.queryByRole("dialog", { name: /edit transaction/i }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /log income/i }));
    expect(
      screen.getByRole("dialog", { name: /add transaction/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /^add income$/i }),
    ).toBeInTheDocument();
  });
});
