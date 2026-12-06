import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import HeaderBar from "../components/HeaderBar";
import SummaryCards from "../components/SummaryCards";

describe("HeaderBar", () => {
  it("navigates previous/next months and toggles All Time mode", async () => {
    const user = userEvent.setup();
    const onSelectMonth = vi.fn();
    const onToggleTheme = vi.fn();
    const onResetDemo = vi.fn();

    render(
      <HeaderBar
        monthKey="2026-12"
        onSelectMonth={onSelectMonth}
        mode="demo"
        onResetDemo={onResetDemo}
        theme="dark"
        onToggleTheme={onToggleTheme}
      />,
    );

    expect(screen.getByText("Dec 2026")).toBeInTheDocument();
    expect(screen.getByText(/Demo Mode/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /previous month/i }));
    expect(onSelectMonth).toHaveBeenCalledWith("2026-11");

    await user.click(screen.getByRole("button", { name: /next month/i }));
    expect(onSelectMonth).toHaveBeenCalledWith("2027-01");

    await user.click(screen.getByRole("button", { name: /all time/i }));
    expect(onSelectMonth).toHaveBeenCalledWith(null);

    await user.click(screen.getByRole("button", { name: /reset demo data/i }));
    expect(onResetDemo).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("button", { name: /switch to light theme/i }));
    expect(onToggleTheme).toHaveBeenCalledTimes(1);
  });

  it("hides the Demo Mode banner when connected to Firebase", () => {
    render(
      <HeaderBar
        monthKey="2026-12"
        onSelectMonth={vi.fn()}
        mode="firebase"
        onResetDemo={vi.fn()}
        theme="light"
        onToggleTheme={vi.fn()}
      />,
    );

    expect(screen.queryByText(/Demo Mode/i)).not.toBeInTheDocument();
    expect(screen.getByText(/Firebase Synced/i)).toBeInTheDocument();
  });
});

describe("SummaryCards", () => {
  it("renders formatted income, expenses, net balance, and savings rate", () => {
    render(
      <SummaryCards
        periodLabel="Dec 2026"
        summary={{
          incomeCents: 5000000,
          expenseCents: 2875000,
          netCents: 2125000,
          savingsRate: 42.5,
          count: 6,
        }}
      />,
    );

    expect(screen.getByText(/50,000\.00/)).toBeInTheDocument();
    expect(screen.getByText(/28,750\.00/)).toBeInTheDocument();
    expect(screen.getByText(/21,250\.00/)).toBeInTheDocument();
    expect(screen.getByText("42.5%")).toBeInTheDocument();
  });

  it("renders em dash instead of NaN or Infinity when savingsRate is null", () => {
    render(
      <SummaryCards
        periodLabel="Jan 2027"
        summary={{
          incomeCents: 0,
          expenseCents: 50000,
          netCents: -50000,
          savingsRate: null,
          count: 1,
        }}
      />,
    );

    expect(screen.getByTestId("savings-rate-value")).toHaveTextContent("—");
    expect(screen.queryByText(/NaN|Infinity/i)).not.toBeInTheDocument();
  });
});
