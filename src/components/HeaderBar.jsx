import {
  ArrowLeftRight,
  ChevronLeft,
  ChevronRight,
  Download,
  HelpCircle,
  LayoutDashboard,
  Moon,
  PiggyBank,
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

function getFirstName(label) {
  const clean = (label || "").trim();
  if (!clean || clean.toLowerCase() === "account") return "";
  if (clean.includes("@")) return clean.split("@")[0];
  return clean.split(/\s+/)[0];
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
  activeTab,
  onTabChange,
  alertCount = 0,
  onExportReport,
  onOpenHelp,
}) {
  const isAllTime = monthKey === null;
  const activeMonthForShift = monthKey ?? getCurrentMonthKey();
  const firstName = getFirstName(accountLabel);

  return (
    <header className="header-wrap">
      <div className="topbar-row">
        <div className="brand-group">
          <BrandLogo size={40} />
          <div className="brand-copy">
            <span className="brand-wordmark">Personal Expense Tracker</span>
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

        {activeTab && onTabChange && (
          <nav className="floating-pill-nav" aria-label="Workspace sections">
            <button
              type="button"
              className={`pill-nav-btn ${activeTab === "overview" ? "active" : ""}`}
              aria-current={activeTab === "overview" ? "page" : undefined}
              onClick={() => onTabChange("overview")}
            >
              <LayoutDashboard size={15} aria-hidden="true" />
              <span>Overview</span>
            </button>

            <button
              type="button"
              className={`pill-nav-btn ${activeTab === "automation" ? "active" : ""}`}
              aria-current={activeTab === "automation" ? "page" : undefined}
              onClick={() => onTabChange("automation")}
            >
              <PiggyBank size={15} aria-hidden="true" />
              <span>Budgets &amp; Automation</span>
              {alertCount > 0 && (
                <span
                  className="tab-badge"
                  aria-label={`${alertCount} items need attention`}
                >
                  {alertCount}
                </span>
              )}
            </button>

            <button
              type="button"
              className={`pill-nav-btn ${activeTab === "data" ? "active" : ""}`}
              aria-current={activeTab === "data" ? "page" : undefined}
              onClick={() => onTabChange("data")}
            >
              <ArrowLeftRight size={15} aria-hidden="true" />
              <span>Import &amp; Export</span>
            </button>
          </nav>
        )}

        <div className="topbar-utilities">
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

          {onOpenHelp && (
            <button
              type="button"
              className="circle-icon-btn"
              aria-label="Open help and quick guide"
              title="Help & Quick Guide"
              onClick={onOpenHelp}
            >
              <HelpCircle size={17} aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            className="circle-icon-btn"
            aria-label={
              theme === "dark" ? "Switch to light theme" : "Switch to dark theme"
            }
            onClick={onToggleTheme}
          >
            {theme === "dark" ? (
              <Sun size={17} aria-hidden="true" />
            ) : (
              <Moon size={17} aria-hidden="true" />
            )}
          </button>

          {onOpenAuth && (
            <button
              type="button"
              className={`account-pill-btn ${isSignedIn ? "signed-in" : ""}`}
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
                <UserCircle2 size={17} aria-hidden="true" />
              )}
              <span className="account-pill-label">
                {accountLabel || "Account"}
              </span>
            </button>
          )}
        </div>
      </div>

      <div className="welcome-hero-row">
        <div className="welcome-copy">
          <p className="welcome-eyebrow">
            Take control of your finances with real-time insights
          </p>
          <h1 className="welcome-heading">
            {firstName ? `Welcome Back, ${firstName}!` : "Welcome Back!"}
          </h1>
        </div>

        <div className="welcome-actions">
          <div className="month-nav" role="group" aria-label="Month navigation">
            <button
              type="button"
              className="icon-btn"
              aria-label="Previous month"
              onClick={() => onSelectMonth(shiftMonthKey(activeMonthForShift, -1))}
            >
              <ChevronLeft size={17} aria-hidden="true" />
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
              <ChevronRight size={17} aria-hidden="true" />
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

          {onExportReport && (
            <button
              type="button"
              className="cta-pill-btn"
              onClick={onExportReport}
            >
              <Download size={15} aria-hidden="true" />
              <span>Export Report</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
