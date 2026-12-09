import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import TransactionForm from "./TransactionForm.jsx";

export default function TransactionModal({
  open,
  initialType = "expense",
  editingTransaction,
  defaultDate,
  onSubmit,
  onClose,
}) {
  const openerRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    openerRef.current = document.activeElement;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      if (
        openerRef.current &&
        typeof openerRef.current.focus === "function" &&
        document.contains(openerRef.current)
      ) {
        openerRef.current.focus();
      }
    };
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmitAndClose = async (normalized) => {
    await onSubmit(normalized);
    onClose();
  };

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="modal-card tx-modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tx-form-heading"
      >
        <div className="auth-modal-accent" aria-hidden="true" />
        <button
          type="button"
          className="icon-btn tx-modal-close"
          aria-label="Close transaction dialog"
          onClick={onClose}
        >
          <X size={18} aria-hidden="true" />
        </button>

        <TransactionForm
          embedded
          autoFocusAmount
          initialType={initialType}
          editingTransaction={editingTransaction}
          defaultDate={defaultDate}
          onSubmit={handleSubmitAndClose}
          onCancelEdit={onClose}
        />
      </div>
    </div>
  );
}
