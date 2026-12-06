import { AlertTriangle } from 'lucide-react';
import { useEffect, useId, useRef } from 'react';
import { BigButton } from './BigButton';

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  confirmVariant?: 'danger' | 'primary';
  isProcessing?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  confirmVariant = 'danger',
  isProcessing = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const titleId = useId();
  const descriptionId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const cancelButtonRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    // Focus the safer cancel button initially
    cancelButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        if (!isProcessing) {
          onCancel();
        }
        return;
      }

      if (event.key !== 'Tab' || !dialogRef.current) return;

      const focusables = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      );
      if (focusables.length === 0) return;

      const first = focusables[0];
      const last = focusables[focusables.length - 1];

      if (event.shiftKey) {
        if (document.activeElement === first) {
          event.preventDefault();
          last.focus();
        }
      } else if (document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [open, isProcessing, onCancel]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border-2 border-slate-300 flex flex-col gap-5"
      >
        <div className="flex items-start gap-3">
          <div
            className="w-12 h-12 rounded-full bg-red-50 text-red-700 border border-red-200 flex items-center justify-center shrink-0"
            aria-hidden="true"
          >
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div className="flex flex-col gap-2">
            <h2 id={titleId} className="text-xl font-bold text-slate-900">
              {title}
            </h2>
            <p id={descriptionId} className="text-base text-slate-700">
              {description}
            </p>
          </div>
        </div>

        <div className="flex flex-col-reverse sm:flex-row gap-3 sm:justify-end">
          <BigButton
            ref={cancelButtonRef}
            variant="secondary"
            size="md"
            onClick={onCancel}
            disabled={isProcessing}
          >
            {cancelLabel}
          </BigButton>
          <BigButton
            variant={confirmVariant}
            size="md"
            onClick={onConfirm}
            disabled={isProcessing}
          >
            {isProcessing ? 'Please wait...' : confirmLabel}
          </BigButton>
        </div>
      </div>
    </div>
  );
}
