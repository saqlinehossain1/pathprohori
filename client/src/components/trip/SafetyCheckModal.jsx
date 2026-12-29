import React, { useEffect, useRef, useState } from 'react';
import { cn } from '../../utils/cn';
import { joinNames } from '../../utils/format';

const REASONS = { ROUTE_DEVIATION: 'You left your planned route.', UNEXPECTED_STOP: 'You have not moved for a while.' };
// The server gives two minutes to answer.
const FULL_SECONDS = 120;
const ANNOUNCE_AT = [60, 30, 10];

/**
 * The server asks this before it alerts anyone. One question, one answer, and what happens without one.
 * It cannot be dismissed, and it leaves the bar with SOS (or the side column) free.
 */
export const SafetyCheckModal = ({ pendingCheck, onConfirmSafe, responding, guardians = [] }) => {
  const [left, setLeft] = useState(FULL_SECONDS);
  const [failed, setFailed] = useState(false);
  const panel = useRef(null);
  const expiresAt = pendingCheck?.expiresAt;

  useEffect(() => {
    if (!expiresAt) return undefined;
    setFailed(false);
    const tick = () => setLeft(Math.max(0, Math.round((new Date(expiresAt) - Date.now()) / 1000)));
    tick();
    const timer = setInterval(tick, 1000);
    // The panel and not the button, so a key pressed by chance does not answer.
    const returnTo = document.activeElement;
    panel.current?.focus({ preventScroll: true });
    return () => {
      clearInterval(timer);
      if (returnTo?.isConnected) returnTo.focus?.({ preventScroll: true });
    };
  }, [expiresAt]);

  if (!pendingCheck) return null;

  const answer = async () => {
    setFailed(false);
    try {
      await onConfirmSafe();
    } catch {
      setFailed(true);
    }
  };

  const names = guardians.map((guardian) => guardian.name || guardian.email).filter(Boolean);
  const told = names.length ? `${joinNames(names)} ${names.length === 1 ? 'gets' : 'get'} an SOS with your location.` : 'We send an SOS with your location.';

  return (
    <div className="fixed inset-x-0 bottom-[calc(70px+max(12px,env(safe-area-inset-bottom)))] top-0 z-[10000] flex items-end justify-center bg-scrim/60 p-3 pt-[max(12px,env(safe-area-inset-top))] md:bottom-0 md:right-[var(--side-column)] md:items-center">
      <div
        ref={panel}
        role="alertdialog"
        tabIndex={-1}
        aria-labelledby="check-title"
        aria-describedby="check-why check-then"
        className="surface-deep streets animate-rise max-h-full w-full max-w-md overflow-y-auto overscroll-contain rounded-sheet p-5 text-center shadow-float outline-none"
      >
        <h2 id="check-title" className="text-[2.25rem] font-extrabold leading-[1.15] tracking-[-0.02em]">
          Are you OK?
        </h2>
        <p id="check-why" className="mt-1">{REASONS[pendingCheck.reason] || REASONS.UNEXPECTED_STOP}</p>
        <div className="relative mx-auto my-4 h-36 w-36 min-[360px]:my-6 min-[360px]:h-44 min-[360px]:w-44">
          <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden="true">
            <circle cx="50" cy="50" r="45" fill="none" stroke="#fff" strokeOpacity=".22" strokeWidth="8" />
            {left > 0 && <circle cx="50" cy="50" r="45" fill="none" stroke="#fff" strokeWidth="8" strokeLinecap="round" pathLength="1" strokeDasharray={`${Math.min(1, left / FULL_SECONDS)} 1`} />}
          </svg>
          <p role="timer" aria-label={`${left} seconds left`} className="absolute inset-0 grid place-items-center text-[2.75rem] font-extrabold tabular-nums tracking-[-0.03em]">
            {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
          </p>
        </div>
        <span role="status" className="sr-only">{ANNOUNCE_AT.includes(left) ? `${left} seconds left to answer` : ''}</span>
        {failed && (
          <p role="alert" className="mb-3 rounded-control bg-surface px-4 py-3 text-small font-semibold text-danger">
            Your answer was not sent. Check your connection and press again.
          </p>
        )}
        <button
          type="button"
          onClick={answer}
          disabled={responding}
          className={cn('min-h-[72px] w-full cursor-pointer rounded-control bg-deep-on text-title text-deep transition-transform duration-quick ease-settle active:scale-[0.96]', responding && 'opacity-80')}
        >
          {responding ? 'Sending' : "I'm OK"}
        </button>
        <p id="check-then" className="mt-4 text-pretty text-deep-muted">{left ? `No answer? ${told}` : `The time is up. ${told}`}</p>
      </div>
    </div>
  );
};

export default SafetyCheckModal;
