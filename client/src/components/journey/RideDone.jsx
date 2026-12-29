import React from 'react';
import Button from '../common/Button';
import { formatMinutes } from '../../utils/format';

/** Shown after the right PIN. It is the same for every PIN the server accepts. */
export const RideDone = ({ ride, onClose }) => (
  <div className="h-full overflow-y-auto overscroll-contain px-4 pb-5 pt-1">
    <div className="arrive mx-auto max-w-xl space-y-3">
      <div className="surface-deep streets overflow-hidden rounded-sheet p-6 shadow-float">
        <svg viewBox="0 0 320 120" className="mb-5 w-full" aria-hidden="true">
          <path d="M20 96C80 96 70 40 140 48s70 40 146 2" pathLength="1" className="draw-route" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" />
          <circle cx="20" cy="96" r="9" fill="rgb(var(--c-deep))" stroke="#fff" strokeWidth="5" />
          <path d="M286 56c-3-8-19-19-19-34a19 19 0 0 1 38 0c0 15-16 26-19 34z" fill="rgb(var(--c-petal))" />
          <path d="m278 22 6 6 11-12" fill="none" stroke="rgb(var(--c-wine))" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <h1 tabIndex={-1} ref={(heading) => heading?.focus({ preventScroll: true })} className="text-alert outline-none">
          You've arrived
        </h1>
        <p className="mt-1 break-words text-deep-muted">{[ride.destination, formatMinutes(ride.minutes)].filter(Boolean).join(', ')}</p>
      </div>
      <p className="px-1 text-pretty text-muted">Your location is no longer sent. This ride is deleted after 48 hours.</p>
      <Button size="lg" className="w-full" onClick={onClose}>
        Done
      </Button>
    </div>
  </div>
);

export default RideDone;
