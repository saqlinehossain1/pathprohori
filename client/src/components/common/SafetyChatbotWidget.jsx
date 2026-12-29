import React, { useEffect, useRef, useState } from 'react';
import AssistantIcon from './AssistantIcon';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { ArrowUp, CarFront, ChevronDown, HeartHandshake, MapPinned, Moon, Phone, RotateCcw, Route, TriangleAlert, Users, WifiOff, X } from 'lucide-react';
import { useAssistant } from '../../hooks/useAssistant';
import { useDialog } from '../../hooks/useDialog';
import { cn } from '../../utils/cn';
import { isResponder } from '../layout/navigation';
import SosButton from '../layout/SosButton';

const PRESS = 'cursor-pointer transition-transform duration-quick ease-settle active:scale-[0.96]';
const CARD = 'rounded-sheet bg-surface shadow-raise';
const ACTION = cn('flex min-h-control min-w-0 items-center justify-center gap-2 rounded-control px-4 text-center font-bold', PRESS);
const CHIP = cn('flex min-h-touch items-center gap-2 rounded-full bg-tint px-4 font-semibold text-primary', PRESS);

const ASKS = [
  // Without a ride nobody knows the way yet, so this one asks first.
  { id: 'route', icon: Route, label: 'A safer way to go', question: 'What is a safer way for my ride?', reply: 'Where are you, and where do you want to go?' },
  { id: 'near', icon: TriangleAlert, label: 'Dangers near me', question: 'What dangers are reported near me?' },
  { id: 'night', icon: Moon, label: 'Tips for a CNG at night', question: 'Tips for taking a CNG at night' },
  { id: 'calm', icon: HeartHandshake, label: 'I feel anxious', question: 'I feel anxious' },
];

const FAILURES = {
  offline: 'You are offline. Your question is still here.',
  unreachable: 'Your question did not get through. It is still here.',
};
const NOT_WORKING = 'Your Prohori cannot answer right now. The problem is on our side.';

const Round = ({ icon: Icon, label, onClick }) => (
  <button type="button" aria-label={label} onClick={onClick} className={cn('grid h-11 w-11 shrink-0 place-items-center rounded-full bg-surface shadow-raise', PRESS)}>
    <Icon className="h-5 w-5" aria-hidden="true" />
  </button>
);

const Call999 = ({ className, children = 'Call 999' }) => (
  <a href="tel:999" className={cn(ACTION, className)}>
    <Phone className="h-5 w-5 shrink-0" aria-hidden="true" />
    {children}
  </a>
);

/** Comes the moment someone writes about danger. It does not wait for the answer. */
const DangerCard = ({ sosHint }) => (
  <section role="alert" className="animate-rise rounded-sheet bg-sos p-5 text-sos-on shadow-float">
    <h2 className="text-title leading-snug">In danger now?</h2>
    <p className="pt-1">I am an AI and cannot send help. The police can.</p>
    <Call999 className="mt-4 bg-surface text-danger" />
    {sosHint && <p className="pt-3 text-small">{sosHint}</p>}
  </section>
);

const Waiting = ({ isSlow }) => (
  <p role="status" className="flex items-center gap-3 text-muted">
    <span className="flex shrink-0 gap-1" aria-hidden="true">
      {[0, 160, 320].map((delay) => <span key={delay} className="h-2 w-2 animate-pulse rounded-full bg-primary" style={{ animationDelay: `${delay}ms` }} />)}
    </span>
    {isSlow ? 'Still thinking. The connection may be slow.' : 'Thinking'}
  </p>
);

const Failed = ({ exchange, onRetry }) => (
  <div role="alert">
    <p className="flex items-center gap-2 text-lead font-bold"><WifiOff className="h-5 w-5 shrink-0" aria-hidden="true" />No answer</p>
    <p className="pt-1 text-muted">{FAILURES[exchange.failure] || NOT_WORKING}</p>
    <div className="flex gap-3 pt-4">
      <button type="button" onClick={onRetry} className={cn(ACTION, 'flex-1 bg-primary text-primary-on')}>Try again</button>
      {!exchange.danger && <Call999 className="bg-tint text-danger"><span className="sr-only">Call </span>999</Call999>}
    </div>
  </div>
);

/** What can be done with an answer. In danger only the reports: this is no moment to fill in a ride. */
const Actions = ({ exchange, onCall }) => {
  const { actions, danger, about } = exchange;
  const has = (name) => actions.includes(name);
  const shown = [
    about === 'calm' && <button key="call" type="button" onClick={onCall} className={CHIP}><Users className="h-5 w-5" aria-hidden="true" />Call someone</button>,
    has('CALL_999') && !danger && <a key="999" href="tel:999" className={cn(CHIP, 'text-danger')}><Phone className="h-5 w-5" aria-hidden="true" />Call 999</a>,
    (has('DANGER_FEED') || about === 'near') && about !== 'calm' && <Link key="dangers" to="/live-danger-feed" className={CHIP}><MapPinned className="h-5 w-5" aria-hidden="true" />See dangers</Link>,
    has('LOG_RIDE') && !danger && about !== 'calm' && <Link key="ride" to="/log-journey" className={CHIP}><CarFront className="h-5 w-5" aria-hidden="true" />Start a ride</Link>,
  ].filter(Boolean);
  return shown.length > 0 && <div className="flex flex-wrap gap-2 pt-4">{shown}</div>;
};

const Start = ({ onPick }) => (
  <>
    <section className="surface-deep streets overflow-hidden rounded-sheet p-5 shadow-float">
      <h2 className="text-alert">What do you need?</h2>
      <p className="pt-1 text-deep-muted">In danger? Do not write, call.</p>
      <Call999 className="mt-4 w-fit border-2 border-surface bg-sos text-sos-on" />
    </section>
    <div className="grid grid-cols-2 gap-3">
      {ASKS.map((item) => (
        <button key={item.id} type="button" onClick={() => onPick(item)} className={cn(CARD, 'flex min-h-[132px] flex-col justify-between gap-3 p-4 text-left', PRESS)}>
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-tint text-primary"><item.icon className="h-6 w-6" aria-hidden="true" /></span>
          <span className="font-bold leading-snug">{item.label}</span>
        </button>
      ))}
    </div>
  </>
);

const Earlier = ({ exchanges }) => {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <section>
      <button type="button" aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)} className="flex min-h-touch cursor-pointer items-center gap-1 font-semibold text-primary">
        Earlier answers ({exchanges.length})
        <ChevronDown className={cn('h-5 w-5 transition-transform duration-quick', isOpen && 'rotate-180')} aria-hidden="true" />
      </button>
      {isOpen && (
        <ul className={cn(CARD, 'mt-1 divide-y divide-line px-5')}>
          {exchanges.map(({ id, question, answer }) => (
            <li key={id} className="break-words py-4">
              <p className="font-semibold">{question}</p>
              <p className="whitespace-pre-wrap pt-1 text-muted">{answer || 'No answer'}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

/** One question and its answer, large. The danger card stands above it. */
const Current = ({ exchange, headingRef, sosHint, wasInDanger, onRetry, onCall }) => {
  const isDone = exchange.status === 'answered';
  return (
    <>
      {exchange.danger && <DangerCard sosHint={sosHint} />}
      {!exchange.danger && wasInDanger && <Call999 className="w-full bg-sos text-sos-on shadow-raise">Still in danger? Call 999</Call999>}
      <section className={cn(CARD, 'overflow-hidden')}>
        <h2 ref={headingRef} tabIndex={-1} className="break-words bg-tint px-5 py-4 font-semibold leading-snug outline-none">{exchange.question}</h2>
        <div className="p-5">
          {exchange.status === 'failed' && <Failed exchange={exchange} onRetry={onRetry} />}
          {!isDone && exchange.status !== 'failed' && <Waiting isSlow={exchange.status === 'slow'} />}
          <div aria-live="polite">
            {isDone && <p className="whitespace-pre-wrap break-words text-lead font-medium leading-[1.55]">{exchange.answer}</p>}
            {isDone && exchange.about === 'near' && exchange.placeUnknown && <p className="pt-3 text-small text-muted">Your location is off, so this may not be about where you are.</p>}
          </div>
          {isDone && <Actions exchange={exchange} onCall={onCall} />}
        </div>
      </section>
    </>
  );
};

/**
 * The assistant, over the whole phone. SOS stays exactly where the bar has it, beside the writing field.
 * The talk is kept while this is closed, so render it once and use isOpen.
 */
export const SafetyChatbotWidget = ({ isOpen, onClose, user, sos, hasRide, onCall }) => {
  const { exchanges, isWaiting, ask, retry, restart } = useAssistant(isOpen);
  const [text, setText] = useState('');
  const panelRef = useDialog(isOpen, onClose);
  const field = useRef(null);
  const page = useRef(null);
  const heading = useRef(null);
  const current = exchanges.at(-1);

  // A new question: close the keyboard, which would cover the answer, and start at the top.
  useEffect(() => {
    if (!isOpen || !current) return;
    page.current?.scrollTo(0, 0);
    if (current.about === 'route' && current.status === 'answered') field.current?.focus();
    else heading.current?.focus({ preventScroll: true });
  }, [current?.id, isOpen]);

  if (!isOpen) return null;

  const canSend = Boolean(text.trim()) && !isWaiting;
  const send = (event) => {
    event.preventDefault();
    if (!canSend) return;
    ask(text);
    setText('');
  };
  const pick = ({ id, question, reply }) => ask(question, { about: id, reply: hasRide ? undefined : reply });
  const startOver = () => {
    restart();
    panelRef.current?.focus();
  };

  const hasSos = !isResponder(user);
  let sosHint = '';
  if (hasSos && user?.guardians?.length) {
    sosHint = sos.isUnsafe ? 'Your guardians already have a warning.' : 'Feeling unsafe? Press SOS below. Your guardians get a warning.';
  }

  return createPortal(
    <div
      ref={panelRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="assistant-title"
      tabIndex={-1}
      className="page-light animate-rise fixed inset-y-0 right-0 z-50 flex h-[100dvh] w-full flex-col text-ink shadow-float outline-none sm:max-w-md"
    >
      <header className="flex shrink-0 items-center gap-3 px-4 pb-2 pt-[max(12px,env(safe-area-inset-top))]">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white shadow-raise">
          <AssistantIcon />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="assistant-title" className="truncate text-lead font-bold leading-tight">Your Prohori</h2>
          <p className="text-small text-muted">AI, not a person</p>
        </div>
        {current && <Round icon={RotateCcw} label="Start over" onClick={startOver} />}
        <Round icon={X} label="Close" onClick={onClose} />
      </header>

      <div ref={page} className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 pb-3 pt-2">
        {current ? (
          <>
            <Current
              key={current.id}
              exchange={current}
              headingRef={heading}
              sosHint={sosHint}
              wasInDanger={exchanges.some(({ danger }) => danger)}
              onRetry={retry}
              onCall={onCall}
            />
            {exchanges.length > 1 && <Earlier exchanges={exchanges.slice(0, -1)} />}
          </>
        ) : (
          <Start onPick={pick} />
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2 px-3 pb-[max(12px,env(safe-area-inset-bottom))] pt-1.5 min-[360px]:gap-2.5">
        <form onSubmit={send} className="flex h-16 min-w-0 flex-1 items-center gap-1 rounded-full bg-surface pl-5 pr-2 shadow-float focus-within:outline focus-within:outline-[3px] focus-within:outline-primary">
          <input
            ref={field}
            value={text}
            onChange={(event) => setText(event.target.value)}
            maxLength={1500}
            aria-label="Your question"
            placeholder={current ? 'Ask more' : 'Ask anything'}
            enterKeyHint="send"
            autoComplete="off"
            className="h-full min-w-0 flex-1 bg-transparent text-body outline-none placeholder:text-muted"
          />
          <button
            type="submit"
            aria-label="Send"
            disabled={!canSend}
            className="grid h-12 w-12 shrink-0 cursor-pointer place-items-center rounded-full bg-primary text-primary-on transition-transform duration-quick ease-settle enabled:active:scale-[0.96] disabled:cursor-default disabled:bg-tint disabled:text-muted"
          >
            <ArrowUp className="h-6 w-6" aria-hidden="true" />
          </button>
        </form>
        {hasSos && <SosButton {...sos} className="h-16 w-16" />}
      </div>
    </div>,
    document.body
  );
};

export default SafetyChatbotWidget;
