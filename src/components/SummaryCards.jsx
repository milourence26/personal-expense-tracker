import {
  ArrowDownRight,
  ArrowUpDown,
  ArrowUpRight,
  Wallet,
} from "lucide-react";
import { formatCurrency } from "../config/currency.js";

function DeltaChip({ pct, previousLabel, invertGood = false }) {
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
  const arrow = isUp ? "↗" : pct < 0 ? "↘" : "→";

  return (
    <span className={`hero-delta-chip ${tone}`}>
      {arrow} {Math.abs(pct)}% vs {previousLabel}
    </span>
  );
}

export default function SummaryCards({
  summary,
  periodLabel,
  deltas,
  currency,
  fxRateInfo,
  onQuickAction,
}) {
  const { incomeCents, expenseCents, netCents, savingsRate, count } = summary;
  const formattedRate =
    savingsRate === null || !Number.isFinite(savingsRate)
      ? "—"
      : `${savingsRate}%`;

  return (
    <section
      className="hero-gradient-card balance-hero-card"
      aria-label="Monthly financial summary"
    >
      <div className="hero-card-top">
        <div>
          <span className="hero-card-eyebrow">Net Balance</span>
          <p className="hero-big-figure">
            {formatCurrency(netCents, { showSign: true, currencyCode: currency })}
          </p>
        </div>

        <div className="hero-top-pills">
          <span className="hero-glass-pill">
            <span>Savings</span>
            <strong data-testid="savings-rate-value">{formattedRate}</strong>
          </span>
        </div>
      </div>

      <div className="hero-meta-strip">
        <span className="hero-glass-chip">
          {periodLabel} · {count} {count === 1 ? "record" : "records"}
        </span>
        {fxRateInfo && currency && currency !== "PHP" && (
          <span className="hero-glass-chip" data-testid="fx-rate-badge">
            {fxRateInfo.fxSource === "live" ? "Live FX" : "Ref FX"} · 1 PHP ={" "}
            {Number(fxRateInfo.activeRate).toFixed(currency === "JPY" ? 2 : 4)}{" "}
            {currency}
          </span>
        )}
        <DeltaChip
          pct={deltas?.incomeDeltaPct}
          previousLabel={deltas?.previousLabel}
        />
      </div>

      {onQuickAction && (
        <div className="hero-action-row">
          <button
            type="button"
            className="hero-white-pill"
            onClick={() => onQuickAction("income")}
          >
            <ArrowUpRight size={16} aria-hidden="true" />
            <span>Log Income</span>
          </button>

          <span className="hero-swap-dot" aria-hidden="true">
            <ArrowUpDown size={15} />
          </span>

          <button
            type="button"
            className="hero-white-pill"
            onClick={() => onQuickAction("expense")}
          >
            <ArrowDownRight size={16} aria-hidden="true" />
            <span>Log Expense</span>
          </button>
        </div>
      )}

      <div className="hero-mini-metrics">
        <div className="hero-metric-box">
          <span className="hero-metric-label">Total Income</span>
          <p className="hero-metric-value">
            {formatCurrency(incomeCents, { currencyCode: currency })}
          </p>
        </div>

        <div className="hero-metric-box">
          <span className="hero-metric-label">Total Expenses</span>
          <p className="hero-metric-value">
            {formatCurrency(expenseCents, { currencyCode: currency })}
          </p>
        </div>
      </div>

      <div className="wallet-stack-visual" aria-hidden="true">
        <div className="wallet-stack-back wallet-stack-2" />
        <div className="wallet-stack-back wallet-stack-1" />
        <div className="wallet-stack-front">
          <span className="wallet-stack-label">
            <Wallet size={14} />
            Cash · Bank · GCash · Card
          </span>
          <span className="wallet-stack-period">{periodLabel}</span>
        </div>
      </div>
    </section>
  );
}
