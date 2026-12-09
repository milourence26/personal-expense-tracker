import { useEffect } from "react";
import {
  ArrowLeftRight,
  Cloud,
  HelpCircle,
  PiggyBank,
  PlusCircle,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import BrandLogo from "./BrandLogo.jsx";

export default function HelpGuideModal({
  open,
  onClose,
  onActionLogExpense,
  onActionOpenBudgets,
  onActionOpenSync,
  onActionOpenData,
}) {
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="modal-card help-modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="help-modal-title"
      >
        <div className="auth-modal-accent" aria-hidden="true" />

        <div className="auth-modal-top">
          <div className="auth-brand-row">
            <BrandLogo size={38} />
            <div>
              <h2 className="auth-modal-title" id="help-modal-title">
                Help &amp; Quick Start Guide
              </h2>
              <p className="auth-modal-subtitle">
                Everything you need to track expenses, automate bills, and sync
                across devices
              </p>
            </div>
          </div>

          <button
            type="button"
            className="icon-btn auth-close-btn"
            aria-label="Close help guide"
            onClick={onClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="help-guide-grid">
          <article className="help-step-card">
            <div className="help-step-header">
              <span className="help-step-icon" aria-hidden="true">
                <PlusCircle size={18} />
              </span>
              <div>
                <span className="help-step-num">Step 1</span>
                <h3 className="help-step-title">Log Income &amp; Expenses</h3>
              </div>
            </div>
            <p className="help-step-desc">
              Click <strong>Log Income</strong> or <strong>Log Expense</strong>{" "}
              in the green balance card to jump straight to the entry form. As
              you type a description (like <em>&ldquo;Grab ride&rdquo;</em> or{" "}
              <em>&ldquo;Coffee&rdquo;</em>), smart category chips appear
              automatically.
            </p>
            {onActionLogExpense && (
              <button
                type="button"
                className="btn-secondary btn-compact"
                onClick={() => {
                  onClose();
                  onActionLogExpense();
                }}
              >
                Log an Expense Now
              </button>
            )}
          </article>

          <article className="help-step-card">
            <div className="help-step-header">
              <span className="help-step-icon" aria-hidden="true">
                <PiggyBank size={18} />
              </span>
              <div>
                <span className="help-step-num">Step 2</span>
                <h3 className="help-step-title">Budgets &amp; Recurring Bills</h3>
              </div>
            </div>
            <p className="help-step-desc">
              Open <strong>Budgets &amp; Automation</strong> in the top pill bar
              to set monthly category limits (alerts trigger at{" "}
              <strong>80%</strong> and <strong>100%</strong>) and schedule
              monthly salary, rent, or subscriptions to post in 1 click.
            </p>
            {onActionOpenBudgets && (
              <button
                type="button"
                className="btn-secondary btn-compact"
                onClick={() => {
                  onClose();
                  onActionOpenBudgets();
                }}
              >
                Open Budgets &amp; Automation
              </button>
            )}
          </article>

          <article className="help-step-card">
            <div className="help-step-header">
              <span className="help-step-icon" aria-hidden="true">
                <Cloud size={18} />
              </span>
              <div>
                <span className="help-step-num">Step 3</span>
                <h3 className="help-step-title">Sync Across Phone &amp; Laptop</h3>
              </div>
            </div>
            <p className="help-step-desc">
              You can use the tracker right away without logging in. Whenever
              you want your records available on both phone and laptop, click{" "}
              <strong>Account</strong> and sign in with{" "}
              <strong>Google</strong> or <strong>Email</strong>.
            </p>
            {onActionOpenSync && (
              <button
                type="button"
                className="btn-secondary btn-compact"
                onClick={() => {
                  onClose();
                  onActionOpenSync();
                }}
              >
                Open Account &amp; Sync
              </button>
            )}
          </article>

          <article className="help-step-card">
            <div className="help-step-header">
              <span className="help-step-icon" aria-hidden="true">
                <ArrowLeftRight size={18} />
              </span>
              <div>
                <span className="help-step-num">Step 4</span>
                <h3 className="help-step-title">Reports, Backups &amp; Sample Data</h3>
              </div>
            </div>
            <p className="help-step-desc">
              Use <strong>Export Report</strong> for spreadsheet-ready CSVs, or
              visit <strong>Import &amp; Export</strong> for full JSON backups,
              CSV bank statement imports, or optional sample data to preview the
              charts.
            </p>
            {onActionOpenData && (
              <button
                type="button"
                className="btn-secondary btn-compact"
                onClick={() => {
                  onClose();
                  onActionOpenData();
                }}
              >
                Open Import &amp; Export
              </button>
            )}
          </article>
        </div>

        <div className="help-tips-bar">
          <div className="help-tip-item">
            <Sparkles size={15} aria-hidden="true" />
            <span>
              <strong>Tip:</strong> Switch display currency (<code>PHP</code>,{" "}
              <code>USD</code>, <code>EUR</code>, <code>GBP</code>,{" "}
              <code>JPY</code>) or toggle Dark Mode anytime from the top-right
              controls.
            </span>
          </div>
          <div className="help-tip-item">
            <HelpCircle size={15} aria-hidden="true" />
            <span>
              <strong>Safe deletes:</strong> Deleting any record or clearing data
              always asks for a second confirmation click first.
            </span>
          </div>
        </div>

        <footer className="auth-trust-footer">
          <ShieldCheck size={14} aria-hidden="true" />
          <span>Press Esc anytime to close dialogs · Private per-user workspace</span>
        </footer>
      </div>
    </div>
  );
}
