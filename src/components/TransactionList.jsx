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
  ShoppingBag,
  Tag,
  Trash2,
  TrendingUp,
  Utensils,
  Zap,
} from "lucide-react";
import { CATEGORIES, getCategoryById } from "../domain/categories.js";
import { formatCurrency } from "../config/currency.js";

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

  return (
    <section className="panel-card" aria-labelledby="tx-history-heading">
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
            className="btn-secondary"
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

      <div className="filter-bar">
        <label className="sr-only" htmlFor="tx-filter-search">
          Search transactions
        </label>
        <input
          id="tx-filter-search"
          type="search"
          className="field-input"
          placeholder="Search description, wallet, category, or note..."
          value={filters.query}
          onChange={(e) =>
            onFiltersChange({ ...filters, query: e.target.value })
          }
        />

        <label className="sr-only" htmlFor="tx-filter-type">
          Filter by type
        </label>
        <select
          id="tx-filter-type"
          className="field-select"
          value={filters.type}
          onChange={(e) =>
            onFiltersChange({
              ...filters,
              type: e.target.value,
              categoryId: "all",
            })
          }
        >
          <option value="all">All Types</option>
          <option value="expense">Expenses</option>
          <option value="income">Income</option>
        </select>

        <label className="sr-only" htmlFor="tx-filter-category">
          Filter by category
        </label>
        <select
          id="tx-filter-category"
          className="field-select"
          value={filters.categoryId}
          onChange={(e) =>
            onFiltersChange({ ...filters, categoryId: e.target.value })
          }
        >
          <option value="all">All Categories</option>
          {availableCategories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.label}
            </option>
          ))}
        </select>

        <label className="sr-only" htmlFor="tx-filter-sort">
          Sort transactions
        </label>
        <select
          id="tx-filter-sort"
          className="field-select"
          value={filters.sortBy ?? "newest"}
          onChange={(e) =>
            onFiltersChange({ ...filters, sortBy: e.target.value })
          }
        >
          <option value="newest">Newest first</option>
          <option value="amount-desc">Highest amount</option>
          <option value="amount-asc">Lowest amount</option>
        </select>
      </div>

      {transactions.length === 0 ? (
        <div className="empty-state">
          <strong>No transactions found</strong>
          <p>
            Add a new income or expense record, or adjust your month and filter
            selections.
          </p>
        </div>
      ) : (
        <ul className="tx-list">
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
