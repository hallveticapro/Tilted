import { useDialogFocus } from "../hooks/useDialogFocus";

interface ConfirmDialogProps {
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  escapeDismiss?: boolean;
}

export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  cancelLabel = "Cancel",
  destructive = false,
  onConfirm,
  onCancel,
  escapeDismiss = true,
}: ConfirmDialogProps) {
  const { dialogRef, initialFocus } = useDialogFocus(onCancel, escapeDismiss);

  return (
    <div className="modal-backdrop" role="presentation">
      <section
        ref={dialogRef}
        className="confirm-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-description"
      >
        <h2 id="confirm-dialog-title">{title}</h2>
        <p id="confirm-dialog-description">{description}</p>
        <div className="button-row">
          <button ref={initialFocus} className="button button--ghost" type="button" onClick={onCancel}>
            {cancelLabel}
          </button>
          <button
            className={`button ${destructive ? "button--danger" : "button--primary"}`}
            type="button"
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </section>
    </div>
  );
}
