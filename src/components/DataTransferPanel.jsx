import { useState } from "react";
import {
  Database,
  Download,
  FileSpreadsheet,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import {
  exportTransactionsToCsv,
  parseTransactionsCsv,
} from "../domain/csv.js";

const SAMPLE_TEMPLATE = [
  "date,type,amount,categoryId,wallet,description,note",
  "2026-12-06,expense,245.50,food,Cash,Coffee and pastry,Morning break",
  "2026-12-06,income,15000.00,freelance,Bank,UI design milestone,Client invoice",
].join("\n");

function downloadFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export default function DataTransferPanel({
  visibleTransactions,
  allTransactions,
  budgets = {},
  rules = [],
  periodLabel,
  samplePreviewActive = false,
  onImportRows,
  onRestoreBackup,
  onClearAll,
  onLoadSampleData,
  onExitSamplePreview,
}) {
  const [preview, setPreview] = useState(null);
  const [importing, setImporting] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [backupMessage, setBackupMessage] = useState("");
  const [backupError, setBackupError] = useState("");
  const [confirmClear, setConfirmClear] = useState(false);
  const [busyWorkspace, setBusyWorkspace] = useState(false);

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];
    setStatusMessage("");
    if (!file) {
      setPreview(null);
      return;
    }
    const text = await file.text();
    const parsed = parseTransactionsCsv(text);
    setPreview({ filename: file.name, ...parsed });
  };

  const handleConfirmImport = async () => {
    if (!preview || preview.validRows.length === 0) return;
    setImporting(true);
    try {
      await onImportRows(preview.validRows);
      setStatusMessage(
        `Imported ${preview.validRows.length} transactions from ${preview.filename}.`,
      );
      setPreview(null);
    } finally {
      setImporting(false);
    }
  };

  const handleExportJsonBackup = () => {
    const payload = {
      version: 2,
      exportedAt: new Date().toISOString(),
      transactions: allTransactions,
      budgets,
      recurringRules: rules,
    };
    downloadFile(
      "personal-expense-tracker-backup.json",
      JSON.stringify(payload, null, 2),
      "application/json;charset=utf-8;",
    );
    setBackupError("");
    setBackupMessage("Downloaded full JSON backup.");
  };

  const handleRestoreJsonFile = async (event) => {
    const file = event.target.files?.[0];
    setBackupError("");
    setBackupMessage("");
    if (!file || !onRestoreBackup) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.transactions)) {
        setBackupError("Invalid backup file. Expected a JSON backup exported from this app.");
        return;
      }
      setBusyWorkspace(true);
      await onRestoreBackup({
        transactions: parsed.transactions,
        budgets: parsed.budgets ?? {},
        recurringRules: Array.isArray(parsed.recurringRules)
          ? parsed.recurringRules
          : [],
      });
      setBackupMessage(
        `Restored ${parsed.transactions.length} transactions from ${file.name}.`,
      );
    } catch {
      setBackupError("Could not read backup JSON file.");
    } finally {
      setBusyWorkspace(false);
      event.target.value = "";
    }
  };

  const handleClearAllClick = async () => {
    if (!onClearAll) return;
    setBusyWorkspace(true);
    setBackupError("");
    try {
      await onClearAll();
      setConfirmClear(false);
      setBackupMessage("Cleared all transactions, budgets, and recurring rules.");
    } finally {
      setBusyWorkspace(false);
    }
  };

  const handleLoadSampleClick = async () => {
    if (!onLoadSampleData) return;
    setBusyWorkspace(true);
    setBackupError("");
    try {
      await onLoadSampleData();
      setBackupMessage("Loaded optional sample data for preview.");
    } finally {
      setBusyWorkspace(false);
    }
  };

  return (
    <div className="data-tab-stack">
      <section className="two-col-grid" aria-label="Import and export data">
        <article className="panel-card" aria-labelledby="export-heading">
          <div className="panel-header">
            <div>
              <h2 className="panel-title" id="export-heading">
                Export CSV Backup
              </h2>
              <p className="panel-subtitle">
                Formula-safe spreadsheet export for reports and backups
              </p>
            </div>
          </div>

          <div className="stack-actions">
            <button
              type="button"
              className="btn-primary"
              disabled={visibleTransactions.length === 0}
              onClick={() =>
                downloadFile(
                  `expenses-${periodLabel.toLowerCase().replace(/\s+/g, "-")}.csv`,
                  exportTransactionsToCsv(visibleTransactions),
                  "text/csv;charset=utf-8;",
                )
              }
            >
              <Download size={16} aria-hidden="true" />
              Export {periodLabel} ({visibleTransactions.length} records)
            </button>

            <button
              type="button"
              className="btn-secondary"
              disabled={allTransactions.length === 0}
              onClick={() =>
                downloadFile(
                  "expenses-all-time.csv",
                  exportTransactionsToCsv(allTransactions),
                  "text/csv;charset=utf-8;",
                )
              }
            >
              <FileSpreadsheet size={16} aria-hidden="true" />
              Export All Time ({allTransactions.length} records)
            </button>
          </div>
        </article>

        <article className="panel-card" aria-labelledby="import-heading">
          <div className="panel-header">
            <div>
              <h2 className="panel-title" id="import-heading">
                Import CSV Statement
              </h2>
              <p className="panel-subtitle">
                Validates every row before adding to your records
              </p>
            </div>
            <button
              type="button"
              className="btn-secondary"
              onClick={() =>
                downloadFile(
                  "expense-import-template.csv",
                  SAMPLE_TEMPLATE,
                  "text/csv;charset=utf-8;",
                )
              }
            >
              Sample CSV
            </button>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="csv-upload-input">
              Choose a CSV file
            </label>
            <input
              id="csv-upload-input"
              type="file"
              accept=".csv,text/csv"
              className="field-input"
              onChange={handleFileChange}
            />
            <p className="panel-subtitle">
              Expected columns:{" "}
              <code>date,type,amount,categoryId,wallet,description,note</code>
            </p>
          </div>

          {preview && (
            <div className="import-preview" role="status">
              <p>
                <strong>{preview.filename}:</strong> {preview.validRows.length}{" "}
                valid rows ready, {preview.invalidRows.length} invalid rows
                skipped.
              </p>
              {preview.validRows.length > 0 && (
                <button
                  type="button"
                  className="btn-primary"
                  disabled={importing}
                  onClick={handleConfirmImport}
                >
                  <Upload size={15} aria-hidden="true" />
                  {importing
                    ? "Importing..."
                    : `Import ${preview.validRows.length} Transactions`}
                </button>
              )}
            </div>
          )}

          {statusMessage && (
            <p className="import-success" role="status">
              {statusMessage}
            </p>
          )}
        </article>
      </section>

      <section
        className="panel-card"
        aria-labelledby="workspace-tools-heading"
      >
        <div className="panel-header">
          <div>
            <h2 className="panel-title" id="workspace-tools-heading">
              Workspace Backup &amp; Management
            </h2>
            <p className="panel-subtitle">
              Back up all transactions, budgets, and recurring rules as JSON, or
              reset your workspace
            </p>
          </div>
        </div>

        <div className="workspace-tools-grid">
          <button
            type="button"
            className="btn-secondary"
            disabled={busyWorkspace}
            onClick={handleExportJsonBackup}
          >
            <Database size={15} aria-hidden="true" />
            Export Full Backup (JSON)
          </button>

          {onRestoreBackup && (
            <label className="btn-secondary file-trigger-btn">
              <Upload size={15} aria-hidden="true" />
              <span>Restore Backup (JSON)</span>
              <input
                type="file"
                accept=".json,application/json"
                className="sr-only"
                disabled={busyWorkspace}
                onChange={handleRestoreJsonFile}
              />
            </label>
          )}

          {samplePreviewActive && onExitSamplePreview ? (
            <button
              type="button"
              className="btn-primary btn-compact"
              disabled={busyWorkspace}
              onClick={() => {
                onExitSamplePreview();
                setBackupMessage("Returned to your real workspace data.");
              }}
            >
              <RotateCcw size={15} aria-hidden="true" />
              Back to Real Data
            </button>
          ) : (
            onLoadSampleData && (
              <button
                type="button"
                className="btn-secondary"
                disabled={busyWorkspace}
                onClick={handleLoadSampleClick}
              >
                <Sparkles size={15} aria-hidden="true" />
                Load Sample Data
              </button>
            )
          )}

          {onClearAll && !confirmClear && (
            <button
              type="button"
              className="btn-secondary"
              disabled={busyWorkspace}
              onClick={() => setConfirmClear(true)}
            >
              <Trash2 size={15} aria-hidden="true" />
              Clear All Data
            </button>
          )}

          {onClearAll && confirmClear && (
            <div className="confirm-inline-group">
              <button
                type="button"
                className="btn-danger-sm"
                disabled={busyWorkspace}
                onClick={handleClearAllClick}
              >
                Confirm Clear All
              </button>
              <button
                type="button"
                className="btn-secondary"
                disabled={busyWorkspace}
                onClick={() => setConfirmClear(false)}
              >
                Cancel
              </button>
            </div>
          )}
        </div>

        {backupError && (
          <div className="error-summary" role="alert" style={{ marginTop: "var(--space-3)" }}>
            <p className="error-summary-title">{backupError}</p>
          </div>
        )}

        {backupMessage && (
          <p className="import-success" role="status">
            {backupMessage}
          </p>
        )}
      </section>
    </div>
  );
}
