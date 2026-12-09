import { Percent, Scale, TrendingDown, TrendingUp } from "lucide-react";
import { formatCurrency } from "../config/currency.js";

function DeltaBadge({ pct, previousLabel, invertGood = false }) {
  if (pct === null || pct === undefined || !previousLabel) return null;
  const isUp = pct > 0;
  const isFlat = pct === 0;
  const tone = isFlat
    ? "neutral"
    : invertGood
      ? isUp
        ? "expense"
        : "income"
      : isUp
        ? "income"
        : "expense";
  const arrow = isUp ? "↑" : pct < 0 ? "↓" : "→";

  return (
    <span className={`kpi-delta ${tone}`}>
      {arrow} {Math.abs(pct)}% vs {previousLabel}
    </span>
  );
}

export default function SummaryCards({
  summary,
  periodLabel,
  deltas,
  currency,
}) {
  const { incomeCents, expenseCents, netCents, savingsRate, count } = summary;
  const formattedRate =
    savingsRate === null || !Number.isFinite(savingsRate)
      ? "—"
      : `${savingsRate}%`;

  return (
    <section className="summary-grid" aria-label="Monthly financial summary">
      <article className="kpi-card kpi-income">
        <div className="kpi-header">
          <span>Total Income</span>
          <span className="kpi-badge income" aria-hidden="true">
            <TrendingUp size={16} />
          </span>
        </div>
        <p className="kpi-value income">
          {formatCurrency(incomeCents, { currencyCode: currency })}
        </p>
        <p className="kpi-meta">
          <span>{periodLabel}</span>
          <DeltaBadge
            pct={deltas?.incomeDeltaPct}
            previousLabel={deltas?.previousLabel}
          />
        </p>
      </article>

      <article className="kpi-card kpi-expense">
        <div className="kpi-header">
          <span>Total Expenses</span>
          <span className="kpi-badge expense" aria-hidden="true">
            <TrendingDown size={16} />
          </span>
        </div>
        <p className="kpi-value expense">
          {formatCurrency(expenseCents, { currencyCode: currency })}
        </p>
        <p className="kpi-meta">
          <span>{periodLabel}</span>
          <DeltaBadge
            pct={deltas?.expenseDeltaPct}
            previousLabel={deltas?.previousLabel}
            invertGood
          />
        </p>
      </article>

      <article className="kpi-card kpi-balance">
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
          {formatCurrency(netCents, { showSign: true, currencyCode: currency })}
        </p>
        <p className="kpi-meta">
          {count} {count === 1 ? "transaction" : "transactions"}
        </p>
      </article>

      <article className="kpi-card kpi-rate">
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
