import { useEffect, useRef, useState } from "react";
import {
  Briefcase,
  Car,
  Download,
  Film,
  Gift,
  GraduationCap,
  HeartPulse,
  Home,
  Laptop,
  Pencil,
  PlusCircle,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Tag,
  Trash2,
  TrendingUp,
  Utensils,
  X,
  Zap,
} from "lucide-react";
import { CATEGORIES, getCategoryById } from "../domain/categories.js";
import { formatCurrency } from "../config/currency.js";
import ModernSelect from "./ModernSelect.jsx";

const ICON_COMPONENTS = {
  Briefcase,
  Laptop,
  TrendingUp,
  Gift,
  PlusCircle,
  Utensils,
  Home,
  Car,
  Zap,
  HeartPulse,
  ShoppingBag,
  Film,
  GraduationCap,
  Tag,
};

const SORT_LABELS = {
  newest: "Newest",
  "amount-desc": "Highest",
  "amount-asc": "Lowest",
};

function CategoryIcon({ name }) {
  const Icon = ICON_COMPONENTS[name] ?? Tag;
  return <Icon size={18} aria-hidden="true" />;
}

export default function TransactionList({
  transactions,
  filters,
  onFiltersChange,
  onEdit,
  onDelete,
  onExportCsv,
  currency,
}) {
  const [filterOpen, setFilterOpen] = useState(false);
  const [confirmingId, setConfirmingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  const [focusDeleteId, setFocusDeleteId] = useState(null);
  const deleteButtonRefs = useRef(new Map());

  useEffect(() => {
    if (!focusDeleteId) return;
    const btn = deleteButtonRefs.current.get(focusDeleteId);
    if (btn) {
      btn.focus();
    }
    setFocusDeleteId(null);
  }, [focusDeleteId]);

  const availableCategories =
    filters.type === "all"
      ? CATEGORIES
      : CATEGORIES.filter((cat) => cat.type === filters.type);

  const activeFilterCount =
    (filters.type !== "all" ? 1 : 0) +
    (filters.categoryId !== "all" ? 1 : 0) +
    ((filters.sortBy ?? "newest") !== "newest" ? 1 : 0);

  const hasAnyFilter = activeFilterCount > 0 || Boolean(filters.query?.trim());

  const resetAllFilters = () => {
    onFiltersChange({
      type: "all",
      categoryId: "all",
      query: "",
      sortBy: "newest",
    });
  };

  const handleConfirmDelete = async (id) => {
    setDeleteError("");
    setDeletingId(id);
    try {
      await onDelete(id);
      setConfirmingId(null);
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : "Could not delete transaction.",
      );
    } finally {
      setDeletingId(null);
    }
  };

  const activeCategoryLabel =
    filters.categoryId !== "all"
      ? (getCategoryById(filters.categoryId)?.label ?? filters.categoryId)
      : null;

  const typeOptions = [
    { value: "all", label: "All Types" },
    { value: "expense", label: "Expenses" },
    { value: "income", label: "Income" },
  ];

  const categoryOptions = [
    { value: "all", label: "All Categories" },
    ...availableCategories.map((cat) => ({
      value: cat.id,
      label: cat.label,
      dotColor: cat.color,
    })),
  ];

  const sortOptions = [
    { value: "newest", label: "Newest" },
    { value: "amount-desc", label: "Highest" },
    { value: "amount-asc", label: "Lowest" },
  ];

  return (
    <section
      className="panel-card tx-history-card"
      aria-labelledby="tx-history-heading"
    >
      <div className="panel-header">
        <div>
          <h2 className="panel-title" id="tx-history-heading">
            Transaction History
          </h2>
          <p className="panel-subtitle">
            {transactions.length}{" "}
            {transactions.length === 1 ? "record" : "records"}
          </p>
        </div>

        {onExportCsv && transactions.length > 0 && (
          <button
            type="button"
            className="btn-secondary btn-compact"
            onClick={onExportCsv}
          >
            <Download size={14} aria-hidden="true" />
            Export CSV
          </button>
        )}
      </div>

      {deleteError && (
        <div
          className="error-summary"
          role="alert"
          style={{ marginBottom: "var(--space-3)" }}
        >
          <p className="error-summary-title">{deleteError}</p>
        </div>
      )}

      <div className="tx-toolbar">
        <div className="tx-search-wrap">
          <Search
            size={16}
            className="input-leading-icon"
            aria-hidden="true"
          />
          <label className="sr-only" htmlFor="tx-filter-search">
            Search transactions
          </label>
          <input
            id="tx-filter-search"
            type="search"
            className="field-input has-leading-icon tx-search-input"
            placeholder="Search transactions..."
            value={filters.query}
            onChange={(e) =>
              onFiltersChange({ ...filters, query: e.target.value })
            }
          />
          {filters.query && (
            <button
              type="button"
              className="input-action-btn"
              aria-label="Clear search"
              onClick={() => onFiltersChange({ ...filters, query: "" })}
            >
              <X size={15} aria-hidden="true" />
            </button>
          )}
        </div>

        <button
          type="button"
          className={`filter-icon-btn ${filterOpen || activeFilterCount > 0 ? "active" : ""}`}
          aria-label="Toggle filters"
          aria-expanded={filterOpen}
          onClick={() => setFilterOpen((prev) => !prev)}
        >
          <SlidersHorizontal size={16} aria-hidden="true" />
          <span className="filter-btn-text">Filter</span>
          {activeFilterCount > 0 && (
            <span className="filter-count-badge">{activeFilterCount}</span>
          )}
        </button>
      </div>

      {filterOpen && (
        <div className="filter-popover" role="region" aria-label="Transaction filters">
          <div className="filter-popover-row">
            <div className="field-group">
              <label className="field-label" htmlFor="tx-filter-type">
                Type
              </label>
              <ModernSelect
                id="tx-filter-type"
                ariaLabel="Filter by type"
                value={filters.type}
                options={typeOptions}
                onChange={(nextType) =>
                  onFiltersChange({
                    ...filters,
                    type: nextType,
                    categoryId: "all",
                  })
                }
              />
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="tx-filter-category">
                Category
              </label>
              <ModernSelect
                id="tx-filter-category"
                ariaLabel="Filter by category"
                value={filters.categoryId}
                options={categoryOptions}
                onChange={(nextCategory) =>
                  onFiltersChange({ ...filters, categoryId: nextCategory })
                }
              />
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="tx-filter-sort">
                Sort
              </label>
              <ModernSelect
                id="tx-filter-sort"
                ariaLabel="Sort transactions"
                value={filters.sortBy ?? "newest"}
                options={sortOptions}
                align="right"
                onChange={(nextSort) =>
                  onFiltersChange({ ...filters, sortBy: nextSort })
                }
              />
            </div>
          </div>

          {hasAnyFilter && (
            <div className="filter-popover-footer">
              <button
                type="button"
                className="filter-reset-link"
                onClick={resetAllFilters}
              >
                Reset filters
              </button>
            </div>
          )}
        </div>
      )}

      {!filterOpen && activeFilterCount > 0 && (
        <div className="active-filter-chips" aria-label="Active filters">
          {filters.type !== "all" && (
            <button
              type="button"
              className="filter-chip"
              onClick={() =>
                onFiltersChange({ ...filters, type: "all", categoryId: "all" })
              }
            >
              <span>{filters.type === "income" ? "Income" : "Expenses"}</span>
              <X size={12} aria-hidden="true" />
            </button>
          )}
          {activeCategoryLabel && (
            <button
              type="button"
              className="filter-chip"
              onClick={() =>
                onFiltersChange({ ...filters, categoryId: "all" })
              }
            >
              <span>{activeCategoryLabel}</span>
              <X size={12} aria-hidden="true" />
            </button>
          )}
          {(filters.sortBy ?? "newest") !== "newest" && (
            <button
              type="button"
              className="filter-chip"
              onClick={() =>
                onFiltersChange({ ...filters, sortBy: "newest" })
              }
            >
              <span>Sort: {SORT_LABELS[filters.sortBy] ?? filters.sortBy}</span>
              <X size={12} aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      {transactions.length === 0 ? (
        <div className="empty-state">
          <strong>No transactions found</strong>
          {hasAnyFilter ? (
            <div style={{ marginTop: "10px" }}>
              <button
                type="button"
                className="btn-secondary btn-compact"
                onClick={resetAllFilters}
              >
                Reset filters
              </button>
            </div>
          ) : (
            <p>Tap Log Income or Log Expense to add one.</p>
          )}
        </div>
      ) : (
        <ul className="tx-list custom-scroll">
          {transactions.map((tx) => {
            const category = getCategoryById(tx.categoryId);
            const signedCents =
              tx.type === "income" ? tx.amountCents : -tx.amountCents;
            const isConfirming = confirmingId === tx.id;

            return (
              <li className="tx-row" key={tx.id}>
                <div className="tx-main">
                  <span
                    className="tx-cat-icon"
                    style={{ background: category?.color ?? "#64748B" }}
                  >
                    <CategoryIcon name={category?.icon} />
                  </span>
                  <div className="tx-info">
                    <p className="tx-desc">{tx.description}</p>
                    <p className="tx-meta">
                      <span>{category?.label ?? tx.categoryId}</span>
                      <span aria-hidden="true">·</span>
                      <span>{tx.date}</span>
                      {tx.wallet && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="wallet-tag">{tx.wallet}</span>
                        </>
                      )}
                    </p>
                    {tx.note && <p className="tx-note">{tx.note}</p>}
                  </div>
                </div>

                <div className="tx-right">
                  <span className={`tx-amount ${tx.type}`}>
                    {formatCurrency(signedCents, {
                      showSign: true,
                      currencyCode: currency,
                    })}
                  </span>

                  <div className="tx-actions">
                    {isConfirming ? (
                      <>
                        <button
                          type="button"
                          className="btn-danger-sm"
                          aria-label={`Confirm delete ${tx.description}`}
                          disabled={deletingId === tx.id}
                          onClick={() => handleConfirmDelete(tx.id)}
                        >
                          {deletingId === tx.id ? "..." : "Confirm"}
                        </button>
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() => {
                            setConfirmingId(null);
                            setFocusDeleteId(tx.id);
                          }}
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          className="icon-btn"
                          aria-label={`Edit ${tx.description}`}
                          onClick={() => onEdit(tx)}
                        >
                          <Pencil size={16} aria-hidden="true" />
                        </button>
                        <button
                          ref={(node) => {
                            if (node) {
                              deleteButtonRefs.current.set(tx.id, node);
                            } else {
                              deleteButtonRefs.current.delete(tx.id);
                            }
                          }}
                          type="button"
                          className="icon-btn"
                          aria-label={`Delete ${tx.description}`}
                          onClick={() => {
                            setDeleteError("");
                            setConfirmingId(tx.id);
                          }}
                        >
                          <Trash2 size={16} aria-hidden="true" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
