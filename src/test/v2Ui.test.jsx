import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("react-chartjs-2", () => ({
  Bar: ({ data, "aria-label": ariaLabel }) => (
    <div
      data-testid="v2-bar-chart"
      data-labels={data.labels.join(",")}
      aria-label={ariaLabel}
    />
  ),
  Line: ({ data, "aria-label": ariaLabel }) => (
    <div
      data-testid="v2-line-chart"
      data-labels={data.labels.join(",")}
      aria-label={ariaLabel}
    />
  ),
  Doughnut: ({ data, "aria-label": ariaLabel }) => (
    <div
      data-testid="v2-doughnut-chart"
      data-labels={data.labels.join(",")}
      aria-label={ariaLabel}
    />
  ),
}));

import App from "../App";
import AuthModal from "../components/AuthModal";
import { createLocalTransactionRepo } from "../services/localTransactionRepo";
import { setActiveCurrency } from "../config/currency";

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

describe("Personal Expense Tracker v2 features", () => {
  beforeEach(() => {
    window.localStorage.clear();
    setActiveCurrency("PHP");
  });

  it("renders custom SVG brand logo, switches currency live, toggles daily chart, and auto-suggests category", async () => {
    const user = userEvent.setup();
    const repo = createLocalTransactionRepo(
      createMemoryStorage(),
      "test:v2-overview",
      "2026-12",
      { seedOnEmpty: true },
    );

    const { container } = render(<App repo={repo} initialMonthKey="2026-12" />);

    expect(container.querySelector(".brand-logo-svg")).toBeInTheDocument();

    // Switch currency from PHP to USD via ModernSelect and verify real FX conversion + rate chip
    await user.click(screen.getByRole("combobox", { name: /display currency/i }));
    await user.click(screen.getByRole("option", { name: /usd/i }));
    const summarySection = screen.getByLabelText(/monthly financial summary/i);
    expect(within(summarySection).getByText("$980.40")).toBeInTheDocument();
    expect(within(summarySection).getByTestId("fx-rate-badge")).toHaveTextContent(
      /1 PHP = 0\.0172 USD/i,
    );

    // Toggle 6-Month Cash Flow -> Daily Spending line chart
    await user.click(screen.getByRole("button", { name: /^daily$/i }));
    expect(screen.getByTestId("v2-line-chart")).toBeInTheDocument();

    // Open Transaction Modal via Log Expense and test smart auto-categorization
    await user.click(screen.getByRole("button", { name: /log expense/i }));
    await user.type(screen.getByLabelText(/^description$/i), "Grab ride home");
    const applyBtn = screen.getByRole("button", {
      name: /suggested category: transportation/i,
    });
    await user.click(applyBtn);
    expect(
      screen.getByRole("combobox", { name: /^category$/i }),
    ).toHaveAttribute("data-value", "transport");
  });

  it("supports Budgets & Automation tab, Account modal, optional Load Sample Data, and Clear All Data", async () => {
    const user = userEvent.setup();
    const repo = createLocalTransactionRepo(
      createMemoryStorage(),
      "test:v2-automation",
      "2026-12",
    );

    render(<App repo={repo} initialMonthKey="2026-12" />);

    // Open Account modal (lazy-loaded) and save display name
    await user.click(screen.getByRole("button", { name: /^account$/i }));
    expect(
      await screen.findByRole("dialog", { name: /account & sync/i }),
    ).toBeInTheDocument();
    await user.type(screen.getByLabelText(/your display name/i), "Milourence");
    await user.click(screen.getByRole("button", { name: /save display name/i }));
    await user.click(screen.getByRole("button", { name: /close account dialog/i }));
    expect(screen.getByRole("button", { name: /milourence/i })).toBeInTheDocument();

    // Opt in to Load Sample Data from Import & Export tab (lazy-loaded)
    await user.click(screen.getByRole("button", { name: /import & export/i }));
    await user.click(
      await screen.findByRole("button", { name: /load sample data/i }),
    );
    expect(
      await screen.findByText(/loaded optional sample data/i),
    ).toBeInTheDocument();

    // Navigate to next month (Jan 2027) where 3 recurring entries are due
    await user.click(screen.getByRole("button", { name: /next month/i }));
    await user.click(
      screen.getByRole("button", { name: /budgets & automation/i }),
    );

    expect(
      await screen.findByRole("heading", { name: /monthly category budgets/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /recurring transactions/i }),
    ).toBeInTheDocument();

    // Set a new budget for Healthcare
    await user.click(screen.getByRole("combobox", { name: /expense category/i }));
    await user.click(screen.getByRole("option", { name: /^healthcare$/i }));
    await user.type(screen.getByLabelText(/monthly limit/i), "3000");
    await user.click(screen.getByRole("button", { name: /set budget/i }));
    const budgetList = screen.getByRole("list", {
      name: /monthly budget progress/i,
    });
    expect(within(budgetList).getByText("Healthcare")).toBeInTheDocument();

    // Post due recurring entries for Jan 2027
    await user.click(screen.getByRole("button", { name: /post 3 due/i }));
    expect(screen.queryByRole("button", { name: /post 3 due/i })).not.toBeInTheDocument();

    // Switch back to Overview and confirm posted transactions appear
    await user.click(screen.getByRole("button", { name: /^overview$/i }));
    expect(
      screen.getByText("Monthly software developer salary"),
    ).toBeInTheDocument();
    expect(screen.getByText("Apartment rent")).toBeInTheDocument();

    // Clear all data via Workspace Management
    await user.click(screen.getByRole("button", { name: /import & export/i }));
    await user.click(screen.getByRole("button", { name: /clear all data/i }));
    await user.click(screen.getByRole("button", { name: /confirm clear all/i }));
    expect(
      await screen.findByText(/cleared all transactions, budgets, and recurring rules/i),
    ).toBeInTheDocument();
  });

  it("renders modern Firebase AuthModal with Google OAuth, password visibility toggle, and friendly error messaging", async () => {
    const user = userEvent.setup();
    const signInEmail = vi.fn().mockResolvedValue(undefined);
    const signInGoogle = vi.fn().mockResolvedValue(undefined);

    render(
      <AuthModal
        open
        onClose={vi.fn()}
        auth={{
          isFirebase: true,
          user: { uid: "anon-1", isAnonymous: true },
          guestName: "",
          displayLabel: "Account",
          authError: "Firebase: Error (auth/invalid-credential).",
          busy: false,
          setGuestName: vi.fn(),
          signInEmail,
          registerEmail: vi.fn(),
          signInGoogle,
          logout: vi.fn(),
        }}
      />,
    );

    expect(
      screen.getByRole("button", { name: /continue with google/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/incorrect email or password/i),
    ).toBeInTheDocument();

    const passwordInput = screen.getByLabelText(/^password \(min\. 6 characters\)$/i);
    expect(passwordInput).toHaveAttribute("type", "password");
    await user.click(screen.getByRole("button", { name: /show password/i }));
    expect(passwordInput).toHaveAttribute("type", "text");

    await user.type(screen.getByLabelText(/^email$/i), "test@example.com");
    await user.type(passwordInput, "secret123");
    const submitBtn = screen
      .getAllByRole("button", { name: /^sign in$/i })
      .find((btn) => btn.getAttribute("type") === "submit");
    await user.click(submitBtn);
    expect(signInEmail).toHaveBeenCalledWith("test@example.com", "secret123");
  });

  it("renders dismissible Quick Start card on empty workspace and interactive Help & Quick Start Guide modal", async () => {
    const user = userEvent.setup();
    const repo = createLocalTransactionRepo(
      createMemoryStorage(),
      "test:help-guide",
      "2026-12",
    );

    render(<App repo={repo} initialMonthKey="2026-12" />);

    // Quick Start onboarding card is visible on an empty workspace and dismissible
    expect(
      screen.getByRole("heading", { name: /quick start/i }),
    ).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: /dismiss quick start guide/i }),
    );
    expect(
      screen.queryByRole("heading", { name: /quick start/i }),
    ).not.toBeInTheDocument();

    // Topbar '?' button opens the Help & Quick Start Guide dialog (lazy-loaded) with direct navigation actions
    await user.click(
      screen.getByRole("button", { name: /open help and quick guide/i }),
    );
    const dialog = await screen.findByRole("dialog", {
      name: /help & quick start guide/i,
    });
    expect(dialog).toBeInTheDocument();
    expect(
      within(dialog).getByText(/log income & expenses/i),
    ).toBeInTheDocument();

    await user.click(
      within(dialog).getByRole("button", {
        name: /open budgets & automation/i,
      }),
    );
    expect(
      screen.queryByRole("dialog", { name: /help & quick start guide/i }),
    ).not.toBeInTheDocument();
    expect(
      await screen.findByRole("heading", { name: /monthly category budgets/i }),
    ).toBeInTheDocument();
  });

  it("keeps Sample Preview non-destructive and restores untouched real data via Back to Real Data", async () => {
    const user = userEvent.setup();
    const repo = createLocalTransactionRepo(
      createMemoryStorage(),
      "test:sample-preview-safe",
      "2026-12",
    );

    await repo.add({
      type: "expense",
      amountCents: 18500,
      categoryId: "food",
      date: "2026-12-09",
      description: "My real iced coffee",
      wallet: "GCash",
      note: "",
    });

    render(<App repo={repo} initialMonthKey="2026-12" />);
    expect(await screen.findByText("My real iced coffee")).toBeInTheDocument();

    // Enter Sample Preview from Import & Export tab
    await user.click(screen.getByRole("button", { name: /import & export/i }));
    await user.click(
      await screen.findByRole("button", { name: /load sample data/i }),
    );
    expect(screen.getByText(/sample preview mode/i)).toBeInTheDocument();

    // Verify sample data is shown on Overview (real data temporarily hidden)
    await user.click(screen.getByRole("button", { name: /^overview$/i }));
    expect(screen.getByText("Apartment rent")).toBeInTheDocument();
    expect(screen.queryByText("My real iced coffee")).not.toBeInTheDocument();

    // Click Back to Real Data -> sample data disappears, real data returns intact!
    await user.click(
      screen.getByRole("button", { name: /back to real data/i }),
    );
    expect(screen.queryByText(/sample preview mode/i)).not.toBeInTheDocument();
    expect(screen.queryByText("Apartment rent")).not.toBeInTheDocument();
    expect(screen.getByText("My real iced coffee")).toBeInTheDocument();
  });
});
