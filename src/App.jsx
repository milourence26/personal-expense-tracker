import { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeftRight,
  ArrowUp,
  CheckCircle2,
  Cloud,
  Eye,
  LayoutDashboard,
  PiggyBank,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";
import SidebarNav from "./components/SidebarNav.jsx";
import HeaderBar from "./components/HeaderBar.jsx";
import SummaryCards from "./components/SummaryCards.jsx";
import {
  CashFlowHeroCard,
  CategoryBreakdownCard,
} from "./components/ChartsPanel.jsx";
import TransactionList from "./components/TransactionList.jsx";
import TransactionModal from "./components/TransactionModal.jsx";
import QuickStartCard from "./components/QuickStartCard.jsx";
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
import { DEFAULT_DEMO_BUDGETS, computeBudgetProgress } from "./domain/budgets.js";
import {
  createSeedRecurringRules,
  findAutoPostableRecurringTransactions,
  findDueRecurringTransactions,
} from "./domain/recurring.js";
import { exportTransactionsToCsv } from "./domain/csv.js";
import { createSeedTransactions } from "./services/seedData.js";

const BudgetsPanel = lazy(() => import("./components/BudgetsPanel.jsx"));
const RecurringPanel = lazy(() => import("./components/RecurringPanel.jsx"));
const DataTransferPanel = lazy(() => import("./components/DataTransferPanel.jsx"));
const AuthModal = lazy(() => import("./components/AuthModal.jsx"));
const HelpGuideModal = lazy(() => import("./components/HelpGuideModal.jsx"));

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

function LazySectionFallback({ label = "Loading panel..." }) {
  return (
    <section className="panel-card" aria-busy="true">
      <p className="panel-subtitle">{label}</p>
    </section>
  );
}

export default function App({ repo, initialMonthKey } = {}) {
  const { theme, toggleTheme } = useTheme();
  const { currency, setCurrency, fxDate, fxSource, activeRate } = useCurrency();
  const auth = useAuth();
  const syncUserId = auth.isFirebase ? (auth.user?.uid ?? null) : null;
  const {
    transactions: realTransactions,
    loading,
    error,
    mode,
    addTransaction: addRealTransaction,
    updateTransaction: updateRealTransaction,
    deleteTransaction: deleteRealTransaction,
    clearAllTransactions: clearAllRealTransactions,
  } = useTransactions(repo);
  const {
    budgets: realBudgets,
    setCategoryBudget: setRealCategoryBudget,
    replaceBudgets: replaceRealBudgets,
    clearBudgets: clearRealBudgets,
  } = useBudgets(syncUserId);
  const {
    rules: realRules,
    autoPostEnabled,
    toggleAutoPost,
    addRule: addRealRule,
    toggleRule: toggleRealRule,
    deleteRule: deleteRealRule,
    replaceRules: replaceRealRules,
    clearRules: clearRealRules,
  } = useRecurringRules(syncUserId);

  // Non-destructive Sample Preview Mode state (never overwrites real user data).
  const [samplePreviewActive, setSamplePreviewActive] = useState(false);
  const [previewTransactions, setPreviewTransactions] = useState([]);
  const [previewBudgets, setPreviewBudgets] = useState({});
  const [previewRules, setPreviewRules] = useState([]);

  const [activeTab, setActiveTab] = useState("overview");
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [helpModalOpen, setHelpModalOpen] = useState(false);
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [txModalType, setTxModalType] = useState("expense");
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [autoPostNotice, setAutoPostNotice] = useState("");
  const autoPostedKeysRef = useRef(new Set());
  const [quickStartDismissed, setQuickStartDismissed] = useState(() => {
    try {
      return (
        window.localStorage.getItem(
          "personal-expense-tracker:quickstart-dismissed:v1",
        ) === "1"
      );
    } catch {
      return false;
    }
  });
  const [syncNudgeDismissed, setSyncNudgeDismissed] = useState(false);
  const isSignedInAccount = Boolean(auth.user && !auth.user.isAnonymous);
  const showCloudSignInNudge =
    auth.isFirebase && !isSignedInAccount && !syncNudgeDismissed;

  const transactions = samplePreviewActive ? previewTransactions : realTransactions;
  const budgets = samplePreviewActive ? previewBudgets : realBudgets;
  const rules = samplePreviewActive ? previewRules : realRules;

  const showQuickStart =
    !samplePreviewActive &&
    !loading &&
    realTransactions.length === 0 &&
    !quickStartDismissed;

  const handleDismissQuickStart = () => {
    setQuickStartDismissed(true);
    try {
      window.localStorage.setItem(
        "personal-expense-tracker:quickstart-dismissed:v1",
        "1",
      );
    } catch {
      // Ignore storage write errors.
    }
  };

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

  useEffect(() => {
    const handleScroll = () => {
      setShowBackToTop(window.scrollY > 220);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleScrollToTop = () => {
    const prefersReducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo?.({
      top: 0,
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  };

  // Automatic due-date recurring posting engine (real data only).
  useEffect(() => {
    if (samplePreviewActive || !autoPostEnabled || loading || realRules.length === 0) {
      return undefined;
    }

    const today = getTodayDateString();
    const dueNow = findAutoPostableRecurringTransactions(
      realRules,
      realTransactions,
      today,
    ).filter((item) => !autoPostedKeysRef.current.has(item.recurringKey));

    if (dueNow.length === 0) return undefined;

    for (const item of dueNow) {
      autoPostedKeysRef.current.add(item.recurringKey);
    }

    let cancelled = false;
    (async () => {
      let postedCount = 0;
      for (const item of dueNow) {
        try {
          await addRealTransaction(item);
          postedCount += 1;
        } catch {
          autoPostedKeysRef.current.delete(item.recurringKey);
        }
      }
      if (!cancelled && postedCount > 0) {
        setAutoPostNotice(
          `Auto-posted ${postedCount} due recurring ${
            postedCount === 1 ? "entry" : "entries"
          } for ${formatMonthLabel(today.slice(0, 7))}.`,
        );
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    samplePreviewActive,
    autoPostEnabled,
    loading,
    realRules,
    realTransactions,
    addRealTransaction,
  ]);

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

  const addActiveTransaction = async (payload) => {
    if (samplePreviewActive) {
      const now = Date.now();
      const record = {
        ...payload,
        id: `preview_${now}_${Math.random().toString(36).slice(2, 7)}`,
        createdAt: now,
        updatedAt: now,
      };
      setPreviewTransactions((prev) => [record, ...prev]);
      return record;
    }
    return addRealTransaction(payload);
  };

  const updateActiveTransaction = async (id, payload) => {
    if (samplePreviewActive) {
      const now = Date.now();
      setPreviewTransactions((prev) =>
        prev.map((tx) => (tx.id === id ? { ...tx, ...payload, updatedAt: now } : tx)),
      );
      return { ...payload, id, updatedAt: now };
    }
    return updateRealTransaction(id, payload);
  };

  const deleteActiveTransaction = async (id) => {
    if (samplePreviewActive) {
      setPreviewTransactions((prev) => prev.filter((tx) => tx.id !== id));
      return;
    }
    await deleteRealTransaction(id);
  };

  const setActiveCategoryBudget = (categoryId, limitCents) => {
    if (samplePreviewActive) {
      setPreviewBudgets((prev) => {
        const next = { ...prev };
        if (!limitCents || limitCents <= 0) {
          delete next[categoryId];
        } else {
          next[categoryId] = limitCents;
        }
        return next;
      });
      return;
    }
    setRealCategoryBudget(categoryId, limitCents);
  };

  const addActiveRule = (ruleInput) => {
    if (samplePreviewActive) {
      setPreviewRules((prev) => [
        {
          ...ruleInput,
          id: `preview_rec_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          active: true,
        },
        ...prev,
      ]);
      return;
    }
    addRealRule(ruleInput);
  };

  const toggleActiveRule = (id) => {
    if (samplePreviewActive) {
      setPreviewRules((prev) =>
        prev.map((r) => (r.id === id ? { ...r, active: !r.active } : r)),
      );
      return;
    }
    toggleRealRule(id);
  };

  const deleteActiveRule = (id) => {
    if (samplePreviewActive) {
      setPreviewRules((prev) => prev.filter((r) => r.id !== id));
      return;
    }
    deleteRealRule(id);
  };

  const handleFormSubmit = async (normalized) => {
    if (editingTransaction) {
      await updateActiveTransaction(editingTransaction.id, normalized);
      setEditingTransaction(null);
    } else {
      await addActiveTransaction(normalized);
    }
  };

  const handleDelete = async (id) => {
    await deleteActiveTransaction(id);
    if (editingTransaction?.id === id) {
      setEditingTransaction(null);
    }
  };

  const handleEnterSamplePreview = async () => {
    setEditingTransaction(null);
    const targetMonth = monthKey ?? getCurrentMonthKey();
    setPreviewTransactions(createSeedTransactions(targetMonth));
    setPreviewBudgets({ ...DEFAULT_DEMO_BUDGETS });
    setPreviewRules(createSeedRecurringRules());
    setSamplePreviewActive(true);
  };

  const handleExitSamplePreview = () => {
    setEditingTransaction(null);
    setSamplePreviewActive(false);
    setPreviewTransactions([]);
    setPreviewBudgets({});
    setPreviewRules([]);
  };

  const handleClearAll = async () => {
    setEditingTransaction(null);
    if (samplePreviewActive) {
      handleExitSamplePreview();
      return;
    }
    autoPostedKeysRef.current.clear();
    setAutoPostNotice("");
    clearRealBudgets();
    clearRealRules();
    await clearAllRealTransactions();
  };

  const handleRestoreBackup = async (backup) => {
    setEditingTransaction(null);
    if (samplePreviewActive) {
      handleExitSamplePreview();
    }
    autoPostedKeysRef.current.clear();
    await clearAllRealTransactions();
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
        await addRealTransaction({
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
    replaceRealBudgets(backup.budgets);
    replaceRealRules(backup.recurringRules);
  };

  const handlePostRecurring = async (items) => {
    for (const item of items) {
      if (!samplePreviewActive && item.recurringKey) {
        autoPostedKeysRef.current.add(item.recurringKey);
      }
      await addActiveTransaction(item);
    }
  };

  const handleImportRows = async (rows) => {
    if (samplePreviewActive) {
      handleExitSamplePreview();
    }
    for (const row of rows) {
      await addRealTransaction(row);
    }
  };

  const handleExportVisible = () => {
    downloadCsv(
      `expenses-${periodLabel.toLowerCase().replace(/\s+/g, "-")}.csv`,
      exportTransactionsToCsv(visibleTransactions),
    );
  };

  const handleQuickAction = (type) => {
    setEditingTransaction(null);
    setTxModalType(type === "income" ? "income" : "expense");
    setTxModalOpen(true);
  };

  const handleEditTransaction = (tx) => {
    setEditingTransaction(tx);
    setTxModalType(tx.type === "income" ? "income" : "expense");
    setTxModalOpen(true);
  };

  const handleCloseTxModal = () => {
    setTxModalOpen(false);
    setEditingTransaction(null);
  };

  return (
    <div className="dashboard-frame">
      <SidebarNav
        mode={mode}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        alertCount={alertCount}
        samplePreviewActive={samplePreviewActive}
        onEnterSamplePreview={handleEnterSamplePreview}
        onExitSamplePreview={handleExitSamplePreview}
        onOpenHelp={() => setHelpModalOpen(true)}
        accountLabel={auth.displayLabel}
        isSignedIn={isSignedInAccount}
        onOpenAuth={() => setAuthModalOpen(true)}
        onLogout={auth.isFirebase ? auth.logout : undefined}
      />

      <div className="app-shell">
        <HeaderBar
          hasSidebar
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
          activeTab={activeTab}
          onExportReport={handleExportVisible}
          onOpenHelp={() => setHelpModalOpen(true)}
          samplePreviewActive={samplePreviewActive}
          onEnterSamplePreview={handleEnterSamplePreview}
          onExitSamplePreview={handleExitSamplePreview}
        />

        {samplePreviewActive && (
          <div
            className="sample-preview-banner"
            role="region"
            aria-label="Sample preview mode"
          >
            <div className="sample-preview-copy">
              <span className="sample-preview-icon" aria-hidden="true">
                <Eye size={16} />
              </span>
              <span>
                <strong>Sample Preview Mode</strong> — your real data is untouched.
              </span>
            </div>
            <button
              type="button"
              className="btn-primary btn-compact"
              onClick={handleExitSamplePreview}
            >
              <RotateCcw size={14} aria-hidden="true" />
              <span>Back to Real Data</span>
            </button>
          </div>
        )}

        {showCloudSignInNudge && !samplePreviewActive && (
          <div
            className="sync-nudge-banner"
            role="region"
            aria-label="Cloud sign-in prompt"
          >
            <div className="sync-nudge-copy">
              <span className="sync-nudge-icon" aria-hidden="true">
                <Cloud size={16} />
              </span>
              <span>
                <strong>Cloud Sync:</strong> Sign in to sync across devices.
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

        {auth.migrationNotice && (
          <div className="automation-banner" role="status">
            <div className="automation-banner-copy">
              <CheckCircle2 size={16} aria-hidden="true" />
              <span>{auth.migrationNotice}</span>
            </div>
            <button
              type="button"
              className="icon-btn"
              aria-label="Dismiss migration notice"
              onClick={auth.clearMigrationNotice}
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        )}

        {autoPostNotice && (
          <div className="automation-banner" role="status">
            <div className="automation-banner-copy">
              <Sparkles size={16} aria-hidden="true" />
              <span>{autoPostNotice}</span>
            </div>
            <button
              type="button"
              className="icon-btn"
              aria-label="Dismiss auto-post notice"
              onClick={() => setAutoPostNotice("")}
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        )}

        {error && (
          <div className="app-error-banner" role="alert">
            {error}
          </div>
        )}

        <main className="app-main">
          {activeTab === "overview" && (
            <>
              {showQuickStart && (
                <QuickStartCard
                  isSignedIn={isSignedInAccount}
                  onLogFirstEntry={() => handleQuickAction("expense")}
                  onOpenBudgets={() => setActiveTab("automation")}
                  onOpenSync={() => setAuthModalOpen(true)}
                  onOpenHelp={() => setHelpModalOpen(true)}
                  onLoadSample={handleEnterSamplePreview}
                  onDismiss={handleDismissQuickStart}
                />
              )}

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

              <div className="dashboard-asymmetric-grid">
                <div className="dashboard-primary-col">
                  <CashFlowHeroCard
                    monthlySeries={monthlySeries}
                    dailySeries={dailySeries}
                    theme={theme}
                    periodLabel={periodLabel}
                    currency={currency}
                    summary={summary}
                    deltas={deltas}
                  />

                  <CategoryBreakdownCard
                    categoryBreakdown={categoryBreakdown}
                    theme={theme}
                    periodLabel={periodLabel}
                    currency={currency}
                  />
                </div>

                <div className="dashboard-rail-col">
                  <SummaryCards
                    summary={summary}
                    periodLabel={periodLabel}
                    deltas={deltas}
                    currency={currency}
                    fxRateInfo={{ activeRate, fxDate, fxSource }}
                    onQuickAction={handleQuickAction}
                  />

                  {loading && !samplePreviewActive ? (
                    <section className="panel-card" aria-busy="true">
                      <p className="panel-subtitle">Loading transactions...</p>
                    </section>
                  ) : (
                    <TransactionList
                      transactions={visibleTransactions}
                      filters={filters}
                      onFiltersChange={setFilters}
                      onEdit={handleEditTransaction}
                      onDelete={handleDelete}
                      onExportCsv={handleExportVisible}
                      currency={currency}
                    />
                  )}
                </div>
              </div>
            </>
          )}

          {activeTab === "automation" && (
            <Suspense
              fallback={<LazySectionFallback label="Loading budgets & automation..." />}
            >
              <div className="two-col-grid">
                <BudgetsPanel
                  budgetProgress={budgetProgress}
                  periodLabel={periodLabel}
                  currency={currency}
                  onSetBudget={setActiveCategoryBudget}
                />
                <RecurringPanel
                  rules={rules}
                  dueTransactions={dueRecurring}
                  targetMonthLabel={formatMonthLabel(monthKey ?? getCurrentMonthKey())}
                  currency={currency}
                  autoPostEnabled={autoPostEnabled}
                  onToggleAutoPost={toggleAutoPost}
                  onAddRule={addActiveRule}
                  onToggleRule={toggleActiveRule}
                  onDeleteRule={deleteActiveRule}
                  onPostDue={handlePostRecurring}
                />
              </div>
            </Suspense>
          )}

          {activeTab === "data" && (
            <Suspense
              fallback={<LazySectionFallback label="Loading import & export tools..." />}
            >
              <DataTransferPanel
                visibleTransactions={visibleTransactions}
                allTransactions={transactions}
                budgets={budgets}
                rules={rules}
                periodLabel={periodLabel}
                samplePreviewActive={samplePreviewActive}
                onImportRows={handleImportRows}
                onRestoreBackup={handleRestoreBackup}
                onClearAll={handleClearAll}
                onLoadSampleData={handleEnterSamplePreview}
                onExitSamplePreview={handleExitSamplePreview}
              />
            </Suspense>
          )}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar (shown on screens <= 960px when sidebar hides) */}
      <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
        <button
          type="button"
          className={`mobile-tab-btn ${activeTab === "overview" ? "active" : ""}`}
          aria-label="Mobile overview"
          aria-current={activeTab === "overview" ? "page" : undefined}
          onClick={() => setActiveTab("overview")}
        >
          <LayoutDashboard size={17} aria-hidden="true" />
          <span>Overview</span>
        </button>

        <button
          type="button"
          className={`mobile-tab-btn ${activeTab === "automation" ? "active" : ""}`}
          aria-label="Mobile budgets"
          aria-current={activeTab === "automation" ? "page" : undefined}
          onClick={() => setActiveTab("automation")}
        >
          <PiggyBank size={17} aria-hidden="true" />
          <span>Budgets</span>
          {alertCount > 0 && <span className="tab-badge">{alertCount}</span>}
        </button>

        <button
          type="button"
          className={`mobile-tab-btn ${activeTab === "data" ? "active" : ""}`}
          aria-label="Mobile data"
          aria-current={activeTab === "data" ? "page" : undefined}
          onClick={() => setActiveTab("data")}
        >
          <ArrowLeftRight size={17} aria-hidden="true" />
          <span>Data</span>
        </button>
      </nav>

      {showBackToTop && (
        <button
          type="button"
          className="back-to-top-btn"
          aria-label="Back to top"
          title="Back to top"
          onClick={handleScrollToTop}
        >
          <ArrowUp size={18} aria-hidden="true" />
        </button>
      )}

      <TransactionModal
        open={txModalOpen}
        initialType={txModalType}
        editingTransaction={editingTransaction}
        defaultDate={defaultDate}
        onSubmit={handleFormSubmit}
        onClose={handleCloseTxModal}
      />

      {authModalOpen && (
        <Suspense fallback={null}>
          <AuthModal
            open={authModalOpen}
            onClose={() => setAuthModalOpen(false)}
            auth={auth}
          />
        </Suspense>
      )}

      {helpModalOpen && (
        <Suspense fallback={null}>
          <HelpGuideModal
            open={helpModalOpen}
            onClose={() => setHelpModalOpen(false)}
            onActionLogExpense={() => handleQuickAction("expense")}
            onActionOpenBudgets={() => setActiveTab("automation")}
            onActionOpenSync={() => setAuthModalOpen(true)}
            onActionOpenData={() => setActiveTab("data")}
          />
        </Suspense>
      )}
    </div>
  );
}
