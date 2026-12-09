import {
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  HelpCircle,
  Moon,
  RotateCcw,
  Sun,
  UserCircle2,
} from "lucide-react";
import BrandLogo from "./BrandLogo.jsx";
import ModernSelect from "./ModernSelect.jsx";
import { SUPPORTED_CURRENCIES } from "../config/currency.js";
import {
  formatMonthLabel,
  getCurrentMonthKey,
  shiftMonthKey,
} from "../domain/analytics.js";

const CURRENCY_OPTIONS = SUPPORTED_CURRENCIES.map((item) => ({
  value: item.code,
  label: item.label,
}));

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

const TAB_TITLES = {
  overview: "Dashboard",
  automation: "Budgets & Automation",
  data: "Import & Export",
};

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
  activeTab = "overview",
  onExportReport,
  onOpenHelp,
  hasSidebar = false,
  samplePreviewActive = false,
  onEnterSamplePreview,
  onExitSamplePreview,
}) {
  const isAllTime = monthKey === null;
  const activeMonthForShift = monthKey ?? getCurrentMonthKey();
  const firstName = getFirstName(accountLabel);
  const pageTitle =
    activeTab === "overview" && firstName
      ? `Welcome Back, ${firstName}`
      : (TAB_TITLES[activeTab] ?? "Dashboard");

  return (
    <header className="header-wrap">
      <div className="shell-topbar">
        <div
          className={`brand-group topbar-brand-slot ${hasSidebar ? "mobile-only-brand" : ""}`}
        >
          <BrandLogo size={34} />
          <div className="brand-copy">
            <span className="brand-wordmark">
              {hasSidebar ? "Expense Tracker" : "Personal Expense Tracker"}
            </span>
            {!hasSidebar && (
              <p className="brand-subtitle">
                <span
                  className={`status-dot ${mode === "firebase" ? "firebase" : "local"}`}
                  aria-hidden="true"
                />
                {mode === "firebase"
                  ? "Firebase Cloud Synced"
                  : "Saved on This Device"}
              </p>
            )}
          </div>
        </div>

        <h1 className="shell-page-title topbar-title-slot">{pageTitle}</h1>

        <div className="topbar-period-group">
          <div className="month-nav" role="group" aria-label="Month navigation">
            <button
              type="button"
              className="icon-btn"
              aria-label="Previous month"
              onClick={() => onSelectMonth(shiftMonthKey(activeMonthForShift, -1))}
            >
              <ChevronLeft size={16} aria-hidden="true" />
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
              <ChevronRight size={16} aria-hidden="true" />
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
            <ModernSelect
              id="display-currency-select"
              ariaLabel="Display currency"
              value={currency}
              options={CURRENCY_OPTIONS}
              onChange={onCurrencyChange}
              variant="pill"
              align="right"
            />
          )}
        </div>

        <div className="topbar-utility-group">
          {hasSidebar && (onEnterSamplePreview || onExitSamplePreview) && (
            <button
              type="button"
              className={`circle-icon-btn mobile-only-sample-btn ${samplePreviewActive ? "sample-active" : ""}`}
              aria-label={
                samplePreviewActive
                  ? "Exit sample preview mode"
                  : "Preview with sample data"
              }
              title={
                samplePreviewActive
                  ? "Back to Real Data"
                  : "Preview with Sample Data"
              }
              onClick={
                samplePreviewActive
                  ? onExitSamplePreview
                  : onEnterSamplePreview
              }
            >
              {samplePreviewActive ? (
                <RotateCcw size={16} aria-hidden="true" />
              ) : (
                <Eye size={16} aria-hidden="true" />
              )}
            </button>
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

          {onExportReport && (
            <button
              type="button"
              className="circle-icon-btn topbar-export-btn"
              aria-label="Export CSV report"
              title="Export Report"
              onClick={onExportReport}
            >
              <Download size={16} aria-hidden="true" />
            </button>
          )}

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
    </header>
  );
}
