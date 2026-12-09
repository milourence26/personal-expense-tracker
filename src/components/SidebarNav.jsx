import {
  ArrowLeftRight,
  Eye,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  PiggyBank,
  RotateCcw,
  UserCircle2,
} from "lucide-react";
import BrandLogo from "./BrandLogo.jsx";

export default function SidebarNav({
  mode,
  activeTab,
  onTabChange,
  alertCount = 0,
  samplePreviewActive = false,
  onEnterSamplePreview,
  onExitSamplePreview,
  onOpenHelp,
  accountLabel,
  isSignedIn = false,
  onOpenAuth,
  onLogout,
}) {
  return (
    <aside className="app-sidebar custom-scroll" aria-label="Primary sidebar">
      <div className="sidebar-brand">
        <BrandLogo size={36} />
        <div className="brand-copy">
          <span className="brand-wordmark">Expense Tracker</span>
          <p className="brand-subtitle">
            <span
              className={`status-dot ${mode === "firebase" ? "firebase" : "local"}`}
              aria-hidden="true"
            />
            {mode === "firebase" ? "Firebase Cloud Synced" : "Saved on This Device"}
          </p>
        </div>
      </div>

      <div className="sidebar-group">
        <span className="sidebar-section-label">Main Menu</span>
        <nav className="sidebar-nav" aria-label="Workspace sections">
          <button
            type="button"
            className={`sidebar-nav-btn ${activeTab === "overview" ? "active" : ""}`}
            aria-current={activeTab === "overview" ? "page" : undefined}
            onClick={() => onTabChange("overview")}
          >
            <LayoutDashboard size={17} aria-hidden="true" />
            <span>Overview</span>
          </button>

          <button
            type="button"
            className={`sidebar-nav-btn ${activeTab === "automation" ? "active" : ""}`}
            aria-current={activeTab === "automation" ? "page" : undefined}
            onClick={() => onTabChange("automation")}
          >
            <PiggyBank size={17} aria-hidden="true" />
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
            className={`sidebar-nav-btn ${activeTab === "data" ? "active" : ""}`}
            aria-current={activeTab === "data" ? "page" : undefined}
            onClick={() => onTabChange("data")}
          >
            <ArrowLeftRight size={17} aria-hidden="true" />
            <span>Import &amp; Export</span>
          </button>
        </nav>
      </div>

      <div className="sidebar-group">
        <span className="sidebar-section-label">Tools</span>
        <div className="sidebar-nav">
          {samplePreviewActive ? (
            <button
              type="button"
              className="sidebar-nav-btn sidebar-preview-active"
              onClick={onExitSamplePreview}
            >
              <RotateCcw size={17} aria-hidden="true" />
              <span>Exit Sample Preview</span>
            </button>
          ) : (
            <button
              type="button"
              className="sidebar-nav-btn"
              onClick={onEnterSamplePreview}
            >
              <Eye size={17} aria-hidden="true" />
              <span>Sample Preview</span>
            </button>
          )}

          <button
            type="button"
            className="sidebar-nav-btn"
            onClick={onOpenHelp}
          >
            <HelpCircle size={17} aria-hidden="true" />
            <span>Help Guide</span>
          </button>
        </div>
      </div>

      <div className="sidebar-footer">
        {isSignedIn && onLogout ? (
          <button
            type="button"
            className="sidebar-nav-btn sidebar-signout-btn"
            onClick={onLogout}
          >
            <LogOut size={17} aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        ) : (
          <button
            type="button"
            className="sidebar-nav-btn"
            onClick={onOpenAuth}
          >
            <UserCircle2 size={17} aria-hidden="true" />
            <span>Sign In &amp; Sync</span>
          </button>
        )}
      </div>
    </aside>
  );
}
