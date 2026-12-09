import {
  ChevronLeft,
  ChevronRight,
  Moon,
  Sun,
  UserCircle2,
} from "lucide-react";
import BrandLogo from "./BrandLogo.jsx";
import { SUPPORTED_CURRENCIES } from "../config/currency.js";
import {
  formatMonthLabel,
  getCurrentMonthKey,
  shiftMonthKey,
} from "../domain/analytics.js";

function getInitial(label) {
  const clean = (label || "").trim();
  return clean ? clean[0].toUpperCase() : "U";
}

export default function HeaderBar({
  monthKey,
  onSelectMonth,
  mode,
  theme,
  onToggleTheme,
  currency,
  onCurrencyChange,
  accountLabel,
  accountPhotoUrl,
  isSignedIn = false,
  onOpenAuth,
}) {
  const isAllTime = monthKey === null;
  const activeMonthForShift = monthKey ?? getCurrentMonthKey();

  return (
    <header className="header-wrap">
      <div className="header-bar">
        <div className="brand-group">
          <BrandLogo size={44} />
          <div>
            <h1 className="brand-title">Personal Expense Tracker</h1>
            <p className="brand-subtitle">
              <span
                className={`status-dot ${mode === "firebase" ? "firebase" : "local"}`}
                aria-hidden="true"
              />
              {mode === "firebase"
                ? "Firebase Cloud Synced"
                : "Saved on This Device"}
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

          {currency && onCurrencyChange && (
            <label className="currency-select-wrap">
              <span className="sr-only">Display currency</span>
              <select
                aria-label="Display currency"
                className="currency-select"
                value={currency}
                onChange={(e) => onCurrencyChange(e.target.value)}
              >
                {SUPPORTED_CURRENCIES.map((item) => (
                  <option key={item.code} value={item.code}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
          )}

          {onOpenAuth && (
            <button
              type="button"
              className={`pill-btn account-pill ${isSignedIn ? "signed-in" : ""}`}
              onClick={onOpenAuth}
            >
              {isSignedIn ? (
                accountPhotoUrl ? (
                  <img
                    src={accountPhotoUrl}
                    alt=""
                    className="header-avatar-img"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <span className="header-avatar-chip" aria-hidden="true">
                    {getInitial(accountLabel)}
                  </span>
                )
              ) : (
                <UserCircle2 size={16} aria-hidden="true" />
              )}
              <span className="account-pill-label">
                {accountLabel || "Account"}
              </span>
            </button>
          )}

          <button
            type="button"
            className="icon-btn theme-toggle-btn"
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
    </header>
  );
}
