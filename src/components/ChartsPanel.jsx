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
import { formatCurrency } from "../config/currency.js";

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

export default function ChartsPanel({
  monthlySeries,
  categoryBreakdown,
  dailySeries = [],
  theme,
  periodLabel,
  currency,
}) {
  const [chartView, setChartView] = useState("cashflow");
  const isDark = theme === "dark";
  const prefersReducedMotion =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const textColor = isDark ? "#CBD5E1" : "#334155";
  const gridColor = isDark
    ? "rgba(255, 255, 255, 0.08)"
    : "rgba(15, 23, 42, 0.08)";
  const incomeColor = isDark ? "#34D399" : "#047857";
  const expenseColor = isDark ? "#F87171" : "#DC2626";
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
          data: monthlySeries.map((bucket) => bucket.incomeCents / 100),
          backgroundColor: incomeColor,
          borderRadius: 6,
          maxBarThickness: 28,
        },
        {
          label: "Expenses",
          data: monthlySeries.map((bucket) => bucket.expenseCents / 100),
          backgroundColor: expenseColor,
          borderRadius: 6,
          maxBarThickness: 28,
        },
      ],
    }),
    [monthlySeries, incomeColor, expenseColor],
  );

  const barOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      animation: prefersReducedMotion ? false : undefined,
      plugins: {
        legend: {
          position: "top",
          labels: { color: textColor, usePointStyle: true, boxWidth: 8 },
        },
        tooltip: {
          callbacks: {
            label: (ctx) =>
              `${ctx.dataset.label}: ${formatCurrency(Math.round((ctx.parsed.y ?? 0) * 100), { currencyCode: currency })}`,
          },
        },
      },
      scales: {
        x: {
          ticks: { color: textColor },
          grid: { display: false },
        },
        y: {
          beginAtZero: true,
          ticks: {
            color: textColor,
            callback: (val) =>
              formatCurrency(Math.round(Number(val) * 100), {
                currencyCode: currency,
              }),
          },
          grid: { color: gridColor },
        },
      },
    }),
    [textColor, gridColor, prefersReducedMotion, currency],
  );

  const dailyData = useMemo(
    () => ({
      labels: dailySeries.map((d) => d.day),
      datasets: [
        {
          label: "Daily Expenses",
          data: dailySeries.map((d) => d.expenseCents / 100),
          borderColor: expenseColor,
          backgroundColor: isDark
            ? "rgba(248, 113, 113, 0.16)"
            : "rgba(220, 38, 38, 0.12)",
          fill: true,
          tension: 0.3,
          pointRadius: 2.5,
        },
      ],
    }),
    [dailySeries, expenseColor, isDark],
  );

  const doughnutData = useMemo(
    () => ({
      labels: categoryBreakdown.map((item) => item.label),
      datasets: [
        {
          data: categoryBreakdown.map((item) => item.totalCents / 100),
          backgroundColor: categoryBreakdown.map((item) => item.color),
          borderColor: isDark ? "#192134" : "#FFFFFF",
          borderWidth: 2,
        },
      ],
    }),
    [categoryBreakdown, isDark],
  );

  const doughnutOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      animation: prefersReducedMotion ? false : undefined,
      cutout: "66%",
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (ctx) =>
              `${ctx.label}: ${formatCurrency(Math.round((ctx.parsed ?? 0) * 100), { currencyCode: currency })}`,
          },
        },
      },
    }),
    [prefersReducedMotion, currency],
  );

  const hasCashFlowData = monthlySeries.some(
    (bucket) => bucket.incomeCents > 0 || bucket.expenseCents > 0,
  );
  const hasDailyData = dailySeries.some((d) => d.expenseCents > 0);

  return (
    <section className="two-col-grid" aria-label="Financial charts">
      <article className="panel-card" aria-labelledby="cashflow-chart-heading">
        <div className="panel-header">
          <div>
            <h2 className="panel-title" id="cashflow-chart-heading">
              {activeView === "daily" ? "Daily Spending" : "Monthly Cash Flow"}
            </h2>
            <p className="panel-subtitle">
              {activeView === "daily"
                ? `${periodLabel} · Daily expense trend`
                : cashFlowRangeLabel}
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

        {activeView === "daily" ? (
          !hasDailyData ? (
            <div className="empty-state">
              <strong>No daily expenses in {periodLabel}</strong>
              <p>Add an expense in this month to view the daily spending trend.</p>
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
            <p>
              Add income or expense records to visualize monthly cash flow
              trends.
            </p>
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

      <article className="panel-card" aria-labelledby="category-chart-heading">
        <div className="panel-header">
          <h2 className="panel-title" id="category-chart-heading">
            Expenses by Category
          </h2>
          <p className="panel-subtitle">{periodLabel}</p>
        </div>

        {categoryBreakdown.length === 0 ? (
          <div className="empty-state">
            <strong>No expense data for this period</strong>
            <p>
              Log an expense transaction in this month to see the category
              breakdown chart.
            </p>
          </div>
        ) : (
          <div className="category-chart-layout">
            <div className="doughnut-wrap">
              <Doughnut
                data={doughnutData}
                options={doughnutOptions}
                aria-label={`Expense breakdown by category doughnut chart for ${periodLabel}`}
              />
            </div>
            <ul
              className="breakdown-list"
              aria-label="Expense breakdown by category"
            >
              {categoryBreakdown.map((item) => (
                <li className="breakdown-item" key={item.categoryId}>
                  <span className="breakdown-label">
                    <span
                      className="swatch"
                      style={{ background: item.color }}
                      aria-hidden="true"
                    />
                    <span>{item.label}</span>
                  </span>
                  <span className="breakdown-figures">
                    <span>
                      {formatCurrency(item.totalCents, {
                        currencyCode: currency,
                      })}
                    </span>
                    <span className="breakdown-pct">{item.percentage}%</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </article>
    </section>
  );
}
