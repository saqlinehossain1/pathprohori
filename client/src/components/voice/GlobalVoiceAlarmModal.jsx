import React, { useContext, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Loader2, Mail, MessageSquare, Phone, PhoneCall } from 'lucide-react';
import { AuthContext } from '../../context/AuthContext';
import { useToast } from '../../context/FeedbackContext';
import { VoiceContext } from '../../context/VoiceContext';
import { useDialog } from '../../hooks/useDialog';
import { cn } from '../../utils/cn';
import { describeSos } from '../../utils/sosStatus';
import AlarmDeactivationForm from '../trip/AlarmDeactivationForm';
import QuietAlarm from './QuietAlarm';

const SECONDS = 10;
// The finger that pressed Panic may land on Cancel, which can sit in the same place.
const IGNORE_TAPS_MS = 600;

const BUTTON =
  'flex min-w-0 cursor-pointer touch-manipulation select-none items-center justify-center gap-2 rounded-control px-4 text-center font-bold transition-transform duration-quick ease-settle active:scale-[0.96]';
const ON_RED = 'focus-visible:outline-white';
const ICONS = { sms: MessageSquare, call: PhoneCall, email: Mail };
const STATE_WORDS = { busy: 'Sending', failed: 'Not sent' };

const Countdown = ({ seconds, hasGuardians, onCancel, onSendNow }) => {
  const openedAt = useRef(Date.now());
  const press = (action) => () => {
    if (Date.now() - openedAt.current > IGNORE_TAPS_MS) action();
  };

  return (
    <div className="relative isolate h-full overflow-hidden bg-sos text-sos-on">
      <div
        className="absolute inset-0 -z-10 origin-bottom bg-black/25 transition-transform duration-1000 ease-linear"
        style={{ transform: `scaleY(${1 - (seconds - 1) / SECONDS})` }}
        aria-hidden="true"
      />
      <div className="mx-auto flex h-full max-w-md flex-col p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-[max(1.25rem,env(safe-area-inset-top))]">
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center text-center">
          <h2 id="alarm-title" className="text-title">
            Alarm goes out in
          </h2>
          <p role="timer" className="text-[clamp(6rem,34dvh,14rem)] font-extrabold leading-none tabular-nums tracking-[-0.04em]">
            {seconds}
          </p>
          <p id="alarm-line" className="max-w-[17rem]">
            {hasGuardians
              ? 'We will send your guardians an SMS, a call and an email with your location.'
              : 'You have no guardians, so only the response team will be told.'}
          </p>
        </div>
        <button type="button" onClick={press(onSendNow)} className={cn(BUTTON, ON_RED, 'mb-3 mt-3 min-h-control shrink-0 border-2 border-white/70')}>
          Send now
        </button>
        <button type="button" onClick={press(onCancel)} className={cn(BUTTON, ON_RED, 'min-h-[88px] shrink-0 bg-white text-title text-[rgb(196_18_47)]')}>
          Cancel
        </button>
      </div>
    </div>
  );
};

const AlarmOn = ({ sos, guardian, onRetry, onDeactivate }) => {
  // One other way to get help beside 999: send again, or call a guardian by hand.
  const second = 'min-h-urgent flex-1 border border-line bg-surface shadow-raise';
  return (
    <div className="h-full overflow-y-auto overscroll-contain bg-page text-ink">
      <div className="bg-sos text-sos-on">
        <div role="status" className="mx-auto max-w-md px-5 pb-6 pt-[max(1.5rem,env(safe-area-inset-top))]">
          <h2 id="alarm-title" className="flex items-center gap-3 text-balance text-alert">
            {sos.isSending && <Loader2 className="h-7 w-7 shrink-0 animate-spin" aria-hidden="true" />}
            {sos.title}
          </h2>
          <p id="alarm-line" className="mt-1">
            {sos.line}
          </p>
          {sos.channels.length > 0 && (
            <ul className="mt-4 grid grid-cols-3 gap-2">
              {sos.channels.map(({ key, name, state, count }) => {
                const Icon = ICONS[key];
                return (
                  <li
                    key={key}
                    className={cn(
                      'min-w-0 rounded-control border-2 px-1 py-2 text-center text-small',
                      state === 'sent' ? 'border-white bg-white text-[rgb(16_24_44)]' : 'border-white/70'
                    )}
                  >
                    <Icon className="mx-auto mb-1 h-5 w-5" aria-hidden="true" />
                    <b className="block">{name}</b>
                    {state === 'sent' ? `Sent to ${count}` : STATE_WORDS[state]}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
      {/* The PIN sits high up, so the phone's keyboard does not cover it. */}
      <div className="mx-auto max-w-md space-y-3 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <div className="flex gap-3">
          {sos.canRetry ? (
            <button type="button" onClick={onRetry} className={cn(BUTTON, second)}>
              Try again
            </button>
          ) : (
            sos.urgent &&
            guardian && (
              <a href={`tel:${guardian.phone}`} className={cn(BUTTON, second)}>
                <span className="line-clamp-2 break-words">Call {guardian.name || 'guardian'}</span>
              </a>
            )
          )}
          <a href="tel:999" className={cn(BUTTON, 'sheen min-h-urgent flex-1 bg-sos text-lead text-sos-on')}>
            <Phone className="h-5 w-5 shrink-0" aria-hidden="true" />
            Call 999
          </a>
        </div>
        <div className="rounded-sheet bg-surface p-5 shadow-raise">
          <AlarmDeactivationForm onDeactivate={onDeactivate} />
        </div>
      </div>
    </div>
  );
};

/** The full alarm on the phone of the person who raised it: 10 seconds to cancel, then what was sent, 999 and the PIN. */
export const GlobalVoiceAlarmModal = () => {
  const { user } = useContext(AuthContext);
  const {
    alarmTimerActive,
    graceCountdown,
    cancelAlarmTimer,
    triggerAlarmNow,
    emergencyActive,
    deactivateAlarm,
    sosStatus,
    sosResult,
    retrySos,
    isQuietAlarm,
    showFullAlarm,
  } = useContext(VoiceContext);
  const toast = useToast();
  const isOpen = Boolean(alarmTimerActive || emergencyActive);
  const panelRef = useDialog(isOpen && !isQuietAlarm);
  const guardians = user?.guardians || [];

  // The countdown's buttons are gone once the alarm is on, so focus must not be left on nothing.
  useEffect(() => {
    if (emergencyActive && panelRef.current && !panelRef.current.contains(document.activeElement)) panelRef.current.focus();
  }, [emergencyActive, panelRef]);

  if (!isOpen) return null;

  const cancel = () => {
    cancelAlarmTimer();
    toast('Alarm cancelled. Nothing was sent.');
  };
  // The same words whichever PIN was accepted.
  const turnOff = async (pin) => {
    await deactivateAlarm(pin);
    toast('Alarm is off.');
  };

  const sos = describeSos(sosStatus, sosResult);
  if (isQuietAlarm) {
    return (
      <QuietAlarm
        secondsLeft={alarmTimerActive ? graceCountdown : null}
        sos={sos}
        onCancel={cancelAlarmTimer}
        onRetry={retrySos}
        onDeactivate={deactivateAlarm}
        onShowFull={showFullAlarm}
      />
    );
  }

  return createPortal(
    <div
      ref={panelRef}
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="alarm-title"
      aria-describedby="alarm-line"
      tabIndex={-1}
      className="fixed inset-x-0 top-0 z-[10000] h-[100dvh] outline-none"
    >
      {alarmTimerActive ? (
        <Countdown seconds={graceCountdown} hasGuardians={guardians.length > 0} onCancel={cancel} onSendNow={triggerAlarmNow} />
      ) : (
        <AlarmOn
          sos={sos}
          guardian={guardians.map((entry) => entry.user?.phone ? entry.user : entry).find((entry) => entry.phone)}
          onRetry={retrySos}
          onDeactivate={turnOff}
        />
      )}
    </div>,
    document.body
  );
};

export default GlobalVoiceAlarmModal;
