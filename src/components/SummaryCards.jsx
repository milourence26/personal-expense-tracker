import { Percent, Scale, TrendingDown, TrendingUp } from "lucide-react";
import { formatCurrency } from "../config/currency.js";

export default function SummaryCards({ summary, periodLabel }) {
  const { incomeCents, expenseCents, netCents, savingsRate, count } = summary;
  const formattedRate =
    savingsRate === null || !Number.isFinite(savingsRate)
      ? "—"
      : `${savingsRate}%`;

  return (
    <section className="summary-grid" aria-label="Monthly financial summary">
      <article className="kpi-card">
        <div className="kpi-header">
          <span>Total Income</span>
          <span className="kpi-badge income" aria-hidden="true">
            <TrendingUp size={16} />
          </span>
        </div>
        <p className="kpi-value income">{formatCurrency(incomeCents)}</p>
        <p className="kpi-meta">{periodLabel}</p>
      </article>

      <article className="kpi-card">
        <div className="kpi-header">
          <span>Total Expenses</span>
          <span className="kpi-badge expense" aria-hidden="true">
            <TrendingDown size={16} />
          </span>
        </div>
        <p className="kpi-value expense">{formatCurrency(expenseCents)}</p>
        <p className="kpi-meta">{periodLabel}</p>
      </article>

      <article className="kpi-card">
        <div className="kpi-header">
          <span>Net Balance</span>
          <span className="kpi-badge neutral" aria-hidden="true">
            <Scale size={16} />
          </span>
        </div>
        <p
          className={`kpi-value ${
            netCents > 0 ? "income" : netCents < 0 ? "expense" : ""
          }`}
        >
          {formatCurrency(netCents, { showSign: true })}
        </p>
        <p className="kpi-meta">
          {count} {count === 1 ? "transaction" : "transactions"}
        </p>
      </article>

      <article className="kpi-card">
        <div className="kpi-header">
          <span>Savings Rate</span>
          <span className="kpi-badge neutral" aria-hidden="true">
            <Percent size={16} />
          </span>
        </div>
        <p className="kpi-value" data-testid="savings-rate-value">
          {formattedRate}
        </p>
        <p className="kpi-meta">
          {savingsRate === null
            ? "No income logged in period"
            : "Share of income retained"}
        </p>
      </article>
    </section>
  );
}
