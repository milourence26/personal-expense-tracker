import { useState } from "react";
import { CalendarClock, Pause, Play, Sparkles, Trash2 } from "lucide-react";
import {
  WALLETS,
  getCategoriesByType,
  getCategoryById,
  getDefaultCategoryId,
} from "../domain/categories.js";
import { parseAmountToCents } from "../domain/money.js";
import { formatCurrency } from "../config/currency.js";

export default function RecurringPanel({
  rules,
  dueTransactions,
  targetMonthLabel,
  currency,
  autoPostEnabled = true,
  onToggleAutoPost,
  onAddRule,
  onToggleRule,
  onDeleteRule,
  onPostDue,
}) {
  const [type, setType] = useState("expense");
  const [amount, setAmount] = useState("");
  const [categoryId, setCategoryId] = useState(getDefaultCategoryId("expense"));
  const [wallet, setWallet] = useState("Bank");
  const [dayOfMonth, setDayOfMonth] = useState("1");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [posting, setPosting] = useState(false);

  const categories = getCategoriesByType(type);

  const handleTypeChange = (nextType) => {
    setType(nextType);
    setCategoryId(getDefaultCategoryId(nextType));
  };

  const handleCreate = (event) => {
    event.preventDefault();
    const amountCents = parseAmountToCents(amount);
    const dayNum = Number(dayOfMonth);
    const cleanDesc = description.trim();

    if (amountCents === null) {
      setError("Enter a positive recurring amount.");
      return;
    }
    if (!Number.isInteger(dayNum) || dayNum < 1 || dayNum > 31) {
      setError("Day of month must be between 1 and 31.");
      return;
    }
    if (!cleanDesc) {
      setError("Enter a description for the recurring rule.");
      return;
    }

    setError("");
    onAddRule({
      type,
      amountCents,
      categoryId,
      wallet,
      dayOfMonth: dayNum,
      description: cleanDesc,
      note: "Auto-posted recurring entry",
    });
    setAmount("");
    setDescription("");
  };

  const handlePostDue = async () => {
    if (dueTransactions.length === 0) return;
    setPosting(true);
    try {
      await onPostDue(dueTransactions);
    } finally {
      setPosting(false);
    }
  };

  return (
    <section className="panel-card" aria-labelledby="recurring-heading">
      <div className="panel-header">
        <div>
          <h2 className="panel-title" id="recurring-heading">
            Recurring Transactions
          </h2>
          <p className="panel-subtitle">
            Automatically posts due bills &amp; salary when their day arrives
          </p>
        </div>

        {onToggleAutoPost && (
          <button
            type="button"
            className={`pill-btn btn-compact ${autoPostEnabled ? "active" : ""}`}
            aria-pressed={autoPostEnabled}
            onClick={onToggleAutoPost}
          >
            {autoPostEnabled ? "Auto-Post: On" : "Auto-Post: Off"}
          </button>
        )}
      </div>

      {dueTransactions.length > 0 && (
        <div className="automation-banner" role="status">
          <div className="automation-banner-copy">
            <Sparkles size={16} aria-hidden="true" />
            <span>
              <strong>
                {dueTransactions.length}{" "}
                {dueTransactions.length === 1 ? "entry" : "entries"} due
              </strong>{" "}
              for {targetMonthLabel}
            </span>
          </div>
          <button
            type="button"
            className="btn-primary btn-compact"
            disabled={posting}
            onClick={handlePostDue}
          >
            {posting
              ? "Posting..."
              : `Post ${dueTransactions.length} Due`}
          </button>
        </div>
      )}

      <form className="tx-form" onSubmit={handleCreate} noValidate>
        <div className="type-toggle" role="group" aria-label="Recurring type">
          <button
            type="button"
            className={`type-btn ${type === "expense" ? "active-expense" : ""}`}
            aria-pressed={type === "expense"}
            onClick={() => handleTypeChange("expense")}
          >
            Expense
          </button>
          <button
            type="button"
            className={`type-btn ${type === "income" ? "active-income" : ""}`}
            aria-pressed={type === "income"}
            onClick={() => handleTypeChange("income")}
          >
            Income
          </button>
        </div>

        <div className="form-row-2">
          <div className="field-group">
            <label className="field-label" htmlFor="rec-amount">
              Amount
            </label>
            <input
              id="rec-amount"
              type="text"
              inputMode="decimal"
              className="field-input mono"
              placeholder="1500.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="rec-day">
              Day of Month (1–31)
            </label>
            <input
              id="rec-day"
              type="number"
              min="1"
              max="31"
              className="field-input mono"
              value={dayOfMonth}
              onChange={(e) => setDayOfMonth(e.target.value)}
            />
          </div>
        </div>

        <div className="form-row-2">
          <div className="field-group">
            <label className="field-label" htmlFor="rec-category">
              Category
            </label>
            <select
              id="rec-category"
              className="field-select"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="rec-wallet">
              Wallet
            </label>
            <select
              id="rec-wallet"
              className="field-select"
              value={wallet}
              onChange={(e) => setWallet(e.target.value)}
            >
              {WALLETS.map((w) => (
                <option key={w} value={w}>
                  {w}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="rec-description">
            Description
          </label>
          <input
            id="rec-description"
            type="text"
            className="field-input"
            placeholder="e.g., Fiber internet bill"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        {error && (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}

        <button type="submit" className="btn-primary">
          Add Recurring Rule
        </button>
      </form>

      <ul className="tx-list" style={{ marginTop: "var(--space-4)" }}>
        {rules.map((rule) => {
          const cat = getCategoryById(rule.categoryId);
          return (
            <li className="tx-row" key={rule.id}>
              <div className="tx-main">
                <span
                  className="tx-cat-icon"
                  style={{
                    background: rule.active ? (cat?.color ?? "#64748B") : "#475569",
                  }}
                >
                  <CalendarClock size={17} aria-hidden="true" />
                </span>
                <div className="tx-info">
                  <p className="tx-desc">
                    {rule.description}{" "}
                    {!rule.active && (
                      <span className="wallet-tag">Paused</span>
                    )}
                  </p>
                  <p className="tx-meta">
                    <span>{cat?.label ?? rule.categoryId}</span>
                    <span aria-hidden="true">·</span>
                    <span>Day {rule.dayOfMonth} monthly</span>
                    {rule.wallet && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="wallet-tag">{rule.wallet}</span>
                      </>
                    )}
                  </p>
                </div>
              </div>

              <div className="tx-right">
                <span className={`tx-amount ${rule.type}`}>
                  {formatCurrency(
                    rule.type === "income"
                      ? rule.amountCents
                      : -rule.amountCents,
                    { showSign: true, currencyCode: currency },
                  )}
                </span>
                <div className="tx-actions">
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label={
                      rule.active
                        ? `Pause ${rule.description}`
                        : `Resume ${rule.description}`
                    }
                    onClick={() => onToggleRule(rule.id)}
                  >
                    {rule.active ? (
                      <Pause size={15} aria-hidden="true" />
                    ) : (
                      <Play size={15} aria-hidden="true" />
                    )}
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label={`Delete recurring rule ${rule.description}`}
                    onClick={() => onDeleteRule(rule.id)}
                  >
                    <Trash2 size={15} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
