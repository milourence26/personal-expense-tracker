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
          <span className="quickstart-badge">New Workspace</span>
          <h2 className="quickstart-title" id="quickstart-heading">
            Quick Start — Set up your tracker in 3 simple steps
          </h2>
        </div>

        <div className="quickstart-header-actions">
          <button
            type="button"
            className="btn-secondary btn-compact"
            onClick={onOpenHelp}
          >
            <HelpCircle size={14} aria-hidden="true" />
            <span>Full Guide</span>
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
            <strong>1. Log your first entry</strong>
            <span>Add an income or expense to light up your charts</span>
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
            <strong>2. Set a monthly budget</strong>
            <span>Get automatic warnings at 80% and 100% spend</span>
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
            <strong>
              {isSignedIn ? "3. Cloud Sync connected" : "3. Sign in for Cloud Sync"}
            </strong>
            <span>
              {isSignedIn
                ? "Your records sync across phone and laptop"
                : "Optional Google or Email login for multi-device sync"}
            </span>
          </span>
        </button>
      </div>

      {onLoadSample && (
        <div className="quickstart-footer">
          <span>Just exploring from my portfolio?</span>
          <button
            type="button"
            className="quickstart-sample-link"
            onClick={onLoadSample}
          >
            <Sparkles size={14} aria-hidden="true" />
            <span>Preview with sample data</span>
          </button>
        </div>
      )}
    </section>
  );
}
