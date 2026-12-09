import {
  Cloud,
  HelpCircle,
  PiggyBank,
  PlusCircle,
  Sparkles,
  X,
} from "lucide-react";

export default function QuickStartCard({
  isSignedIn,
  onLogFirstEntry,
  onOpenBudgets,
  onOpenSync,
  onOpenHelp,
  onLoadSample,
  onDismiss,
}) {
  return (
    <section
      className="quickstart-card"
      aria-labelledby="quickstart-heading"
    >
      <div className="quickstart-top">
        <div className="quickstart-title-group">
          <h2 className="quickstart-title" id="quickstart-heading">
            Quick Start
          </h2>
          {onLoadSample && (
            <button
              type="button"
              className="quickstart-sample-link"
              onClick={onLoadSample}
            >
              <Sparkles size={13} aria-hidden="true" />
              <span>Preview Sample Data</span>
            </button>
          )}
        </div>

        <div className="quickstart-header-actions">
          <button
            type="button"
            className="btn-secondary btn-compact"
            onClick={onOpenHelp}
          >
            <HelpCircle size={14} aria-hidden="true" />
            <span>Guide</span>
          </button>
          <button
            type="button"
            className="icon-btn"
            aria-label="Dismiss quick start guide"
            onClick={onDismiss}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="quickstart-steps-grid">
        <button
          type="button"
          className="quickstart-step-btn"
          onClick={onLogFirstEntry}
        >
          <span className="quickstart-step-icon" aria-hidden="true">
            <PlusCircle size={18} />
          </span>
          <span className="quickstart-step-copy">
            <strong>1. Log Entry</strong>
            <span>Income or expense</span>
          </span>
        </button>

        <button
          type="button"
          className="quickstart-step-btn"
          onClick={onOpenBudgets}
        >
          <span className="quickstart-step-icon" aria-hidden="true">
            <PiggyBank size={18} />
          </span>
          <span className="quickstart-step-copy">
            <strong>2. Set Budgets</strong>
            <span>Monthly limits &amp; alerts</span>
          </span>
        </button>

        <button
          type="button"
          className="quickstart-step-btn"
          onClick={onOpenSync}
        >
          <span className="quickstart-step-icon" aria-hidden="true">
            <Cloud size={18} />
          </span>
          <span className="quickstart-step-copy">
            <strong>{isSignedIn ? "3. Synced" : "3. Cloud Sync"}</strong>
            <span>{isSignedIn ? "Connected" : "Google or Email"}</span>
          </span>
        </button>
      </div>
    </section>
  );
}
