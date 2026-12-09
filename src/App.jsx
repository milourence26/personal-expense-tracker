import { useMemo, useState } from "react";
import {
  ArrowLeftRight,
  Cloud,
  LayoutDashboard,
  PiggyBank,
  Sparkles,
  X,
} from "lucide-react";
import HeaderBar from "./components/HeaderBar.jsx";
import SummaryCards from "./components/SummaryCards.jsx";
import ChartsPanel from "./components/ChartsPanel.jsx";
import TransactionForm from "./components/TransactionForm.jsx";
import TransactionList from "./components/TransactionList.jsx";
import BudgetsPanel from "./components/BudgetsPanel.jsx";
import RecurringPanel from "./components/RecurringPanel.jsx";
import DataTransferPanel from "./components/DataTransferPanel.jsx";
import AuthModal from "./components/AuthModal.jsx";
import { useTheme } from "./hooks/useTheme.js";
import { useCurrency } from "./hooks/useCurrency.js";
import { useTransactions } from "./hooks/useTransactions.js";
import { useBudgets } from "./hooks/useBudgets.js";
import { useRecurringRules } from "./hooks/useRecurringRules.js";
import { useAuth } from "./hooks/useAuth.js";
import {
  computeCategoryBreakdown,
  computeDailySpendingSeries,
  computeMonthOverMonthDeltas,
  computeMonthlySeries,
  computeSummary,
  filterTransactions,
  formatMonthLabel,
  getCurrentMonthKey,
  getTodayDateString,
} from "./domain/analytics.js";
import { computeBudgetProgress } from "./domain/budgets.js";
import { findDueRecurringTransactions } from "./domain/recurring.js";
import { exportTransactionsToCsv } from "./domain/csv.js";
import { createSeedTransactions } from "./services/seedData.js";

function downloadCsv(filename, content) {
  const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export default function App({ repo, initialMonthKey } = {}) {
  const { theme, toggleTheme } = useTheme();
  const { currency, setCurrency } = useCurrency();
  const auth = useAuth();
  const syncUserId = auth.isFirebase ? (auth.user?.uid ?? null) : null;
  const {
    transactions,
    loading,
    error,
    mode,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    clearAllTransactions,
    loadSampleTransactions,
  } = useTransactions(repo);
  const {
    budgets,
    setCategoryBudget,
    replaceBudgets,
    clearBudgets,
    loadSampleBudgets,
  } = useBudgets(syncUserId);
  const {
    rules,
    addRule,
    toggleRule,
    deleteRule,
    replaceRules,
    clearRules,
    loadSampleRules,
  } = useRecurringRules(syncUserId);

  const [activeTab, setActiveTab] = useState("overview");
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [syncNudgeDismissed, setSyncNudgeDismissed] = useState(false);
  const isSignedInAccount = Boolean(auth.user && !auth.user.isAnonymous);
  const showCloudSignInNudge =
    auth.isFirebase && !isSignedInAccount && !syncNudgeDismissed;
  const [monthKey, setMonthKey] = useState(
    () => initialMonthKey ?? getCurrentMonthKey(),
  );
  const [filters, setFilters] = useState({
    type: "all",
    categoryId: "all",
    query: "",
    sortBy: "newest",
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

  const deltas = useMemo(
    () => computeMonthOverMonthDeltas(transactions, monthKey),
    [transactions, monthKey],
  );

  const chartAnchorMonth = monthKey ?? getCurrentMonthKey();

  const monthlySeries = useMemo(
    () => computeMonthlySeries(transactions, chartAnchorMonth, 6),
    [transactions, chartAnchorMonth],
  );

  const dailySeries = useMemo(
    () => (monthKey ? computeDailySpendingSeries(transactions, monthKey) : []),
    [transactions, monthKey],
  );

  const categoryBreakdown = useMemo(
    () => computeCategoryBreakdown(periodTransactions, "expense"),
    [periodTransactions],
  );

  const budgetProgress = useMemo(
    () => computeBudgetProgress(periodTransactions, budgets),
    [periodTransactions, budgets],
  );

  const dueRecurring = useMemo(
    () =>
      findDueRecurringTransactions(
        rules,
        transactions,
        monthKey ?? getCurrentMonthKey(),
      ),
    [rules, transactions, monthKey],
  );

  const alertCount = useMemo(
    () =>
      budgetProgress.filter((b) => b.status === "warning" || b.status === "over")
        .length + dueRecurring.length,
    [budgetProgress, dueRecurring],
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

  const handleClearAll = async () => {
    setEditingTransaction(null);
    clearBudgets();
    clearRules();
    await clearAllTransactions();
  };

  const handleLoadSampleData = async () => {
    setEditingTransaction(null);
    const targetMonth = monthKey ?? getCurrentMonthKey();
    loadSampleBudgets();
    loadSampleRules();
    if (loadSampleTransactions) {
      await loadSampleTransactions(targetMonth);
      return;
    }
    const sampleRows = createSeedTransactions(targetMonth);
    for (const row of sampleRows) {
      const { id: _ignoredId, createdAt: _c, updatedAt: _u, ...payload } = row;
      await addTransaction(payload);
    }
  };

  const handleRestoreBackup = async (backup) => {
    setEditingTransaction(null);
    await clearAllTransactions();
    for (const tx of backup.transactions) {
      if (
        tx &&
        (tx.type === "income" || tx.type === "expense") &&
        Number.isInteger(tx.amountCents) &&
        tx.amountCents > 0 &&
        typeof tx.categoryId === "string" &&
        typeof tx.date === "string" &&
        typeof tx.description === "string"
      ) {
        await addTransaction({
          type: tx.type,
          amountCents: tx.amountCents,
          categoryId: tx.categoryId,
          date: tx.date,
          description: tx.description,
          note: tx.note ?? "",
          wallet: tx.wallet ?? "Cash",
          ...(tx.recurringKey ? { recurringKey: tx.recurringKey } : {}),
        });
      }
    }
    replaceBudgets(backup.budgets);
    replaceRules(backup.recurringRules);
  };

  const handlePostRecurring = async (items) => {
    for (const item of items) {
      await addTransaction(item);
    }
  };

  const handleImportRows = async (rows) => {
    for (const row of rows) {
      await addTransaction(row);
    }
  };

  const handleExportVisible = () => {
    downloadCsv(
      `expenses-${periodLabel.toLowerCase().replace(/\s+/g, "-")}.csv`,
      exportTransactionsToCsv(visibleTransactions),
    );
  };

  return (
    <div className="app-shell">
      <HeaderBar
        monthKey={monthKey}
        onSelectMonth={setMonthKey}
        mode={mode}
        theme={theme}
        onToggleTheme={toggleTheme}
        currency={currency}
        onCurrencyChange={setCurrency}
        accountLabel={auth.displayLabel}
        accountPhotoUrl={auth.user?.photoURL ?? ""}
        isSignedIn={isSignedInAccount}
        onOpenAuth={() => setAuthModalOpen(true)}
      />

      {showCloudSignInNudge && (
        <div className="sync-nudge-banner" role="region" aria-label="Cloud sign-in prompt">
          <div className="sync-nudge-copy">
            <span className="sync-nudge-icon" aria-hidden="true">
              <Cloud size={16} />
            </span>
            <span>
              <strong>Sync across your devices:</strong> Sign in with Google or
              Email to access your real expenses on both laptop and phone.
            </span>
          </div>
          <div className="sync-nudge-actions">
            <button
              type="button"
              className="btn-primary btn-compact"
              onClick={() => setAuthModalOpen(true)}
            >
              Sign In
            </button>
            <button
              type="button"
              className="icon-btn"
              aria-label="Dismiss sign-in prompt"
              onClick={() => setSyncNudgeDismissed(true)}
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      <nav className="app-tabs" aria-label="Workspace sections">
        <button
          type="button"
          className={`app-tab-btn ${activeTab === "overview" ? "active" : ""}`}
          aria-current={activeTab === "overview" ? "page" : undefined}
          onClick={() => setActiveTab("overview")}
        >
          <LayoutDashboard size={16} aria-hidden="true" />
          <span>Overview</span>
        </button>

        <button
          type="button"
          className={`app-tab-btn ${activeTab === "automation" ? "active" : ""}`}
          aria-current={activeTab === "automation" ? "page" : undefined}
          onClick={() => setActiveTab("automation")}
        >
          <PiggyBank size={16} aria-hidden="true" />
          <span>Budgets &amp; Automation</span>
          {alertCount > 0 && (
            <span className="tab-badge" aria-label={`${alertCount} items need attention`}>
              {alertCount}
            </span>
          )}
        </button>

        <button
          type="button"
          className={`app-tab-btn ${activeTab === "data" ? "active" : ""}`}
          aria-current={activeTab === "data" ? "page" : undefined}
          onClick={() => setActiveTab("data")}
        >
          <ArrowLeftRight size={16} aria-hidden="true" />
          <span>Import &amp; Export</span>
        </button>
      </nav>

      {error && (
        <div className="app-error-banner" role="alert">
          {error}
        </div>
      )}

      <main className="app-main">
        {activeTab === "overview" && (
          <>
            {dueRecurring.length > 0 && (
              <div className="automation-banner" role="status">
                <div className="automation-banner-copy">
                  <Sparkles size={16} aria-hidden="true" />
                  <span>
                    <strong>
                      {dueRecurring.length} recurring{" "}
                      {dueRecurring.length === 1 ? "entry" : "entries"} due
                    </strong>{" "}
                    for {formatMonthLabel(monthKey ?? getCurrentMonthKey())}.
                  </span>
                </div>
                <button
                  type="button"
                  className="btn-primary btn-compact"
                  onClick={() => handlePostRecurring(dueRecurring)}
                >
                  Post Due Now
                </button>
              </div>
            )}

            <SummaryCards
              summary={summary}
              periodLabel={periodLabel}
              deltas={deltas}
              currency={currency}
            />

            <ChartsPanel
              monthlySeries={monthlySeries}
              categoryBreakdown={categoryBreakdown}
              dailySeries={dailySeries}
              theme={theme}
              periodLabel={periodLabel}
              currency={currency}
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
                  onExportCsv={handleExportVisible}
                  currency={currency}
                />
              )}
            </div>
          </>
        )}

        {activeTab === "automation" && (
          <div className="two-col-grid">
            <BudgetsPanel
              budgetProgress={budgetProgress}
              periodLabel={periodLabel}
              currency={currency}
              onSetBudget={setCategoryBudget}
            />
            <RecurringPanel
              rules={rules}
              dueTransactions={dueRecurring}
              targetMonthLabel={formatMonthLabel(monthKey ?? getCurrentMonthKey())}
              currency={currency}
              onAddRule={addRule}
              onToggleRule={toggleRule}
              onDeleteRule={deleteRule}
              onPostDue={handlePostRecurring}
            />
          </div>
        )}

        {activeTab === "data" && (
          <DataTransferPanel
            visibleTransactions={visibleTransactions}
            allTransactions={transactions}
            budgets={budgets}
            rules={rules}
            periodLabel={periodLabel}
            onImportRows={handleImportRows}
            onRestoreBackup={handleRestoreBackup}
            onClearAll={handleClearAll}
            onLoadSampleData={handleLoadSampleData}
          />
        )}
      </main>

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        auth={auth}
      />
    </div>
  );
}
