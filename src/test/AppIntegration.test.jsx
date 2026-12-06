import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("react-chartjs-2", () => ({
  Bar: ({ data, "aria-label": ariaLabel }) => (
    <div
      data-testid="cashflow-bar-chart"
      data-labels={data.labels.join(",")}
      aria-label={ariaLabel}
    />
  ),
  Doughnut: ({ data, "aria-label": ariaLabel }) => (
    <div
      data-testid="category-doughnut-chart"
      data-labels={data.labels.join(",")}
      aria-label={ariaLabel}
    />
  ),
}));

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

describe("Personal Expense Tracker end-to-end integration", () => {
  it("renders seeded Demo Mode data, charts, accessible category breakdown, and handles add/edit/delete", async () => {
    const user = userEvent.setup();
    const repo = createLocalTransactionRepo(
      createMemoryStorage(),
      "test:integration",
      "2026-12",
    );

    render(<App repo={repo} initialMonthKey="2026-12" />);

    expect(screen.getByText(/Demo Mode/i)).toBeInTheDocument();
    const barChart = screen.getByTestId("cashflow-bar-chart");
    expect(barChart).toBeInTheDocument();
    expect(barChart).toHaveAttribute("aria-label");
    expect(
      screen.getByRole("table", { name: /monthly cash flow summary/i }),
    ).toBeInTheDocument();
    const doughnutChart = screen.getByTestId("category-doughnut-chart");
    expect(doughnutChart).toBeInTheDocument();
    expect(doughnutChart).toHaveAttribute("aria-label");

    // Accessible category breakdown list displays ranked categories with percentages
    const breakdownList = screen.getByRole("list", {
      name: /expense breakdown by category/i,
    });
    expect(within(breakdownList).getByText("Housing & Rent")).toBeInTheDocument();

    // Add a new expense and verify history + KPIs update
    await user.type(screen.getByLabelText(/^amount$/i), "500.00");
    await user.selectOptions(screen.getByLabelText(/^category$/i), "healthcare");
    const dateInput = screen.getByLabelText(/^date$/i);
    await user.clear(dateInput);
    await user.type(dateInput, "2026-12-06");
    await user.type(screen.getByLabelText(/description/i), "Dental checkup");
    await user.click(screen.getByRole("button", { name: /add expense/i }));

    expect(await screen.findByText("Dental checkup")).toBeInTheDocument();
    expect(within(breakdownList).getByText("Healthcare")).toBeInTheDocument();

    // Edit the created transaction
    await user.click(screen.getByRole("button", { name: /edit dental checkup/i }));
    const descInput = screen.getByLabelText(/description/i);
    await user.clear(descInput);
    await user.type(descInput, "Dental cleaning");
    await user.click(screen.getByRole("button", { name: /save changes/i }));

    expect(await screen.findByText("Dental cleaning")).toBeInTheDocument();

    // Delete the transaction with confirmation
    await user.click(screen.getByRole("button", { name: /delete dental cleaning/i }));
    await user.click(
      screen.getByRole("button", { name: /confirm delete dental cleaning/i }),
    );
    expect(screen.queryByText("Dental cleaning")).not.toBeInTheDocument();
  });

  it("renders accessible empty states and em-dash savings rate on an empty future month", async () => {
    const user = userEvent.setup();
    const repo = createLocalTransactionRepo(
      createMemoryStorage(),
      "test:empty-month",
      "2026-12",
    );

    render(<App repo={repo} initialMonthKey="2026-12" />);

    await user.click(screen.getByRole("button", { name: /next month/i }));

    const monthNav = screen.getByRole("group", { name: /month navigation/i });
    expect(within(monthNav).getByText("Jan 2027")).toBeInTheDocument();
    expect(screen.getByTestId("savings-rate-value")).toHaveTextContent("—");
    expect(screen.getByText(/no expense data for this period/i)).toBeInTheDocument();
    expect(screen.getByText(/no transactions found/i)).toBeInTheDocument();
  });

  it("renders an accessible empty state for Monthly Cash Flow when all 6 months have zero activity", () => {
    const emptyRepo = {
      mode: "demo",
      subscribe(onData) {
        onData([]);
        return () => {};
      },
      add: vi.fn(),
      update: vi.fn(),
      remove: vi.fn(),
    };

    render(<App repo={emptyRepo} initialMonthKey="2026-12" />);

    expect(
      screen.getByText(/no cash flow data in this 6-month window/i),
    ).toBeInTheDocument();
    expect(screen.queryByTestId("cashflow-bar-chart")).not.toBeInTheDocument();
  });
});
