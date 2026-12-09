import { useState } from "react";
import { AlertTriangle, CheckCircle2, Trash2 } from "lucide-react";
import { getCategoriesByType } from "../domain/categories.js";
import { parseAmountToCents } from "../domain/money.js";
import { formatCurrency } from "../config/currency.js";
import ModernSelect from "./ModernSelect.jsx";

export default function BudgetsPanel({
  budgetProgress,
  periodLabel,
  currency,
  onSetBudget,
}) {
  const expenseCategories = getCategoriesByType("expense");
  const [categoryId, setCategoryId] = useState(expenseCategories[0]?.id ?? "food");
  const [limitInput, setLimitInput] = useState("");
  const [formError, setFormError] = useState("");

  const handleSave = (event) => {
    event.preventDefault();
    const cents = parseAmountToCents(limitInput);
    if (cents === null) {
      setFormError("Enter a positive budget limit (e.g., 5000.00).");
      return;
    }
    setFormError("");
    onSetBudget(categoryId, cents);
    setLimitInput("");
  };

  return (
    <section className="panel-card" aria-labelledby="budgets-heading">
      <div className="panel-header">
        <div>
          <h2 className="panel-title" id="budgets-heading">
            Monthly Category Budgets
          </h2>
          <p className="panel-subtitle">
            {periodLabel} · Automatic alerts at 80% and 100%
          </p>
        </div>
      </div>

      <form className="inline-form-grid" onSubmit={handleSave} noValidate>
        <div className="field-group">
          <label className="field-label" htmlFor="budget-category">
            Expense Category
          </label>
          <ModernSelect
            id="budget-category"
            ariaLabel="Expense Category"
            value={categoryId}
            options={expenseCategories.map((cat) => ({
              value: cat.id,
              label: cat.label,
              dotColor: cat.color,
            }))}
            onChange={setCategoryId}
          />
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="budget-limit">
            Monthly Limit
          </label>
          <input
            id="budget-limit"
            type="text"
            inputMode="decimal"
            className="field-input mono"
            placeholder="5000.00"
            value={limitInput}
            onChange={(e) => {
              setLimitInput(e.target.value);
              if (formError) setFormError("");
            }}
            aria-invalid={Boolean(formError)}
          />
        </div>

        <div className="field-group inline-submit-wrap">
          <button type="submit" className="btn-primary">
            Set Budget
          </button>
        </div>
      </form>

      {formError && (
        <p className="field-error" role="alert" style={{ marginTop: 8 }}>
          {formError}
        </p>
      )}

      {budgetProgress.length === 0 ? (
        <div className="empty-state" style={{ marginTop: "var(--space-4)" }}>
          <strong>No budgets configured yet</strong>
          <p>Set a monthly limit above to track spending progress automatically.</p>
        </div>
      ) : (
        <ul className="budget-list custom-scroll" aria-label="Monthly budget progress">
          {budgetProgress.map((item) => {
            const clampedPct = Math.min(100, item.percentage);
            const statusText =
              item.status === "over"
                ? "Over Budget"
                : item.status === "warning"
                  ? "Near Limit"
                  : "On Track";

            return (
              <li className="budget-item" key={item.categoryId}>
                <div className="budget-top">
                  <div className="budget-name-group">
                    <span
                      className="swatch"
                      style={{ background: item.color }}
                      aria-hidden="true"
                    />
                    <strong>{item.label}</strong>
                    <span className={`status-pill ${item.status}`}>
                      {item.status === "ok" ? (
                        <CheckCircle2 size={13} aria-hidden="true" />
                      ) : (
                        <AlertTriangle size={13} aria-hidden="true" />
                      )}
                      {statusText}
                    </span>
                  </div>

                  <div className="budget-right">
                    <span className="mono-figure">
                      {formatCurrency(item.spentCents, { currencyCode: currency })}{" "}
                      /{" "}
                      {formatCurrency(item.limitCents, { currencyCode: currency })}
                    </span>
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label={`Remove ${item.label} budget`}
                      onClick={() => onSetBudget(item.categoryId, 0)}
                    >
                      <Trash2 size={15} aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div
                  className="progress-track"
                  role="progressbar"
                  aria-label={`${item.label} budget usage`}
                  aria-valuenow={Math.round(item.percentage)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className={`progress-fill ${item.status}`}
                    style={{ width: `${clampedPct}%` }}
                  />
                </div>

                <p className="budget-meta">
                  <span>{item.percentage}% used</span>
                  <span>
                    {item.remainingCents >= 0
                      ? `${formatCurrency(item.remainingCents, { currencyCode: currency })} remaining`
                      : `${formatCurrency(Math.abs(item.remainingCents), { currencyCode: currency })} over limit`}
                  </span>
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
