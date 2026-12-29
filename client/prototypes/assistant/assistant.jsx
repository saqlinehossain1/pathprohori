// Preview only: three looks for the assistant, and one for the police report. Sample data; nothing is sent, nobody is called.
// Query: v=a|b|c, s=<state in samples.js>
import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { AlertTriangle, ArrowUp, CarFront, Download, HeartHandshake, MapPinned, Moon, Phone, RotateCcw, Route, ShieldAlert, WifiOff, X } from 'lucide-react';
import './preview.css';
import SosButton from '../../src/components/layout/SosButton';
import { cn } from '../../src/utils/cn';
import { ASKS, TALKS } from './samples';

const query = new URLSearchParams(location.search);
const version = query.get('v') || 'a';
const state = query.get('s') || 'new';
const PRESS = 'cursor-pointer transition-transform duration-quick ease-settle active:scale-[0.96]';
const CARD = 'rounded-sheet bg-surface shadow-raise';
const ACTION = cn('flex min-h-control min-w-0 items-center justify-center gap-2 rounded-control px-4 text-center font-bold', PRESS);
const ICONS = { route: Route, near: AlertTriangle, night: Moon, calm: HeartHandshake };
const stop = (event) => event.preventDefault();

const Mark = ({ className = 'h-11 w-11' }) => (
  <span className={cn('surface-deep grid shrink-0 place-items-center rounded-full', className)}>
    <img src="/your-prohori-chat-icon.png" alt="" className="h-[62%] w-[62%] object-contain brightness-0 invert" />
  </span>
);
const Round = ({ icon: Icon, label, onClick }) => (
  <button type="button" aria-label={label} onClick={onClick} className={cn('grid h-11 w-11 shrink-0 place-items-center rounded-full bg-surface shadow-raise', PRESS)}><Icon className="h-5 w-5" aria-hidden="true" /></button>
);
const Top = ({ onRestart, hasTalk }) => (
  <header className="flex shrink-0 items-center gap-3 px-4 pb-2 pt-3">
    <Mark />
    <div className="min-w-0 flex-1"><h1 className="truncate text-lead font-bold leading-tight">Your Prohori</h1><p className="truncate text-small text-muted">AI, not a person</p></div>
    {hasTalk && <Round icon={RotateCcw} label="Start over" onClick={onRestart} />}
    <Round icon={X} label="Close" onClick={stop} />
  </header>
);

/** Shown the moment someone writes about danger, before any answer. */
const DangerCard = () => (
  <section className="rounded-sheet bg-sos p-5 text-sos-on shadow-float">
    <h2 className="text-title leading-snug">In danger now?</h2>
    <p className="pt-1">I am an AI and cannot send help. Police can.</p>
    <a href="tel:999" onClick={stop} className={cn(ACTION, 'mt-4 bg-white text-danger')}><Phone className="h-5 w-5" aria-hidden="true" />Call 999</a>
    <p className="pt-3 text-small">Feeling unsafe? Press SOS below. Your guardians get a warning.</p>
  </section>
);
const Failed = () => (
  <section role="alert" className={cn(CARD, 'p-5')}>
    <h2 className="flex items-center gap-2 text-lead font-bold"><WifiOff className="h-5 w-5 shrink-0" aria-hidden="true" />No answer</h2>
    <p className="pt-1 text-muted">Your question did not get through. It is still here.</p>
    <div className="flex gap-3 pt-4"><button type="button" className={cn(ACTION, 'flex-1 bg-primary text-primary-on')}>Try again</button><a href="tel:999" onClick={stop} className={cn(ACTION, 'bg-tint text-danger')}><Phone className="h-5 w-5" aria-hidden="true" />999</a></div>
  </section>
);
const Dots = () => <p role="status" className="flex items-center gap-2 text-muted"><span className="flex gap-1" aria-hidden="true">{[0, 1, 2].map((n) => <span key={n} className="h-2 w-2 animate-pulse rounded-full bg-primary" style={{ animationDelay: `${n * 160}ms` }} />)}</span>Thinking</p>;
const Actions = ({ of, className }) =>
  of?.length ? (
    <div className={cn('flex flex-wrap gap-2', className)}>
      {of.includes('dangers') && <button type="button" className={cn('flex min-h-touch items-center gap-2 rounded-full bg-tint px-4 font-semibold text-primary', PRESS)}><MapPinned className="h-5 w-5" aria-hidden="true" />See dangers</button>}
      {of.includes('ride') && <button type="button" className={cn('flex min-h-touch items-center gap-2 rounded-full bg-tint px-4 font-semibold text-primary', PRESS)}><CarFront className="h-5 w-5" aria-hidden="true" />Start a ride</button>}
    </div>
  ) : null;

/** The writing field takes the place of the tabs. SOS stays exactly where it always is. */
const Bottom = ({ onSend, className }) => {
  const [text, setText] = useState('');
  const send = (event) => { event.preventDefault(); if (text.trim()) onSend(text.trim()); setText(''); };
  return (
    <div className={cn('flex shrink-0 items-center gap-2.5 px-3 pb-3 pt-2', className)}>
      <form onSubmit={send} className="flex h-16 min-w-0 flex-1 items-center gap-1 rounded-full bg-surface pl-5 pr-2 shadow-float focus-within:outline focus-within:outline-[3px] focus-within:outline-primary">
        <input value={text} onChange={(event) => setText(event.target.value)} aria-label="Your question" placeholder="Ask anything" enterKeyHint="send" autoComplete="off" className="h-full min-w-0 flex-1 bg-transparent text-body outline-none placeholder:text-muted" />
        <button type="submit" aria-label="Send" disabled={!text.trim()} className={cn('grid h-12 w-12 shrink-0 place-items-center rounded-full bg-primary text-primary-on disabled:bg-tint disabled:text-muted', PRESS)}><ArrowUp className="h-6 w-6" aria-hidden="true" /></button>
      </form>
      <SosButton countdown={null} press={() => {}} className="h-16 w-16" />
    </div>
  );
};

const useTalk = () => {
  const [talk, setTalk] = useState(TALKS[state] || []);
  const timer = useRef();
  const end = useRef(null);
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [talk]);
  const send = (text) => {
    const danger = /follow|unsafe|danger|scared|ভয়|বিপদ/i.test(text) && !/^Dangers near/.test(text);
    clearTimeout(timer.current);
    setTalk((old) => [...old.filter((m) => !m.wait), { me: true, text }, { wait: true, danger }]);
    timer.current = setTimeout(() => setTalk((old) => [...old.slice(0, -1), { text: danger ? TALKS.danger[1].text : TALKS.answer[1].text, danger, actions: ['dangers'] }]), 1500);
  };
  return { talk, send, end, restart: () => setTalk([]) };
};
const lastDanger = (talk) => talk.findLastIndex((m) => m.danger);

/* A: a talk, like the chat apps people already use */
const Talk = ({ talk, end }) => (
  <div className="space-y-3">
    {talk.map((m, i) => m.me ? (
      <p key={i} className="ml-auto w-fit max-w-[82%] whitespace-pre-wrap break-words rounded-[22px] rounded-br-[6px] bg-primary px-4 py-3 text-primary-on">{m.text}</p>
    ) : (
      <div key={i} className="space-y-3">
        {i === lastDanger(talk) && <DangerCard />}
        {m.failed ? <Failed /> : <div className="w-fit max-w-[88%] rounded-[22px] rounded-bl-[6px] bg-surface px-4 py-3 shadow-raise">{m.wait ? <Dots /> : <p className="whitespace-pre-wrap break-words">{m.text}</p>}</div>}
        <Actions of={m.actions} />
      </div>
    ))}
    <div ref={end} />
  </div>
);
const Hello = () => <><p className="text-title leading-snug">What do you need?</p><p className="pt-1 text-muted">In danger? Do not write. <a href="tel:999" onClick={stop} className="inline-flex min-h-touch items-center font-bold text-danger underline">Call 999</a></p></>;
const Chips = ({ send }) => (
  <div className="flex flex-wrap gap-2">{ASKS.map(({ id, text }) => { const Icon = ICONS[id]; return <button key={id} type="button" onClick={() => send(text)} className={cn('flex min-h-touch items-center gap-2 rounded-full bg-surface px-4 font-semibold shadow-raise', PRESS)}><Icon className="h-5 w-5 text-primary" aria-hidden="true" />{text}</button>; })}</div>
);
const VersionA = () => {
  const { talk, send, end, restart } = useTalk();
  return (
    <div className="page-light flex h-[100dvh] flex-col text-ink">
      <Top hasTalk={talk.length > 0} onRestart={restart} />
      <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-3 pt-2">
        {talk.length ? <Talk talk={talk} end={end} /> : <div className="flex min-h-full flex-col justify-end gap-4"><div><Hello /></div><Chips send={send} /></div>}
      </main>
      <Bottom onSend={send} />
    </div>
  );
};

/* B: four big choices first; then one question and one large answer at a time */
const Tiles = ({ send }) => (
  <div className="grid grid-cols-2 gap-3">
    {ASKS.map(({ id, text }) => { const Icon = ICONS[id]; return <button key={id} type="button" onClick={() => send(text)} className={cn(CARD, 'flex min-h-[132px] flex-col justify-between p-4 text-left', PRESS)}><span className="grid h-12 w-12 place-items-center rounded-full bg-tint text-primary"><Icon className="h-6 w-6" aria-hidden="true" /></span><span className="font-bold leading-snug">{text}</span></button>; })}
  </div>
);
const VersionB = () => {
  const { talk, send, restart } = useTalk();
  const question = talk.findLast((m) => m.me);
  const answer = talk.at(-1);
  const [showsOld, setShowsOld] = useState(false);
  const old = talk.slice(0, -2);
  return (
    <div className="page-light flex h-[100dvh] flex-col text-ink">
      <Top hasTalk={talk.length > 0} onRestart={restart} />
      <main className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 pb-3 pt-2">
        {!talk.length && (
          <>
            <section className="surface-deep streets overflow-hidden rounded-sheet p-5 shadow-float">
              <h2 className="text-alert">What do you need?</h2>
              <p className="pt-1 text-deep-muted">In danger? Do not write, call.</p>
              <a href="tel:999" onClick={stop} className={cn(ACTION, 'mt-4 w-fit border-2 border-white bg-sos text-sos-on')}><Phone className="h-5 w-5" aria-hidden="true" />Call 999</a>
            </section>
            <Tiles send={send} />
          </>
        )}
        {talk.length > 0 && (
          <>
            {old.length > 0 && <button type="button" aria-expanded={showsOld} onClick={() => setShowsOld(!showsOld)} className="min-h-touch cursor-pointer font-semibold text-primary underline underline-offset-4">{showsOld ? 'Hide earlier answers' : 'Earlier answers'}</button>}
            {showsOld && <Talk talk={old} />}
            {answer.danger && <DangerCard />}
            {answer.failed ? <><p className={cn(CARD, 'break-words px-5 py-4 font-semibold')}>{question.text}</p><Failed /></> : (
              <section className={cn(CARD, 'overflow-hidden')}>
                <h2 className="break-words bg-tint px-5 py-4 font-semibold leading-snug">{question.text}</h2>
                <div className="p-5">{answer.wait ? <Dots /> : <p className="whitespace-pre-wrap break-words text-lead font-medium leading-[1.55]">{answer.text}</p>}<Actions of={answer.actions} className="pt-4" /></div>
              </section>
            )}
          </>
        )}
      </main>
      <Bottom onSend={send} />
    </div>
  );
};

/* C: a sheet over the page you were on, so the map stays in sight */
const VersionC = () => {
  const { talk, send, end, restart } = useTalk();
  return (
    <div className="page-light flex h-[100dvh] flex-col text-ink">
      <div aria-hidden="true" className="streets relative h-[24dvh] shrink-0 overflow-hidden bg-tint"><MapBehind /></div>
      <section aria-label="Your Prohori" className="relative z-10 -mt-6 flex min-h-0 flex-1 flex-col rounded-t-sheet bg-page shadow-sheet">
        <Top hasTalk={talk.length > 0} onRestart={restart} />
        <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-3 pt-1">
          {talk.length ? <Talk talk={talk} end={end} /> : <><Hello /><div className="-mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-3 pt-4">{ASKS.map(({ id, text }) => { const Icon = ICONS[id]; return <button key={id} type="button" onClick={() => send(text)} className={cn(CARD, 'flex min-h-[120px] w-[138px] shrink-0 snap-start flex-col justify-between p-4 text-left', PRESS)}><Icon className="h-6 w-6 text-primary" aria-hidden="true" /><span className="font-bold leading-snug">{text}</span></button>; })}</div></>}
        </main>
        <Bottom onSend={send} />
      </section>
    </div>
  );
};
const MapBehind = () => (
  <svg viewBox="0 0 390 200" preserveAspectRatio="xMidYMid slice" className="h-full w-full"><path d="M-10 150C80 130 120 60 210 70S330 120 400 30" fill="none" stroke="rgb(var(--c-primary))" strokeWidth="6" strokeLinecap="round" /><circle cx="210" cy="70" r="15" fill="rgb(var(--c-primary))" stroke="white" strokeWidth="4" /><path d="M300 30l14 14-14 14-14-14z" fill="rgb(var(--c-hazard))" /></svg>
);

/* The police report: the same in every sample, for operators and admins only */
const Pick = ({ label, options, value, onChange }) => (
  <fieldset><legend className="pb-2 font-bold">{label}</legend><div className="grid grid-cols-2 gap-2">{options.map((name) => <button key={name} type="button" aria-pressed={value === name} onClick={() => onChange(name)} className={cn('min-h-control rounded-control px-2 font-semibold', value === name ? 'bg-primary text-primary-on' : 'bg-tint text-ink', PRESS)}>{name}</button>)}</div></fieldset>
);
const Report = () => {
  const [time, setTime] = useState('7 days');
  const [level, setLevel] = useState('Serious only');
  const [photos, setPhotos] = useState(true);
  const count = state === 'none' ? 0 : level === 'Serious only' ? 4 : 11;
  return (
    <div className="page-light flex h-[100dvh] flex-col text-ink">
      <header className="flex shrink-0 items-center gap-3 px-4 pb-2 pt-3"><h1 className="min-w-0 flex-1 text-title">Report for police</h1><Round icon={X} label="Close" onClick={stop} /></header>
      <main className="min-h-0 flex-1 space-y-5 overflow-y-auto px-4 pb-4 pt-2">
        <label className="block font-bold">Area<select className="mt-2 block h-[52px] w-full cursor-pointer rounded-control border border-edge bg-surface px-4 text-body font-medium"><option>All areas</option><option>Dhanmondi</option><option>Mirpur</option></select></label>
        <Pick label="Reported in the last" options={['24 hours', '7 days', '30 days', 'Any time']} value={time} onChange={setTime} />
        <Pick label="Which reports" options={['Serious only', 'All']} value={level} onChange={setLevel} />
        <label className={cn(CARD, 'flex min-h-control cursor-pointer items-center gap-3 px-4 font-semibold')}><span className="flex-1 py-3">Add links to photos</span><input type="checkbox" checked={photos} onChange={() => setPhotos(!photos)} className="h-6 w-6 accent-[rgb(var(--c-primary))]" /></label>
      </main>
      <footer className="shrink-0 bg-surface px-4 pb-4 pt-3 shadow-sheet">
        <p role="status" className="flex items-center gap-2 pb-3"><ShieldAlert className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />{count ? <span><b>{count} reports</b> go into the PDF</span> : 'No reports match. Choose a longer time or all reports.'}</p>
        <button type="button" disabled={!count} className={cn(ACTION, 'w-full bg-primary text-primary-on disabled:bg-tint disabled:text-muted')}><Download className="h-5 w-5" aria-hidden="true" />Save as PDF</button>
      </footer>
    </div>
  );
};

const Version = { a: VersionA, b: VersionB, c: VersionC }[version];
createRoot(document.getElementById('root')).render(['report', 'none'].includes(state) ? <Report /> : <Version />);
