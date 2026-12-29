import React, { useId } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useDialog } from '../../hooks/useDialog';

/**
 * Rises from the bottom on phones, centred on larger screens. Without onClose it cannot be dismissed.
 * Set closeOnEscape={false} where a stray key press would do harm, such as cancelling an SOS.
 */
export const Modal = ({ isOpen, onClose, title, children, footer, role = 'dialog', describedBy, closeOnEscape = true }) => {
  const titleId = useId();
  const panelRef = useDialog(isOpen, closeOnEscape ? onClose : undefined);
  if (!isOpen) return null;

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-end justify-center bg-scrim/60 sm:items-center sm:p-4">
      <div
        ref={panelRef}
        role={role}
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={describedBy}
        tabIndex={-1}
        className="animate-rise flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-sheet bg-surface text-ink outline-none sm:rounded-sheet"
      >
        <div className="flex shrink-0 items-center justify-between gap-3 px-5 pb-2 pt-4">
          <h2 id={titleId} className="text-title">
            {title}
          </h2>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="-mr-2 grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-full text-muted transition-colors duration-quick hover:bg-tint hover:text-ink"
            >
              <X className="h-[22px] w-[22px]" aria-hidden="true" />
            </button>
          )}
        </div>
        <div className="flex-1 touch-pan-y overflow-y-auto px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-2">
          {children}
        </div>
        {footer && (
          <div className="shrink-0 border-t border-line px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4">{footer}</div>
        )}
      </div>
    </div>,
    document.body
  );
};

export default Modal;
