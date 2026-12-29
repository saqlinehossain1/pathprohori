import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Loader2, Map as MapIcon } from 'lucide-react';
import Button from '../common/Button';
import Modal from '../common/Modal';
import AlarmDeactivationForm from '../trip/AlarmDeactivationForm';

const SECONDS = 10;
const BUTTON = 'min-h-12 shrink-0 cursor-pointer touch-manipulation rounded-control bg-tint px-5 font-bold text-primary transition-transform duration-quick ease-settle active:scale-[0.96]';

/**
 * An alarm started by voice. Someone dangerous may be looking at this screen, so it reads like a map update: no red,
 * no sound, no word about an alarm.
 */
export const QuietAlarm = ({ secondsLeft, sos, onCancel, onRetry, onDeactivate, onShowFull }) => {
  const [isPinOpen, setIsPinOpen] = useState(false);
  const isCounting = secondsLeft !== null;
  const words = isCounting || sos.isSending ? 'Updating map' : sos.urgent ? 'Map not updated' : 'Map updated';

  return (
    <>
      {createPortal(
        <div className="fixed inset-x-3 top-[max(10px,env(safe-area-inset-top))] z-[10000] mx-auto flex min-h-[68px] max-w-md items-center gap-3 rounded-control bg-surface py-2.5 pl-3.5 pr-2.5 font-semibold text-ink shadow-float">
          {isCounting ? (
            <>
              <span
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full p-1"
                style={{ background: `conic-gradient(rgb(var(--c-primary)) ${(secondsLeft / SECONDS) * 100}%, rgb(var(--c-line)) 0)` }}
              >
                <span role="timer" className="grid h-full w-full place-items-center rounded-full bg-surface font-extrabold tabular-nums">{secondsLeft}</span>
              </span>
              <span role="status" className="min-w-0 flex-1">{words}</span>
              <button type="button" onClick={onCancel} className={BUTTON}>Undo</button>
            </>
          ) : (
            <>
              <button type="button" onClick={() => setIsPinOpen(true)} className="flex min-h-12 min-w-0 flex-1 cursor-pointer items-center gap-3 text-left">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-tint text-primary">
                  {sos.isSending ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : <MapIcon className="h-5 w-5" aria-hidden="true" />}
                </span>
                <span role="status" className="min-w-0 flex-1">{words}</span>
                {!sos.canRetry && <ChevronDown className="mr-2 h-5 w-5 shrink-0 text-muted" aria-hidden="true" />}
              </button>
              {sos.canRetry && <button type="button" onClick={onRetry} className={BUTTON}>Try again</button>}
            </>
          )}
        </div>,
        document.body
      )}
      <Modal isOpen={isPinOpen && !isCounting} onClose={() => setIsPinOpen(false)} title="Map">
        <AlarmDeactivationForm onDeactivate={onDeactivate} isQuiet />
        <Button variant="ghost" className="mt-2 w-full" onClick={onShowFull}>Open full screen</Button>
      </Modal>
    </>
  );
};

export default QuietAlarm;
