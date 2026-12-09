import { useMemo, useState } from "react";
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from "chart.js";
import { Bar, Doughnut, Line } from "react-chartjs-2";
import {
  convertFromBaseCents,
  formatCurrency,
} from "../config/currency.js";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  LineElement,
  PointElement,
  Filler,
  Tooltip,
  Legend,
);

export function CashFlowHeroCard({
  monthlySeries = [],
  dailySeries = [],
  periodLabel,
  currency,
  summary,
  deltas,
}) {
  const [chartView, setChartView] = useState("cashflow");
  const prefersReducedMotion =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const textColor = "rgba(255, 255, 255, 0.82)";
  const gridColor = "rgba(255, 255, 255, 0.12)";
  const incomeBarColor = "rgba(255, 255, 255, 0.9)";
  const expenseBarColor = "rgba(242, 200, 139, 0.72)";

  const cashFlowRangeLabel =
    monthlySeries.length >= 2
      ? `${monthlySeries[0].label} – ${monthlySeries[monthlySeries.length - 1].label} · Income vs. expenses`
      : "6-month income vs. expenses";

  const canShowDaily = dailySeries.length > 0;
  const activeView = chartView === "daily" && canShowDaily ? "daily" : "cashflow";

  const barData = useMemo(
    () => ({
      labels: monthlySeries.map((bucket) => bucket.label),
      datasets: [
        {
          label: "Income",
          data: monthlySeries.map(
            (bucket) => convertFromBaseCents(bucket.incomeCents, currency) / 100,
          ),
          backgroundColor: incomeBarColor,
          borderRadius: 8,
          maxBarThickness: 22,
        },
        {
          label: "Expenses",
          data: monthlySeries.map(
            (bucket) => convertFromBaseCents(bucket.expenseCents, currency) / 100,
          ),
          backgroundColor: expenseBarColor,
          borderRadius: 8,
          maxBarThickness: 22,
        },
      ],
    }),
    [monthlySeries, currency],
  );

  const barOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      animation: prefersReducedMotion ? false : undefined,
      plugins: {
        legend: {
          position: "top",
          align: "end",
          labels: { color: textColor, usePointStyle: true, boxWidth: 8 },
        },
        tooltip: {
          backgroundColor: "#ffffff",
          titleColor: "#161514",
          bodyColor: "#161514",
          padding: 12,
          cornerRadius: 12,
          callbacks: {
            label: (ctx) =>
              `${ctx.dataset.label}: ${formatCurrency(Math.round((ctx.parsed.y ?? 0) * 100), { currencyCode: currency, convert: false })}`,
          },
        },
      },
      scales: {
        x: {
          ticks: { color: textColor },
          grid: { display: false },
          border: { display: false },
        },
        y: {
          beginAtZero: true,
          border: { display: false },
          ticks: {
            color: textColor,
            callback: (val) =>
              formatCurrency(Math.round(Number(val) * 100), {
                currencyCode: currency,
                convert: false,
              }),
          },
          grid: { color: gridColor },
        },
      },
    }),
    [prefersReducedMotion, currency],
  );

  const dailyData = useMemo(
    () => ({
      labels: dailySeries.map((d) => d.day),
      datasets: [
        {
          label: "Daily Expenses",
          data: dailySeries.map(
            (d) => convertFromBaseCents(d.expenseCents, currency) / 100,
          ),
          borderColor: "#F2C88B",
          backgroundColor: "rgba(242, 200, 139, 0.22)",
          fill: true,
          tension: 0.35,
          pointRadius: 3,
          pointBackgroundColor: "#FFFFFF",
        },
      ],
    }),
    [dailySeries, currency],
  );

  const hasCashFlowData = monthlySeries.some(
    (bucket) => bucket.incomeCents > 0 || bucket.expenseCents > 0,
  );
  const hasDailyData = dailySeries.some((d) => d.expenseCents > 0);

  const headlineAmount =
    activeView === "daily"
      ? (summary?.expenseCents ?? 0)
      : (summary?.incomeCents ??
        monthlySeries.reduce((acc, b) => acc + b.incomeCents, 0));

  return (
    <article
      className="hero-gradient-card cashflow-hero-card"
      aria-labelledby="cashflow-chart-heading"
    >
      <div className="hero-card-top">
        <div>
          <h2 className="hero-card-eyebrow" id="cashflow-chart-heading">
            {activeView === "daily" ? "Daily Spending" : "Monthly Cash Flow"}
          </h2>
          <p className="hero-big-figure">
            {formatCurrency(headlineAmount, { currencyCode: currency })}
          </p>
        </div>

        {canShowDaily && (
          <div className="hero-mini-toggle" role="group" aria-label="Chart view">
            <button
              type="button"
              className={`hero-toggle-btn ${activeView === "cashflow" ? "active" : ""}`}
              aria-pressed={activeView === "cashflow"}
              onClick={() => setChartView("cashflow")}
            >
              6-Month
            </button>
            <button
              type="button"
              className={`hero-toggle-btn ${activeView === "daily" ? "active" : ""}`}
              aria-pressed={activeView === "daily"}
              onClick={() => setChartView("daily")}
            >
              Daily
            </button>
          </div>
        )}
      </div>

      <div className="hero-meta-strip">
        <span className="hero-glass-chip">
          {activeView === "daily"
            ? `${periodLabel} · Daily expense trend`
            : cashFlowRangeLabel}
        </span>
        {deltas?.expenseDeltaPct !== null &&
          deltas?.expenseDeltaPct !== undefined &&
          deltas?.previousLabel && (
            <span className="hero-delta-chip">
              {deltas.expenseDeltaPct > 0 ? "↗" : deltas.expenseDeltaPct < 0 ? "↘" : "→"}{" "}
              {Math.abs(deltas.expenseDeltaPct)}% spend vs {deltas.previousLabel}
            </span>
          )}
      </div>

      {activeView === "daily" ? (
        !hasDailyData ? (
          <div className="hero-empty-state">
            <strong>No daily expenses in {periodLabel}</strong>
            <p>Add an expense in this month to view the daily spending trend.</p>
          </div>
        ) : (
          <div className="chart-canvas-wrap hero-chart-wrap">
            <Line
              data={dailyData}
              options={barOptions}
              aria-label={`Daily spending line chart for ${periodLabel}`}
            />
          </div>
        )
      ) : !hasCashFlowData ? (
        <div className="hero-empty-state">
          <strong>No cash flow data in this 6-month window</strong>
          <p>
            Add income or expense records to visualize monthly cash flow trends.
          </p>
        </div>
      ) : (
        <>
          <div className="chart-canvas-wrap hero-chart-wrap">
            <Bar
              data={barData}
              options={barOptions}
              aria-label="Monthly cash flow bar chart comparing income and expenses over 6 months"
            />
          </div>
          <table className="sr-only" aria-label="Monthly cash flow summary">
            <thead>
              <tr>
                <th scope="col">Month</th>
                <th scope="col">Income</th>
                <th scope="col">Expenses</th>
              </tr>
            </thead>
            <tbody>
              {monthlySeries.map((bucket) => (
                <tr key={bucket.monthKey}>
                  <th scope="row">{bucket.label}</th>
                  <td>
                    {formatCurrency(bucket.incomeCents, {
                      currencyCode: currency,
                    })}
                  </td>
                  <td>
                    {formatCurrency(bucket.expenseCents, {
                      currencyCode: currency,
                    })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </article>
  );
}

export function CategoryBreakdownCard({
  categoryBreakdown = [],
  theme,
  periodLabel,
  currency,
}) {
  const isDark = theme === "dark";
  const prefersReducedMotion =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const doughnutData = useMemo(
    () => ({
      labels: categoryBreakdown.map((item) => item.label),
      datasets: [
        {
          data: categoryBreakdown.map(
            (item) => convertFromBaseCents(item.totalCents, currency) / 100,
          ),
          backgroundColor: categoryBreakdown.map((item) => item.color),
          borderColor: isDark ? "#1A1917" : "#FFFFFF",
          borderWidth: 3,
        },
      ],
    }),
    [categoryBreakdown, isDark, currency],
  );

  const doughnutOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      animation: prefersReducedMotion ? false : undefined,
      cutout: "68%",
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (ctx) =>
              `${ctx.label}: ${formatCurrency(Math.round((ctx.parsed ?? 0) * 100), { currencyCode: currency, convert: false })}`,
          },
        },
      },
    }),
    [prefersReducedMotion, currency],
  );

  return (
    <article
      className="panel-card category-bento-panel"
      aria-labelledby="category-chart-heading"
    >
      <div className="panel-header">
        <div>
          <h2 className="panel-title" id="category-chart-heading">
            Expenses by Category
          </h2>
          <p className="panel-subtitle">{periodLabel}</p>
        </div>
      </div>

      {categoryBreakdown.length === 0 ? (
        <div className="empty-state">
          <strong>No expense data for this period</strong>
          <p>
            Log an expense transaction in this month to see your category
            breakdown tiles and chart.
          </p>
        </div>
      ) : (
        <div className="category-bento-body">
          <div className="doughnut-wrap">
            <Doughnut
              data={doughnutData}
              options={doughnutOptions}
              aria-label={`Expense breakdown by category doughnut chart for ${periodLabel}`}
            />
          </div>

          <ul
            className="category-tiles-grid"
            aria-label="Expense breakdown by category"
          >
            {categoryBreakdown.map((item) => (
              <li className="category-tile" key={item.categoryId}>
                <div className="category-tile-top">
                  <span className="category-tile-name">{item.label}</span>
                  <span
                    className="swatch"
                    style={{ background: item.color }}
                    aria-hidden="true"
                  />
                </div>
                <p className="category-tile-amount">
                  {formatCurrency(item.totalCents, {
                    currencyCode: currency,
                  })}
                </p>
                <span className="category-tile-pct">
                  {item.percentage}% of expenses
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </article>
  );
}

export default function ChartsPanel(props) {
  return (
    <section className="two-col-grid" aria-label="Financial charts">
      <CashFlowHeroCard {...props} />
      <CategoryBreakdownCard {...props} />
    </section>
  );
}
