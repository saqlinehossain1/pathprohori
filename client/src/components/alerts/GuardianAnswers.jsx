import React, { useState } from 'react';
import { Bell, Check, Loader2, MessageSquare, Phone, X } from 'lucide-react';
import { useConfirm, useToast } from '../../context/FeedbackContext';
import { useGuardians } from '../../context/GuardianContext';
import { useDialog } from '../../hooks/useDialog';
import { cn } from '../../utils/cn';
import { CONNECTION_MESSAGES, getFailureKind } from '../../utils/requestError';
import Button from '../common/Button';
import { Face } from '../home/HomeParts';

const CARD = 'rounded-sheet bg-surface shadow-raise';
const ROUND = 'grid h-12 w-12 shrink-0 cursor-pointer place-items-center rounded-full transition-transform duration-quick ease-settle active:scale-[0.96] disabled:pointer-events-none disabled:opacity-50';
const firstOf = (name) => name.split(' ')[0];

const useAnswer = () => {
  const { answer } = useGuardians();
  const toast = useToast();
  const [sending, setSending] = useState(null);
  const send = async ({ _id, name }, isYes) => {
    setSending({ _id, isYes });
    try {
      await answer(_id, isYes);
      toast(isYes ? `You get the alarm of ${name} now` : `You said no to ${name}`);
    } catch (error) {
      console.error('The answer was not sent:', error);
      toast(error.response?.status === 409 || error.response?.status === 404 ? error.response.data?.message || 'This request is not there any more.' : CONNECTION_MESSAGES[getFailureKind(error)] || 'Your answer was not sent. Try again.', 'error');
    } finally {
      setSending(null);
    }
  };
  return { send, sending };
};

/** Rises once for each request, on Home. App.jsx decides when, so it never covers an alarm or a ride. */
export const GuardianQuestion = ({ request, onLater }) => {
  const { send, sending } = useAnswer();
  const panel = useDialog(true, onLater);
  const first = firstOf(request.name);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-scrim/60">
      <div ref={panel} role="dialog" aria-modal="true" aria-labelledby="guardian-question" tabIndex={-1} className="w-full max-w-lg animate-rise rounded-t-sheet bg-surface px-5 pb-[max(1rem,env(safe-area-inset-bottom))] text-center text-ink outline-none">
        <Face name={request.name} photo={request.avatarUrl} className="mx-auto -mt-12 h-24 w-24 border-4 !border-surface text-alert" />
        <h2 id="guardian-question" className="line-clamp-3 text-balance break-words pt-3 text-title">Will you be the guardian of {request.name}?</h2>
        <p className="break-words pt-1 text-muted">When {first} is in danger, you get</p>
        <ul className="grid grid-cols-3 gap-2 py-4">
          {[[MessageSquare, 'SMS'], [Phone, 'Call'], [Bell, 'Alert']].map(([Icon, name]) => (
            <li key={name} className="rounded-control bg-tint py-3 text-small font-semibold">
              <Icon className="mx-auto mb-1 h-5 w-5 text-primary" aria-hidden="true" />
              {name}
            </li>
          ))}
        </ul>
        <div className="flex gap-3">
          <Button variant="secondary" className="flex-1" disabled={Boolean(sending)} loading={sending?.isYes === false} onClick={() => send(request, false)}>Refuse</Button>
          <Button className="flex-1" disabled={Boolean(sending)} loading={sending?.isYes === true} onClick={() => send(request, true)}>Yes, I will</Button>
        </div>
        <button type="button" onClick={onLater} className="mt-1 min-h-touch w-full cursor-pointer font-bold text-primary">Decide later</button>
      </div>
    </div>
  );
};

/** In Alerts: who still waits for an answer. */
export const GuardianRequests = () => {
  const { received } = useGuardians();
  const { send, sending } = useAnswer();
  if (!received.length) return null;
  return (
    <section className="pt-3">
      <h2 className="pb-2 text-title">Guardian requests</h2>
      <ul className={cn(CARD, 'divide-y divide-line px-4')}>
        {received.map((request) => {
          const isThis = sending?._id === request._id;
          return (
            <li key={request._id} className="flex min-h-[84px] items-center gap-3 py-3">
              <Face name={request.name} photo={request.avatarUrl} className="h-12 w-12" />
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 break-words font-bold">{request.name}</span>
                <span className="block text-small text-muted">wants you as a guardian</span>
              </span>
              <button type="button" disabled={Boolean(sending)} aria-label={`Refuse ${request.name}`} onClick={() => send(request, false)} className={cn(ROUND, 'bg-tint')}>
                {isThis && !sending.isYes ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : <X className="h-5 w-5" aria-hidden="true" />}
              </button>
              <button type="button" disabled={Boolean(sending)} aria-label={`Accept ${request.name}`} onClick={() => send(request, true)} className={cn(ROUND, 'bg-primary text-primary-on')}>
                {isThis && sending.isYes ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : <Check className="h-6 w-6" aria-hidden="true" />}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
};

/** In Alerts: whose alarm comes to this person, and the way out. */
export const WatchedPeople = () => {
  const { watching, stopWatching } = useGuardians();
  const confirm = useConfirm();
  const toast = useToast();
  const [stoppingId, setStoppingId] = useState(null);
  if (!watching.length) return null;
  const stop = async ({ _id, name }) => {
    const isSure = await confirm({ title: `Stop being the guardian of ${name}?`, message: `You will not get their alarm any more. We tell ${firstOf(name)}, so they can ask someone else.`, confirmLabel: 'Stop', danger: true });
    if (!isSure) return;
    setStoppingId(_id);
    try {
      await stopWatching(_id);
      toast(`You no longer get the alarm of ${name}`);
    } catch (error) {
      console.error('Still a guardian:', error);
      toast(`Not changed. ${CONNECTION_MESSAGES[getFailureKind(error)] || 'Load the page again.'}`, 'error');
    } finally {
      setStoppingId(null);
    }
  };
  return (
    <section className="pt-6">
      <h2 className="pb-2 text-title">You are a guardian of</h2>
      <ul className={cn(CARD, 'divide-y divide-line px-4')}>
        {watching.map((person) => (
          <li key={person._id} className="flex min-h-[72px] items-center gap-3 py-2">
            <Face name={person.name} photo={person.avatarUrl} className="h-11 w-11" />
            <span className="line-clamp-2 min-w-0 flex-1 break-words font-bold">{person.name}</span>
            <Button variant="ghost" size="sm" loading={stoppingId === person._id} aria-label={`Stop being the guardian of ${person.name}`} onClick={() => stop(person)}>Stop</Button>
          </li>
        ))}
      </ul>
    </section>
  );
};
