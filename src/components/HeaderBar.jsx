import {
  ChevronLeft,
  ChevronRight,
  Moon,
  RotateCcw,
  Sun,
  Wallet,
} from "lucide-react";
import {
  formatMonthLabel,
  getCurrentMonthKey,
  shiftMonthKey,
} from "../domain/analytics.js";

export default function HeaderBar({
  monthKey,
  onSelectMonth,
  mode,
  onResetDemo,
  theme,
  onToggleTheme,
}) {
  const isAllTime = monthKey === null;
  const activeMonthForShift = monthKey ?? getCurrentMonthKey();

  return (
    <header className="header-wrap">
      <div className="header-bar">
        <div className="brand-group">
          <span className="brand-icon" aria-hidden="true">
            <Wallet size={22} />
          </span>
          <div>
            <h1 className="brand-title">Personal Expense Tracker</h1>
            <p className="brand-subtitle">
              <span
                className={`status-dot ${mode === "firebase" ? "firebase" : "demo"}`}
                aria-hidden="true"
              />
              {mode === "firebase" ? "Firebase Synced" : "Local Demo Storage"}
            </p>
          </div>
        </div>

        <div className="header-controls">
          <div className="month-nav" role="group" aria-label="Month navigation">
            <button
              type="button"
              className="icon-btn"
              aria-label="Previous month"
              onClick={() => onSelectMonth(shiftMonthKey(activeMonthForShift, -1))}
            >
              <ChevronLeft size={18} aria-hidden="true" />
            </button>
            <span className="month-label">
              {isAllTime ? "All Time" : formatMonthLabel(monthKey)}
            </span>
            <button
              type="button"
              className="icon-btn"
              aria-label="Next month"
              onClick={() => onSelectMonth(shiftMonthKey(activeMonthForShift, 1))}
            >
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            className={`pill-btn ${isAllTime ? "active" : ""}`}
            aria-pressed={isAllTime}
            onClick={() =>
              onSelectMonth(isAllTime ? getCurrentMonthKey() : null)
            }
          >
            All Time
          </button>

          <button
            type="button"
            className="icon-btn"
            aria-label={
              theme === "dark" ? "Switch to light theme" : "Switch to dark theme"
            }
            onClick={onToggleTheme}
          >
            {theme === "dark" ? (
              <Sun size={18} aria-hidden="true" />
            ) : (
              <Moon size={18} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mode === "demo" && (
        <div className="demo-banner" role="status">
          <p className="demo-banner-text">
            <strong>Demo Mode:</strong> Records are saved in your browser. Add
            Firebase credentials in <code>.env.local</code> to sync live with
            Firestore.
          </p>
          {onResetDemo && (
            <button
              type="button"
              className="btn-secondary"
              onClick={onResetDemo}
            >
              <RotateCcw size={14} aria-hidden="true" />
              Reset Demo Data
            </button>
          )}
        </div>
      )}
    </header>
  );
}
