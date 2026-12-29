import React from 'react';
import { AlertTriangle, CheckCircle2, X } from 'lucide-react';

/** Shows the messages sent with useToast(). Sits at the top, clear of SOS. */
export const ToastList = ({ toasts, onDismiss }) => (
  <div
    className="pointer-events-none fixed inset-x-4 z-[10000] mx-auto flex max-w-md flex-col gap-2"
    style={{ top: 'max(1rem, env(safe-area-inset-top))' }}
    role="status"
    aria-live="polite"
  >
    {toasts.map(({ id, message, tone }) => {
      const failed = tone === 'error';
      const Icon = failed ? AlertTriangle : CheckCircle2;
      return (
        <div
          key={id}
          className="animate-rise pointer-events-auto flex items-center gap-3 rounded-control border border-line bg-surface py-1.5 pl-4 pr-1.5 text-ink shadow-float"
        >
          <Icon className={`h-[22px] w-[22px] shrink-0 ${failed ? 'text-danger' : 'text-primary'}`} aria-hidden="true" />
          <p className="min-w-0 flex-1 break-words text-body">{message}</p>
          <button
            type="button"
            onClick={() => onDismiss(id)}
            aria-label="Dismiss"
            className="grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-full text-muted hover:bg-tint hover:text-ink"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      );
    })}
  </div>
);

export default ToastList;
