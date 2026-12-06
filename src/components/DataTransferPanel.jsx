import { useState } from "react";
import { Download, FileSpreadsheet, Upload } from "lucide-react";
import {
  exportTransactionsToCsv,
  parseTransactionsCsv,
} from "../domain/csv.js";

const SAMPLE_TEMPLATE = [
  "date,type,amount,categoryId,wallet,description,note",
  "2026-12-06,expense,245.50,food,Cash,Coffee and pastry,Morning break",
  "2026-12-06,income,15000.00,freelance,Bank,UI design milestone,Client invoice",
].join("\n");

function downloadCsvFile(filename, content) {
  const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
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
  periodLabel,
  onImportRows,
}) {
  const [preview, setPreview] = useState(null);
  const [importing, setImporting] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");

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

  return (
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
              downloadCsvFile(
                `expenses-${periodLabel.toLowerCase().replace(/\s+/g, "-")}.csv`,
                exportTransactionsToCsv(visibleTransactions),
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
              downloadCsvFile(
                "expenses-all-time.csv",
                exportTransactionsToCsv(allTransactions),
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
              downloadCsvFile("expense-import-template.csv", SAMPLE_TEMPLATE)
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
  );
}
