import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import TransactionForm from "../components/TransactionForm";
import TransactionList from "../components/TransactionList";

describe("TransactionForm", () => {
  it("shows focusable error summary and preserves entered values on invalid submit", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(
      <TransactionForm
        editingTransaction={null}
        defaultDate="2026-12-06"
        onSubmit={onSubmit}
        onCancelEdit={vi.fn()}
      />,
    );

    const amountInput = screen.getByLabelText(/amount/i);
    const descInput = screen.getByLabelText(/description/i);

    await user.type(amountInput, "12.345");
    await user.type(descInput, "Lunch order");
    await user.click(screen.getByRole("button", { name: /add expense/i }));

    expect(onSubmit).not.toHaveBeenCalled();
    const alert = screen.getByRole("alert");
    expect(alert).toHaveFocus();
    expect(amountInput).toHaveAttribute("aria-invalid", "true");
    // Preserves entered input on validation error
    expect(amountInput).toHaveValue("12.345");
    expect(descInput).toHaveValue("Lunch order");
  });

  it("resets category to valid income category when switching type from Expense to Income", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);

    render(
      <TransactionForm
        editingTransaction={null}
        defaultDate="2026-12-06"
        onSubmit={onSubmit}
        onCancelEdit={vi.fn()}
      />,
    );

    const categorySelect = screen.getByRole("combobox", { name: /^category$/i });
    expect(categorySelect).toHaveAttribute("data-value", "food");

    await user.click(screen.getByRole("button", { name: /^income$/i }));
    expect(categorySelect).toHaveAttribute("data-value", "salary");

    await user.type(screen.getByLabelText(/amount/i), "1500.50");
    await user.type(screen.getByLabelText(/description/i), "Freelance deposit");
    await user.click(screen.getByRole("button", { name: /add income/i }));

    expect(onSubmit).toHaveBeenCalledWith({
      type: "income",
      amountCents: 150050,
      categoryId: "salary",
      date: "2026-12-06",
      description: "Freelance deposit",
      note: "",
    });
  });

  it("preserves inputs when onSubmit rejects and populates fields in edit mode", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockRejectedValue(new Error("Network offline"));
    const onCancelEdit = vi.fn();

    render(
      <TransactionForm
        editingTransaction={{
          id: "tx-9",
          type: "expense",
          amountCents: 24500,
          categoryId: "transport",
          date: "2026-12-02",
          description: "Train pass",
          note: "Monthly card",
        }}
        defaultDate="2026-12-06"
        onSubmit={onSubmit}
        onCancelEdit={onCancelEdit}
      />,
    );

    expect(screen.getByLabelText(/amount/i)).toHaveValue("245.00");
    expect(
      screen.getByRole("combobox", { name: /^category$/i }),
    ).toHaveAttribute("data-value", "transport");
    expect(screen.getByLabelText(/description/i)).toHaveValue("Train pass");

    await user.click(screen.getByRole("button", { name: /save changes/i }));
    expect(await screen.findByText(/network offline/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/description/i)).toHaveValue("Train pass");

    await user.click(screen.getByRole("button", { name: /cancel/i }));
    expect(onCancelEdit).toHaveBeenCalledTimes(1);
  });

  it("preserves unsaved inputs when defaultDate changes due to month navigation", async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <TransactionForm
        editingTransaction={null}
        defaultDate="2026-12-06"
        onSubmit={vi.fn()}
        onCancelEdit={vi.fn()}
      />,
    );

    await user.type(screen.getByLabelText(/amount/i), "750.00");
    await user.type(screen.getByLabelText(/description/i), "Unsaved entry");

    rerender(
      <TransactionForm
        editingTransaction={null}
        defaultDate="2026-11-01"
        onSubmit={vi.fn()}
        onCancelEdit={vi.fn()}
      />,
    );

    expect(screen.getByLabelText(/amount/i)).toHaveValue("750.00");
    expect(screen.getByLabelText(/description/i)).toHaveValue("Unsaved entry");
  });
});

describe("TransactionList", () => {
  const sampleItems = [
    {
      id: "tx-1",
      type: "expense",
      amountCents: 45000,
      categoryId: "food",
      date: "2026-12-05",
      description: "Groceries",
      note: "Fresh market",
    },
    {
      id: "tx-2",
      type: "income",
      amountCents: 1200000,
      categoryId: "salary",
      date: "2026-12-01",
      description: "Payroll",
      note: "",
    },
  ];

  it("renders transactions, triggers filters, edit, and two-step delete confirmation", async () => {
    const user = userEvent.setup();
    const onFiltersChange = vi.fn();
    const onEdit = vi.fn();
    const onDelete = vi.fn().mockResolvedValue(undefined);

    render(
      <TransactionList
        transactions={sampleItems}
        filters={{ type: "all", categoryId: "all", query: "" }}
        onFiltersChange={onFiltersChange}
        onEdit={onEdit}
        onDelete={onDelete}
      />,
    );

    expect(screen.getByText("Groceries")).toBeInTheDocument();
    expect(screen.getByText("Payroll")).toBeInTheDocument();

    await user.type(screen.getByLabelText(/search transactions/i), "g");
    expect(onFiltersChange).toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: /edit groceries/i }));
    expect(onEdit).toHaveBeenCalledWith(sampleItems[0]);

    await user.click(screen.getByRole("button", { name: /delete groceries/i }));
    expect(onDelete).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: /confirm delete groceries/i }));
    expect(onDelete).toHaveBeenCalledWith("tx-1");
  });

  it("shows an empty state when no transactions match", () => {
    render(
      <TransactionList
        transactions={[]}
        filters={{ type: "all", categoryId: "all", query: "" }}
        onFiltersChange={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    expect(screen.getByText(/no transactions found/i)).toBeInTheDocument();
  });

  it("surfaces a visible alert when deleting a transaction fails", async () => {
    const user = userEvent.setup();
    const onDelete = vi.fn().mockRejectedValue(new Error("Delete failed offline"));

    render(
      <TransactionList
        transactions={sampleItems}
        filters={{ type: "all", categoryId: "all", query: "" }}
        onFiltersChange={vi.fn()}
        onEdit={vi.fn()}
        onDelete={onDelete}
      />,
    );

    await user.click(screen.getByRole("button", { name: /delete groceries/i }));
    await user.click(screen.getByRole("button", { name: /confirm delete groceries/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /delete failed offline/i,
    );
  });
});
