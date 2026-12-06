import { centsToInputString } from "./money.js";
import { validateTransactionInput } from "./validation.js";

const CSV_HEADERS = [
  "date",
  "type",
  "amount",
  "categoryId",
  "wallet",
  "description",
  "note",
];

const FORMULA_PREFIX = /^[=+\-@\t\r]/;

function escapeCsvField(rawValue) {
  let str = String(rawValue ?? "");
  if (FORMULA_PREFIX.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportTransactionsToCsv(transactions = []) {
  const lines = [CSV_HEADERS.join(",")];
  for (const tx of transactions) {
    const row = [
      tx.date ?? "",
      tx.type ?? "",
      centsToInputString(tx.amountCents),
      tx.categoryId ?? "",
      tx.wallet ?? "Cash",
      tx.description ?? "",
      tx.note ?? "",
    ];
    lines.push(row.map(escapeCsvField).join(","));
  }
  return lines.join("\n");
}

function parseCsvLine(line) {
  const fields = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      fields.push(current);
      current = "";
    } else {
      current += ch;
    }
  }
  fields.push(current);
  return fields;
}

export function parseTransactionsCsv(csvText) {
  const normalized = String(csvText ?? "").replace(/\r\n/g, "\n").trim();
  if (!normalized) {
    return { validRows: [], invalidRows: [] };
  }

  const lines = normalized.split("\n").filter((line) => line.trim().length > 0);
  if (lines.length < 2) {
    return { validRows: [], invalidRows: [] };
  }

  const headerFields = parseCsvLine(lines[0]).map((h) => h.trim().toLowerCase());
  const idx = {
    date: headerFields.indexOf("date"),
    type: headerFields.indexOf("type"),
    amount: headerFields.indexOf("amount"),
    categoryId:
      headerFields.indexOf("categoryid") !== -1
        ? headerFields.indexOf("categoryid")
        : headerFields.indexOf("category"),
    wallet: headerFields.indexOf("wallet"),
    description: headerFields.indexOf("description"),
    note: headerFields.indexOf("note"),
  };

  const validRows = [];
  const invalidRows = [];

  for (let i = 1; i < lines.length; i += 1) {
    const cols = parseCsvLine(lines[i]);
    const raw = {
      date: idx.date >= 0 ? cols[idx.date] : "",
      type: idx.type >= 0 ? (cols[idx.type] ?? "").trim().toLowerCase() : "",
      amount: idx.amount >= 0 ? cols[idx.amount] : "",
      categoryId:
        idx.categoryId >= 0 ? (cols[idx.categoryId] ?? "").trim().toLowerCase() : "",
      wallet: idx.wallet >= 0 ? (cols[idx.wallet] ?? "").trim() : "Cash",
      description: idx.description >= 0 ? cols[idx.description] : "",
      note: idx.note >= 0 ? cols[idx.note] : "",
    };

    const validation = validateTransactionInput(raw);
    if (validation.valid) {
      validRows.push(validation.normalized);
    } else {
      invalidRows.push({
        rowNumber: i + 1,
        errors: Object.values(validation.errors),
      });
    }
  }

  return { validRows, invalidRows };
}
