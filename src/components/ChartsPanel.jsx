import { useMemo } from "react";
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip,
} from "chart.js";
import { Bar, Doughnut } from "react-chartjs-2";
import { formatCurrency } from "../config/currency.js";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Tooltip,
  Legend,
);

export default function ChartsPanel({
  monthlySeries,
  categoryBreakdown,
  theme,
  periodLabel,
}) {
  const isDark = theme === "dark";
  const prefersReducedMotion =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const textColor = isDark ? "#CBD5E1" : "#334155";
  const gridColor = isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(15, 23, 42, 0.08)";
  const incomeColor = isDark ? "#34D399" : "#059669";
  const expenseColor = isDark ? "#F87171" : "#DC2626";
  const cashFlowRangeLabel =
    monthlySeries.length >= 2
      ? `${monthlySeries[0].label} – ${monthlySeries[monthlySeries.length - 1].label} · Income vs. expenses`
      : "6-month income vs. expenses";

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
              `${ctx.dataset.label}: ${formatCurrency(Math.round((ctx.parsed.y ?? 0) * 100))}`,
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
            callback: (val) => formatCurrency(Math.round(Number(val) * 100)),
          },
          grid: { color: gridColor },
        },
      },
    }),
    [textColor, gridColor, prefersReducedMotion],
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
              `${ctx.label}: ${formatCurrency(Math.round((ctx.parsed ?? 0) * 100))}`,
          },
        },
      },
    }),
    [prefersReducedMotion],
  );

  const hasCashFlowData = monthlySeries.some(
    (bucket) => bucket.incomeCents > 0 || bucket.expenseCents > 0,
  );

  return (
    <section className="two-col-grid" aria-label="Financial charts">
      <article className="panel-card" aria-labelledby="cashflow-chart-heading">
        <div className="panel-header">
          <h2 className="panel-title" id="cashflow-chart-heading">
            Monthly Cash Flow
          </h2>
          <p className="panel-subtitle">{cashFlowRangeLabel}</p>
        </div>

        {!hasCashFlowData ? (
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
            <table
              className="sr-only"
              aria-label="Monthly cash flow summary"
            >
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
                    <td>{formatCurrency(bucket.incomeCents)}</td>
                    <td>{formatCurrency(bucket.expenseCents)}</td>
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
                    <span>{formatCurrency(item.totalCents)}</span>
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
