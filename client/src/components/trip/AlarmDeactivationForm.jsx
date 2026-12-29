import React, { useContext, useId, useState } from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { AuthContext } from '../../context/AuthContext';
import { cn } from '../../utils/cn';
import { explainAlarmPin, explainRidePin, isPinMissing } from '../../utils/secretErrors';
import { MakePin } from '../setup/SecretFields';

/**
 * Turns the alarm off with a PIN, using the phone's own number keys. It sends itself at the fourth digit.
 * Someone may be watching this screen: it must look and act the same for every accepted PIN, and never
 * mention that there is more than one. isQuiet leaves out every word about an alarm.
 */
export const AlarmDeactivationForm = ({ onDeactivate, loading = false, isQuiet = false }) => {
  const { user, setUser } = useContext(AuthContext);
  const id = useId();
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isBusy = loading || isSubmitting;

  const submit = async (value) => {
    setIsSubmitting(true);
    try {
      await onDeactivate(value);
    } catch (problem) {
      if (isPinMissing(problem)) setUser((now) => ({ ...now, hasNormalPin: false }));
      else setError((isQuiet ? explainRidePin : explainAlarmPin)(problem));
    } finally {
      setPin('');
      setIsSubmitting(false);
    }
  };

  const change = (event) => {
    if (isBusy) return;
    const value = event.target.value.replace(/\D/g, '').slice(0, 4);
    setPin(value);
    setError('');
    if (value.length === 4) submit(value);
  };

  if (!user?.hasNormalPin) {
    return <MakePin intro={isQuiet ? 'You have no PIN yet. Make one.' : 'Safe now? You have no PIN yet. Make one to turn the alarm off.'} action={isQuiet ? 'Save PIN' : 'Turn alarm off'} onMade={submit} />;
  }

  return (
    <div>
      <label htmlFor={id} className="block text-center text-lead font-bold">
        {isQuiet ? 'Enter your PIN' : 'Safe now? Enter your PIN'}
      </label>
      {/* readOnly, not disabled, so the phone keeps its keyboard open after a wrong PIN. */}
      <input
        id={id}
        type="password"
        inputMode="numeric"
        autoComplete="off"
        maxLength={4}
        value={pin}
        readOnly={isBusy}
        onChange={change}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={`${id}-note`}
        className="my-3 block h-16 w-full rounded-control border-[1.5px] border-edge bg-surface text-center indent-[0.5em] text-[2rem] tracking-[0.5em] text-ink transition-[border-color,box-shadow] duration-quick focus-visible:border-primary focus-visible:shadow-[0_0_0_4px_rgb(var(--c-primary)/0.18)] focus-visible:outline-none aria-[invalid=true]:border-danger"
      />
      <p id={`${id}-note`} role="status" className={cn('flex min-h-6 items-center justify-center gap-1.5 text-center text-small', error ? 'font-bold text-danger' : 'text-muted')}>
        {isBusy ? (
          <>
            <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
            Checking PIN
          </>
        ) : error ? (
          <>
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            {error}
          </>
        ) : (
          !isQuiet && 'The alarm stops after the 4th digit.'
        )}
      </p>
    </div>
  );
};

export default AlarmDeactivationForm;
