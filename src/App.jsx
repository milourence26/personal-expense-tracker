import { useMemo, useState } from "react";
import HeaderBar from "./components/HeaderBar.jsx";
import SummaryCards from "./components/SummaryCards.jsx";
import ChartsPanel from "./components/ChartsPanel.jsx";
import TransactionForm from "./components/TransactionForm.jsx";
import TransactionList from "./components/TransactionList.jsx";
import { useTheme } from "./hooks/useTheme.js";
import { useTransactions } from "./hooks/useTransactions.js";
import {
  computeCategoryBreakdown,
  computeMonthlySeries,
  computeSummary,
  filterTransactions,
  formatMonthLabel,
  getCurrentMonthKey,
  getTodayDateString,
} from "./domain/analytics.js";

export default function App({ repo, initialMonthKey } = {}) {
  const { theme, toggleTheme } = useTheme();
  const {
    transactions,
    loading,
    error,
    mode,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    resetDemoData,
  } = useTransactions(repo);

  const [monthKey, setMonthKey] = useState(
    () => initialMonthKey ?? getCurrentMonthKey(),
  );
  const [filters, setFilters] = useState({
    type: "all",
    categoryId: "all",
    query: "",
  });
  const [editingTransaction, setEditingTransaction] = useState(null);

  const periodLabel =
    monthKey === null ? "All Time" : formatMonthLabel(monthKey);

  const periodTransactions = useMemo(
    () => filterTransactions(transactions, { monthKey }),
    [transactions, monthKey],
  );

  const visibleTransactions = useMemo(
    () => filterTransactions(transactions, { monthKey, ...filters }),
    [transactions, monthKey, filters],
  );

  const summary = useMemo(
    () => computeSummary(periodTransactions),
    [periodTransactions],
  );

  const chartAnchorMonth = monthKey ?? getCurrentMonthKey();

  const monthlySeries = useMemo(
    () => computeMonthlySeries(transactions, chartAnchorMonth, 6),
    [transactions, chartAnchorMonth],
  );

  const categoryBreakdown = useMemo(
    () => computeCategoryBreakdown(periodTransactions, "expense"),
    [periodTransactions],
  );

  const defaultDate = useMemo(() => {
    const today = getTodayDateString();
    if (monthKey && !today.startsWith(monthKey)) {
      return `${monthKey}-01`;
    }
    return today;
  }, [monthKey]);

  const handleFormSubmit = async (normalized) => {
    if (editingTransaction) {
      await updateTransaction(editingTransaction.id, normalized);
      setEditingTransaction(null);
    } else {
      await addTransaction(normalized);
    }
  };

  const handleDelete = async (id) => {
    await deleteTransaction(id);
    if (editingTransaction?.id === id) {
      setEditingTransaction(null);
    }
  };

  const handleResetDemo = resetDemoData
    ? async () => {
        setEditingTransaction(null);
        await resetDemoData();
      }
    : undefined;

  return (
    <div className="app-shell">
      <HeaderBar
        monthKey={monthKey}
        onSelectMonth={setMonthKey}
        mode={mode}
        onResetDemo={handleResetDemo}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      {error && (
        <div className="app-error-banner" role="alert">
          {error}
        </div>
      )}

      <main className="app-main">
        <SummaryCards summary={summary} periodLabel={periodLabel} />

        <ChartsPanel
          monthlySeries={monthlySeries}
          categoryBreakdown={categoryBreakdown}
          theme={theme}
          periodLabel={periodLabel}
        />

        <div className="workspace-grid">
          <TransactionForm
            editingTransaction={editingTransaction}
            defaultDate={defaultDate}
            onSubmit={handleFormSubmit}
            onCancelEdit={() => setEditingTransaction(null)}
          />

          {loading ? (
            <section className="panel-card" aria-busy="true">
              <p className="panel-subtitle">Loading transactions...</p>
            </section>
          ) : (
            <TransactionList
              transactions={visibleTransactions}
              filters={filters}
              onFiltersChange={setFilters}
              onEdit={setEditingTransaction}
              onDelete={handleDelete}
            />
          )}
        </div>
      </main>
    </div>
  );
}
