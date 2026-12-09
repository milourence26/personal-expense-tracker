import { useEffect, useMemo, useRef, useState } from "react";
import { Sparkles } from "lucide-react";
import {
  WALLETS,
  getCategoriesByType,
  getCategoryById,
  getDefaultCategoryId,
} from "../domain/categories.js";
import { suggestCategory } from "../domain/autoCategorize.js";
import { centsToInputString } from "../domain/money.js";
import { validateTransactionInput } from "../domain/validation.js";

const FIELD_IDS = {
  amount: "tx-amount",
  categoryId: "tx-category",
  date: "tx-date",
  description: "tx-description",
  note: "tx-note",
};

function createInitialForm(editingTransaction, defaultDate, initialType = "expense") {
  if (editingTransaction) {
    return {
      type: editingTransaction.type,
      amount: centsToInputString(editingTransaction.amountCents),
      categoryId: editingTransaction.categoryId,
      wallet: editingTransaction.wallet ?? "",
      date: editingTransaction.date,
      description: editingTransaction.description ?? "",
      note: editingTransaction.note ?? "",
    };
  }
  const safeType = initialType === "income" ? "income" : "expense";
  return {
    type: safeType,
    amount: "",
    categoryId: getDefaultCategoryId(safeType),
    wallet: "",
    date: defaultDate,
    description: "",
    note: "",
  };
}

export default function TransactionForm({
  editingTransaction,
  defaultDate,
  onSubmit,
  onCancelEdit,
  initialType = "expense",
  embedded = false,
  autoFocusAmount = false,
  quickActionRequest,
}) {
  const [form, setForm] = useState(() =>
    createInitialForm(editingTransaction, defaultDate, initialType),
  );
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorTriggerCount, setErrorTriggerCount] = useState(0);
  const [submitErrorCount, setSubmitErrorCount] = useState(0);
  const sectionRef = useRef(null);
  const amountInputRef = useRef(null);
  const errorSummaryRef = useRef(null);
  const submitErrorRef = useRef(null);
  const prevEditingRef = useRef(editingTransaction);

  useEffect(() => {
    if (autoFocusAmount && amountInputRef.current) {
      amountInputRef.current.focus();
    }
  }, [autoFocusAmount]);

  useEffect(() => {
    if (prevEditingRef.current !== editingTransaction) {
      prevEditingRef.current = editingTransaction;
      setForm(createInitialForm(editingTransaction, defaultDate, initialType));
      setErrors({});
      setSubmitError("");
      if (editingTransaction) {
        sectionRef.current?.scrollIntoView?.({
          behavior: "smooth",
          block: "nearest",
        });
        amountInputRef.current?.focus();
      }
    }
  }, [editingTransaction, defaultDate, initialType]);

  useEffect(() => {
    if (editingTransaction) return;
    setForm((prev) => {
      const isUntouched =
        prev.amount === "" && prev.description === "" && prev.note === "";
      if (!isUntouched || prev.date === defaultDate) return prev;
      return { ...prev, date: defaultDate };
    });
  }, [defaultDate, editingTransaction]);

  useEffect(() => {
    if (!quickActionRequest?.nonce || editingTransaction) return;
    const targetType =
      quickActionRequest.type === "income" ? "income" : "expense";
    setForm((prev) => ({
      ...prev,
      type: targetType,
      categoryId: getDefaultCategoryId(targetType),
    }));
    sectionRef.current?.scrollIntoView?.({
      behavior: "smooth",
      block: "nearest",
    });
    amountInputRef.current?.focus();
  }, [quickActionRequest, editingTransaction]);

  useEffect(() => {
    if (errorTriggerCount > 0 && errorSummaryRef.current) {
      errorSummaryRef.current.focus();
    }
  }, [errorTriggerCount]);

  useEffect(() => {
    if (submitErrorCount > 0 && submitErrorRef.current) {
      submitErrorRef.current.focus();
    }
  }, [submitErrorCount]);

  const categories = getCategoriesByType(form.type);
  const isEditing = Boolean(editingTransaction);

  const suggestedCategoryId = useMemo(() => {
    const suggestion = suggestCategory(form.description, form.type);
    if (!suggestion || suggestion === form.categoryId) return null;
    return suggestion;
  }, [form.description, form.type, form.categoryId]);

  const suggestedCategory = suggestedCategoryId
    ? getCategoryById(suggestedCategoryId)
    : null;

  const handleTypeChange = (nextType) => {
    if (nextType === form.type) return;
    setForm((prev) => ({
      ...prev,
      type: nextType,
      categoryId: getDefaultCategoryId(nextType),
    }));
    setErrors((prev) => {
      if (!prev.categoryId) return prev;
      const copy = { ...prev };
      delete copy.categoryId;
      return copy;
    });
  };

  const handleFieldChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy[field];
        return copy;
      });
    }
    if (submitError) {
      setSubmitError("");
    }
  };

  const handleFieldBlur = (field) => {
    const rawValue = String(form[field] ?? "");
    if (rawValue.trim() === "") return;
    const result = validateTransactionInput(form);
    if (result.errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: result.errors[field] }));
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitError("");

    const result = validateTransactionInput(form);
    if (!result.valid) {
      setErrors(result.errors);
      setErrorTriggerCount((c) => c + 1);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      await onSubmit(result.normalized);
      if (!isEditing) {
        setForm({
          type: form.type,
          amount: "",
          categoryId: getDefaultCategoryId(form.type),
          wallet: form.wallet,
          date: form.date,
          description: "",
          note: "",
        });
      }
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Could not save transaction.",
      );
      setSubmitErrorCount((c) => c + 1);
    } finally {
      setSubmitting(false);
    }
  };

  const errorEntries = Object.entries(errors);

  const handleErrorLinkClick = (event, targetId) => {
    const el = document.getElementById(targetId);
    if (el) {
      event.preventDefault();
      el.focus();
    }
  };

  return (
    <section
      ref={sectionRef}
      className={embedded ? "tx-form-embedded" : "panel-card"}
      aria-labelledby="tx-form-heading"
    >
      <div className="panel-header">
        <h2 className="panel-title" id="tx-form-heading">
          {isEditing ? "Edit Transaction" : "Add Transaction"}
        </h2>
      </div>

      <form className="tx-form" onSubmit={handleSubmit} noValidate>
        {errorEntries.length > 0 && (
          <div
            ref={errorSummaryRef}
            className="error-summary"
            role="alert"
            tabIndex={-1}
            aria-labelledby="tx-error-summary-title"
          >
            <h3 className="error-summary-title" id="tx-error-summary-title">
              Please fix the highlighted fields:
            </h3>
            <ul className="error-summary-list">
              {errorEntries.map(([field, message]) => {
                const targetId = FIELD_IDS[field] ?? "tx-form-heading";
                return (
                  <li key={field}>
                    <a
                      href={`#${targetId}`}
                      onClick={(event) => handleErrorLinkClick(event, targetId)}
                    >
                      {message}
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {submitError && (
          <div
            ref={submitErrorRef}
            className="error-summary"
            role="alert"
            tabIndex={-1}
          >
            <p className="error-summary-title">{submitError}</p>
          </div>
        )}

        <div className="type-toggle" role="group" aria-label="Transaction type">
          <button
            type="button"
            className={`type-btn ${form.type === "expense" ? "active-expense" : ""}`}
            aria-pressed={form.type === "expense"}
            onClick={() => handleTypeChange("expense")}
          >
            Expense
          </button>
          <button
            type="button"
            className={`type-btn ${form.type === "income" ? "active-income" : ""}`}
            aria-pressed={form.type === "income"}
            onClick={() => handleTypeChange("income")}
          >
            Income
          </button>
        </div>

        <div className="form-row-2">
          <div className="field-group">
            <label className="field-label" htmlFor={FIELD_IDS.amount}>
              Amount
            </label>
            <input
              ref={amountInputRef}
              id={FIELD_IDS.amount}
              name="amount"
              type="text"
              inputMode="decimal"
              className="field-input mono"
              placeholder="0.00"
              value={form.amount}
              onChange={(e) => handleFieldChange("amount", e.target.value)}
              onBlur={() => handleFieldBlur("amount")}
              aria-invalid={Boolean(errors.amount)}
              aria-describedby={errors.amount ? "tx-amount-error" : undefined}
            />
            {errors.amount && (
              <p className="field-error" id="tx-amount-error">
                {errors.amount}
              </p>
            )}
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor={FIELD_IDS.date}>
              Date
            </label>
            <input
              id={FIELD_IDS.date}
              name="date"
              type="date"
              className="field-input"
              value={form.date}
              onChange={(e) => handleFieldChange("date", e.target.value)}
              onBlur={() => handleFieldBlur("date")}
              aria-invalid={Boolean(errors.date)}
              aria-describedby={errors.date ? "tx-date-error" : undefined}
            />
            {errors.date && (
              <p className="field-error" id="tx-date-error">
                {errors.date}
              </p>
            )}
          </div>
        </div>

        <div className="form-row-2">
          <div className="field-group">
            <label className="field-label" htmlFor={FIELD_IDS.categoryId}>
              Category
            </label>
            <select
              id={FIELD_IDS.categoryId}
              name="categoryId"
              className="field-select"
              value={form.categoryId}
              onChange={(e) => handleFieldChange("categoryId", e.target.value)}
              aria-invalid={Boolean(errors.categoryId)}
              aria-describedby={
                errors.categoryId ? "tx-category-error" : undefined
              }
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.label}
                </option>
              ))}
            </select>
            {errors.categoryId && (
              <p className="field-error" id="tx-category-error">
                {errors.categoryId}
              </p>
            )}
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="tx-wallet">
              Wallet
            </label>
            <select
              id="tx-wallet"
              name="wallet"
              className="field-select"
              value={form.wallet}
              onChange={(e) => handleFieldChange("wallet", e.target.value)}
            >
              <option value="">Unspecified</option>
              {WALLETS.map((wallet) => (
                <option key={wallet} value={wallet}>
                  {wallet}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor={FIELD_IDS.description}>
            Description
          </label>
          <input
            id={FIELD_IDS.description}
            name="description"
            type="text"
            className="field-input"
            placeholder={
              form.type === "income"
                ? "e.g., Monthly salary"
                : "e.g., Weekly groceries"
            }
            maxLength={120}
            value={form.description}
            onChange={(e) => handleFieldChange("description", e.target.value)}
            onBlur={() => handleFieldBlur("description")}
            aria-invalid={Boolean(errors.description)}
            aria-describedby={
              errors.description ? "tx-description-error" : undefined
            }
          />
          {suggestedCategory && (
            <button
              type="button"
              className="suggestion-chip"
              onClick={() =>
                handleFieldChange("categoryId", suggestedCategory.id)
              }
            >
              <Sparkles size={13} aria-hidden="true" />
              <span>
                Suggested category: <strong>{suggestedCategory.label}</strong> ·
                Apply
              </span>
            </button>
          )}
          {errors.description && (
            <p className="field-error" id="tx-description-error">
              {errors.description}
            </p>
          )}
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor={FIELD_IDS.note}>
            Note (optional)
          </label>
          <textarea
            id={FIELD_IDS.note}
            name="note"
            className="field-textarea"
            placeholder="Add extra context or reference"
            maxLength={300}
            value={form.note}
            onChange={(e) => handleFieldChange("note", e.target.value)}
            onBlur={() => handleFieldBlur("note")}
            aria-invalid={Boolean(errors.note)}
            aria-describedby={errors.note ? "tx-note-error" : undefined}
          />
          {errors.note && (
            <p className="field-error" id="tx-note-error">
              {errors.note}
            </p>
          )}
        </div>

        <div className="form-actions">
          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting
              ? "Saving..."
              : isEditing
                ? "Save Changes"
                : form.type === "income"
                  ? "Add Income"
                  : "Add Expense"}
          </button>
          {isEditing && (
            <button
              type="button"
              className="btn-secondary"
              onClick={onCancelEdit}
            >
              Cancel
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
