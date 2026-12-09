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
  theme,
  periodLabel,
  currency,
  summary,
  deltas,
}) {
  const [chartView, setChartView] = useState("cashflow");
  const isDark = theme === "dark";
  const prefersReducedMotion =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const textColor = isDark ? "#A8A29E" : "#6B655E";
  const gridColor = isDark
    ? "rgba(247, 245, 240, 0.07)"
    : "rgba(22, 21, 20, 0.06)";
  const incomeBarColor = isDark ? "#34D399" : "#145A46";
  const expenseBarColor = isDark ? "#E6B87D" : "#C98A4B";

  const cashFlowRangeLabel =
    monthlySeries.length >= 2
      ? `${monthlySeries[0].label} – ${monthlySeries[monthlySeries.length - 1].label}`
      : "6-month cash flow";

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
          maxBarThickness: 24,
        },
        {
          label: "Expenses",
          data: monthlySeries.map(
            (bucket) => convertFromBaseCents(bucket.expenseCents, currency) / 100,
          ),
          backgroundColor: expenseBarColor,
          borderRadius: 8,
          maxBarThickness: 24,
        },
      ],
    }),
    [monthlySeries, currency, incomeBarColor, expenseBarColor],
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
          backgroundColor: isDark ? "#252320" : "#161514",
          titleColor: "#FFFFFF",
          bodyColor: "#F7F5F0",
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
    [prefersReducedMotion, currency, textColor, gridColor, isDark],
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
          borderColor: expenseBarColor,
          backgroundColor: isDark
            ? "rgba(230, 184, 125, 0.18)"
            : "rgba(201, 138, 75, 0.16)",
          fill: true,
          tension: 0.35,
          pointRadius: 3,
          pointBackgroundColor: expenseBarColor,
        },
      ],
    }),
    [dailySeries, currency, expenseBarColor, isDark],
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
      className="panel-card cashflow-panel-card"
      aria-labelledby="cashflow-chart-heading"
    >
      <div className="panel-header">
        <div>
          <h2 className="panel-title" id="cashflow-chart-heading">
            {activeView === "daily" ? "Daily Spending" : "Monthly Cash Flow"}
          </h2>
          <p className="panel-subtitle">
            {activeView === "daily" ? periodLabel : cashFlowRangeLabel}
          </p>
        </div>

        {canShowDaily && (
          <div className="mini-toggle" role="group" aria-label="Chart view">
            <button
              type="button"
              className={`mini-toggle-btn ${activeView === "cashflow" ? "active" : ""}`}
              aria-pressed={activeView === "cashflow"}
              onClick={() => setChartView("cashflow")}
            >
              6-Month
            </button>
            <button
              type="button"
              className={`mini-toggle-btn ${activeView === "daily" ? "active" : ""}`}
              aria-pressed={activeView === "daily"}
              onClick={() => setChartView("daily")}
            >
              Daily
            </button>
          </div>
        )}
      </div>

      <div className="cashflow-kpi-row">
        <p className="cashflow-headline-figure">
          {formatCurrency(headlineAmount, { currencyCode: currency })}
        </p>
        {deltas?.expenseDeltaPct !== null &&
          deltas?.expenseDeltaPct !== undefined &&
          deltas?.previousLabel && (
            <span className="status-pill ok">
              {deltas.expenseDeltaPct > 0 ? "↗" : deltas.expenseDeltaPct < 0 ? "↘" : "→"}{" "}
              {Math.abs(deltas.expenseDeltaPct)}% vs {deltas.previousLabel}
            </span>
          )}
      </div>

      {activeView === "daily" ? (
        !hasDailyData ? (
          <div className="empty-state">
            <strong>No daily expenses in {periodLabel}</strong>
          </div>
        ) : (
          <div className="chart-canvas-wrap">
            <Line
              data={dailyData}
              options={barOptions}
              aria-label={`Daily spending line chart for ${periodLabel}`}
            />
          </div>
        )
      ) : !hasCashFlowData ? (
        <div className="empty-state">
          <strong>No cash flow data in this 6-month window</strong>
        </div>
      ) : (
        <>
          <div className="chart-canvas-wrap">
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
            className="category-tiles-grid custom-scroll"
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
                <span className="category-tile-pct">{item.percentage}%</span>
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
