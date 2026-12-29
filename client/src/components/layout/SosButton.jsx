import React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '../../utils/cn';

/** Draws the state from useSosButton(). Red only while it is the SOS button. */
export const SosButton = ({ countdown, sending, isUnsafe, press, className = '' }) => {
  const counting = countdown !== null;

  let look = 'sheen bg-sos text-sos-on text-title shadow-float';
  let label = 'SOS: I feel unsafe';
  let text = 'SOS';
  if (sending) {
    look = 'bg-ink text-surface';
    label = 'Sending';
    text = <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />;
  } else if (counting) {
    look = 'bg-ink text-surface';
    label = 'Cancel SOS';
    text = (
      <>
        <span className="text-title tabular-nums">{countdown}</span>
        <span className="text-small font-semibold leading-none">Cancel</span>
      </>
    );
  } else if (isUnsafe) {
    look = 'bg-primary text-primary-on text-small font-bold';
    label = "I'm safe now";
    text = "I'm safe";
  }

  return (
    <>
      <button
        type="button"
        onClick={press}
        disabled={sending}
        aria-label={label}
        className={cn(
          'flex h-[72px] w-[72px] shrink-0 cursor-pointer touch-manipulation select-none flex-col items-center justify-center rounded-full leading-tight',
          'transition-[transform,box-shadow] duration-quick ease-settle enabled:active:scale-[0.96]',
          look,
          className
        )}
      >
        {text}
      </button>
      <span role="alert" className="sr-only">
        {counting ? 'Your guardians get a warning in 5 seconds. Press Cancel SOS to stop it.' : ''}
      </span>
    </>
  );
};

export default SosButton;
