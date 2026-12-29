import React, { useContext } from 'react';
import { Siren } from 'lucide-react';
import { AuthContext } from '../../context/AuthContext';
import { useVoice } from '../../hooks/useVoice';
import { cn } from '../../utils/cn';
import { isResponder } from '../layout/navigation';

/**
 * For when something bad is happening during a ride. It starts the 10-second countdown, which can be cancelled, and
 * then sends the full alarm: SMS, calls and email. The SOS button in the bar is the milder "I feel unsafe".
 */
export const PanicButton = ({ className = '' }) => {
  const { user } = useContext(AuthContext);
  const { triggerAlarmTimer, showFullAlarm } = useVoice();
  if (isResponder(user)) return null;
  return (
    <button
      type="button"
      onClick={() => {
        // Leaves the small bar of a voice alarm, if one is on.
        showFullAlarm();
        triggerAlarmTimer(false);
      }}
      className={cn(
        'sheen flex min-h-control shrink-0 cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-control bg-sos px-4 font-bold text-sos-on transition-transform duration-quick ease-settle active:scale-[0.96]',
        className
      )}
    >
      <Siren className="h-5 w-5 shrink-0" aria-hidden="true" />
      Panic
    </button>
  );
};

export default PanicButton;
