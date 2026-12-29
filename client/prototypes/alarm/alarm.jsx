// Preview only: three looks for Panic, the PIN and the guardian's alert. Sample data, no API calls, nothing is sent.
// Query: v=a|b|c, s=<state in samples.js>
import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { AlertTriangle, ArrowLeft, Check, CheckCircle2, Clock, Delete, Image, Loader2, LocateOff, Mail, MapPin, Minus, Navigation, Phone, PhoneCall, MessageSquare, X } from 'lucide-react';
import './preview.css';
import HomeMap from '../../src/components/home/HomeMap';
import { AuthContext } from '../../src/context/AuthContext';
import { cn } from '../../src/utils/cn';
import { DELIVERY, END, FACE, HERE, PERSON, ROUTE, YOU } from './samples';

const query = new URLSearchParams(location.search);
const version = query.get('v') || 'a';
const first = query.get('s') || 'count';
const GUARDIAN = ['alert', 'old', 'noloc', 'quiet', 'over'];
const PRESS = 'cursor-pointer touch-manipulation select-none transition-transform duration-quick ease-settle enabled:active:scale-[0.96]';
const BUTTON = cn(PRESS, 'flex items-center justify-center gap-2 rounded-control px-4 text-center font-bold active:scale-[0.96]');
const RED = { '--c-primary': 'var(--c-sos)' };
const stay = (event) => event.preventDefault();

/* Words and facts */
const CHANNELS = [['sms', 'SMS', MessageSquare], ['call', 'Phone call', PhoneCall], ['email', 'Email', Mail]];
const people = (n) => (n === 1 ? 'To 1 guardian' : `To ${n} guardians`);
const status = (f) => {
  if (f.view === 'sending') return { title: 'Sending your alarm', line: 'Keep this screen open.' };
  if (f.view === 'failed') return { title: 'Your alarm may not have been sent', line: 'We could not confirm that anyone was told. Call 999.', bad: true };
  if (f.view === 'none') return { title: 'No guardian was reached', line: 'No SMS, call or email went out. Call 999.', bad: true };
  if (f.view === 'partial') return { title: 'Alarm partly sent', line: 'Not every way worked. Your location went with it.' };
  return { title: 'Alarm sent', line: 'Your location went with it.' };
};

/* Shared pieces */
const Face = ({ className = 'h-14 w-14' }) => <img src={FACE} alt="" className={cn('shrink-0 rounded-full border-[3px] border-white object-cover shadow-float', className)} />;
const Plate = ({ className }) => <span className={cn('inline-block rounded-md border-2 border-ink bg-white px-2 py-0.5 text-center font-extrabold leading-snug tracking-wide text-[#10182c]', className)}>{PERSON.plate}</span>;
const Call999 = ({ className, big = true, label = 'Call 999' }) => <a href="tel:999" onClick={stay} className={cn(BUTTON, 'sheen bg-sos text-sos-on', big ? 'min-h-urgent text-lead' : 'min-h-control', className)}><Phone className="h-5 w-5" aria-hidden="true" />{label}</a>;
const Map = ({ faded, topInset = 60, ride }) => (
  <AuthContext.Provider value={{ user: { name: PERSON.name, avatarUrl: FACE } }}>
    <div className="h-full" style={ride ? undefined : RED}><HomeMap you={YOU} isLive={!faded} isFaded={faded} end={ride ? END : undefined} route={ride ? ROUTE : []} topInset={topInset} /></div>
  </AuthContext.Provider>
);
const Retry = ({ f, className }) => <button type="button" onClick={() => f.show('sending')} className={cn(BUTTON, 'min-h-control border border-line bg-surface text-ink', className)}>Try sending again</button>;

const usePin = (f) => {
  const [pin, setPin] = useState(first === 'checking' ? '••••' : '');
  const busy = f.view === 'checking';
  const enter = (next) => {
    if (busy) return;
    setPin(next);
    if (next.length === 4) f.check(next, () => setPin(''));
  };
  return { pin, busy, wrong: f.wrong && !pin, add: (n) => pin.length < 4 && enter(pin + n), back: () => enter(pin.slice(0, -1)), enter };
};
/** The result keeps its place, so nothing jumps. */
const PinNote = ({ p, idle = 'It turns off when the 4th digit is in.', className }) => (
  <p role="status" className={cn('flex min-h-6 items-center justify-center gap-1.5 text-small', p.wrong ? 'font-bold text-danger' : 'text-muted', className)}>
    {p.busy ? <><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />Checking PIN</> : p.wrong ? <><AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />Wrong PIN. The alarm is still on.</> : idle}
  </p>
);
const Dots = ({ p }) => (
  <div className="flex justify-center gap-4" role="img" aria-label={`${p.pin.length} of 4 digits entered`}>
    {[0, 1, 2, 3].map((i) => <span key={i} className={cn('h-4 w-4 rounded-full border-2 transition-[background-color,border-color] duration-quick', i < p.pin.length ? 'border-primary bg-primary' : p.wrong ? 'border-danger' : 'border-edge')} />)}
  </div>
);
const Keypad = ({ p, tall }) => {
  const key = cn(PRESS, 'grid place-items-center rounded-control bg-tint text-title font-bold text-ink disabled:opacity-50', tall ? 'h-[clamp(52px,10dvh,76px)]' : 'h-12');
  return (
    <div className="grid grid-cols-3 gap-2" role="group" aria-label="PIN keys">
      {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => <button key={n} type="button" disabled={p.busy} onClick={() => p.add(String(n))} className={key}>{n}</button>)}
      <span />
      <button type="button" disabled={p.busy} onClick={() => p.add('0')} className={key}>0</button>
      <button type="button" disabled={p.busy} onClick={p.back} aria-label="Delete digit" className={cn(key, 'bg-transparent')}><Delete className="h-6 w-6" aria-hidden="true" /></button>
    </div>
  );
};

/* The ride behind and after the alarm. A stand-in for the real page. */
const Ride = ({ note, close }) => (
  <div className="page-light relative flex h-full flex-col">
    <div className="min-h-0 flex-1"><Map ride topInset={96} /></div>
    <div className="surface-deep streets m-4 rounded-sheet p-5 shadow-float"><p className="text-deep-muted">On the way to {PERSON.to}</p><p className="text-alert font-extrabold">About 14 min left</p></div>
    {note && <div role="status" className="glass animate-rise absolute inset-x-4 top-4 z-[1001] flex items-center gap-3 rounded-sheet p-4 shadow-float"><CheckCircle2 className="h-7 w-7 shrink-0 text-primary" aria-hidden="true" /><span className="min-w-0 flex-1"><b className="block">{note[0]}</b><span className="text-small text-muted">{note[1]}</span></span><button type="button" aria-label="Close message" onClick={close} className="grid h-11 w-11 shrink-0 cursor-pointer place-items-center"><X className="h-5 w-5" /></button></div>}
  </div>
);

/* A: the whole screen turns red, then becomes one calm page with the phone's own keyboard */
const A = ({ f }) => {
  const p = usePin(f);
  if (f.view === 'count') {
    return (
      <div className="relative isolate flex h-full flex-col overflow-hidden bg-sos p-5 text-sos-on">
        <div className="absolute inset-0 -z-10 origin-bottom bg-black/25 transition-transform duration-1000 ease-linear" style={{ transform: `scaleY(${1 - (f.left - 1) / 10})` }} aria-hidden="true" />
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center text-center">
          <p className="text-title font-bold">Alarm goes out in</p>
          <p className="text-[clamp(7rem,34dvh,14rem)] font-extrabold leading-none tabular-nums tracking-[-0.04em]" role="timer">{f.left}</p>
          <p className="max-w-[17rem]">Your guardians get an SMS, a call and an email with your location.</p>
        </div>
        <button type="button" onClick={() => f.show('sending')} className={cn(BUTTON, 'mb-3 min-h-control border-2 border-white/70')}>Send now</button>
        <button type="button" onClick={() => f.show('cancelled')} className={cn(BUTTON, 'min-h-[88px] bg-white text-title text-sos')}>Cancel</button>
      </div>
    );
  }
  const s = status(f), counts = f.delivery;
  return (
    <div className="flex h-full flex-col overflow-y-auto">
      <div className="relative bg-sos px-5 pb-6 pt-6 text-sos-on">
        <h1 className="flex items-center gap-3 text-alert font-extrabold leading-tight">{f.view === 'sending' && <Loader2 className="h-7 w-7 shrink-0 animate-spin" aria-hidden="true" />}{s.title}</h1>
        <p className="mt-1">{s.line}</p>
        {counts && <ul className="mt-4 grid grid-cols-3 gap-2">{CHANNELS.map(([key, name, Icon]) => <li key={key} className={cn('rounded-control px-2 py-2.5 text-center text-small', counts[key] ? 'bg-white text-[#10182c]' : 'border-2 border-white/70')}><Icon className="mx-auto mb-1 h-5 w-5" aria-hidden="true" /><b className="block">{name}</b>{counts[key] ? `Sent to ${counts[key]}` : 'Not sent'}</li>)}</ul>}
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex gap-3">{s.bad && <Retry f={f} className="flex-1 px-2" />}<Call999 className="flex-1" /></div>
        <div className="rounded-sheet bg-surface p-5 shadow-raise">
          <label htmlFor="pin" className="block text-center text-lead font-bold">Safe now? Enter your PIN</label>
          <input id="pin" inputMode="numeric" type="password" autoComplete="off" maxLength={4} value={p.pin} readOnly={p.busy} aria-invalid={p.wrong || undefined} onChange={(e) => p.enter(e.target.value.replace(/\D/g, ''))} className="my-3 block h-16 w-full rounded-control border-[1.5px] border-edge bg-surface text-center text-[2rem] tracking-[0.5em] indent-[0.5em] text-ink focus-visible:border-primary focus-visible:outline-none focus-visible:shadow-[0_0_0_4px_rgb(var(--c-primary)/0.18)] aria-[invalid=true]:border-danger" />
          <PinNote p={p} idle="The alarm stops when all 4 digits are in." />
        </div>
      </div>
    </div>
  );
};

/* B: the ride's map stays, everything happens in one sheet with its own keys */
const B = ({ f }) => {
  const p = usePin(f), s = status(f), counting = f.view === 'count';
  return (
    <div className="relative flex h-full flex-col">
      <div className="lift min-h-[64px] flex-1"><Map topInset={40} /></div>
      <div className="z-[1001] -mt-6 rounded-t-sheet bg-surface p-5 shadow-sheet">
        {counting ? (
          <>
            <div className="flex items-center gap-4">
              <div className="relative grid h-28 w-28 shrink-0 place-items-center">
                <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden="true"><circle cx="50" cy="50" r="44" fill="none" stroke="rgb(var(--c-line))" strokeWidth="9" /><circle cx="50" cy="50" r="44" fill="none" stroke="rgb(var(--c-sos))" strokeWidth="9" strokeLinecap="round" pathLength="10" strokeDasharray="10" strokeDashoffset={10 - f.left} style={{ transition: 'stroke-dashoffset 1s linear' }} /></svg>
                <span className="text-[3.25rem] font-extrabold leading-none tabular-nums" role="timer">{f.left}</span>
              </div>
              <div className="min-w-0"><h1 className="text-title">Alarm goes out soon</h1><p className="mt-1 text-small text-muted">SMS, call and email to your guardians, with this location.</p></div>
            </div>
            <button type="button" onClick={() => f.show('cancelled')} className={cn(BUTTON, 'sheen mt-5 min-h-[80px] w-full bg-primary text-title text-primary-on')}>Cancel</button>
            <button type="button" onClick={() => f.show('sending')} className={cn(BUTTON, 'mt-2 min-h-control w-full text-sos')}>Send now</button>
          </>
        ) : (
          <>
            <div className="flex items-start gap-3">
              <span className={cn('grid h-11 w-11 shrink-0 place-items-center rounded-full', s.bad ? 'bg-hazard text-hazard-on' : 'bg-primary text-primary-on')}>{f.view === 'sending' ? <Loader2 className="h-6 w-6 animate-spin" /> : s.bad ? <AlertTriangle className="h-6 w-6" /> : <Check className="h-6 w-6" strokeWidth={3} />}</span>
              <div className="min-w-0 flex-1"><h1 className="text-lead font-bold leading-snug">{s.title}</h1><p className="text-small text-muted">{f.delivery && !s.bad ? CHANNELS.map(([key, name]) => `${name}: ${f.delivery[key] ? `sent to ${f.delivery[key]}` : 'not sent'}`).join('. ') : s.line}</p></div>
            </div>
            <div className="mb-4 mt-3 flex gap-2">{s.bad && <Retry f={f} className="flex-1 px-2 text-small" />}<Call999 big={false} className="flex-1" /></div>
            <p className="mb-3 text-center font-bold">Safe now? Enter your PIN</p>
            <Dots p={p} /><PinNote p={p} idle="" className="my-1" /><Keypad p={p} />
          </>
        )}
      </div>
    </div>
  );
};

/* C: one list says what will happen, then ticks itself off. The PIN has its own page */
const C = ({ f }) => {
  const [asking, setAsking] = useState(['wrong', 'checking'].includes(first));
  const p = usePin(f), s = status(f), counting = f.view === 'count';
  if (asking && !counting) {
    return (
      <div className="page-light flex h-full flex-col p-4">
        <button type="button" onClick={() => setAsking(false)} className="flex min-h-touch cursor-pointer items-center gap-2 self-start pr-4 font-semibold"><ArrowLeft className="h-5 w-5" aria-hidden="true" />Back</button>
        <div className="flex min-h-0 flex-1 flex-col justify-center gap-3 text-center"><h1 className="text-alert font-extrabold">Enter your PIN</h1><p className="text-muted">Your guardians will see that the alarm is over.</p><div className="pt-3"><Dots p={p} /></div><PinNote p={p} idle="" /></div>
        <Keypad p={p} tall />
      </div>
    );
  }
  const step = (key) => (counting ? 'wait' : f.view === 'sending' ? 'busy' : f.delivery?.[key] ? 'done' : 'bad');
  return (
    <div className="surface-deep streets flex h-full flex-col p-5">
      <div className="flex items-center gap-4">
        {counting && <span className="grid h-24 w-24 shrink-0 place-items-center rounded-full bg-white text-[3.25rem] font-extrabold leading-none tabular-nums text-sos" role="timer">{f.left}</span>}
        <div className="min-w-0"><h1 className="text-alert font-extrabold leading-tight">{counting ? `${f.left === 1 ? 'second' : 'seconds'} until the alarm` : s.title}</h1>{!counting && <p className="mt-1 text-deep-muted">{s.line}</p>}</div>
      </div>
      <div className="flex min-h-0 flex-1 items-center overflow-y-auto py-3">
        <ol className="relative w-full before:absolute before:bottom-8 before:left-[21px] before:top-8 before:border-l-2 before:border-dashed before:border-deep-on/40">
          {CHANNELS.map(([key, name, Icon]) => {
            const now = step(key);
            return (
              <li key={key} className="relative flex min-h-[clamp(56px,11dvh,84px)] items-center gap-4">
                <span className={cn('grid h-11 w-11 shrink-0 place-items-center rounded-full border-2', now === 'done' ? 'border-white bg-white text-primary' : now === 'bad' ? 'border-hazard bg-hazard text-hazard-on' : 'border-deep-on/60 bg-deep text-deep-on')}>{now === 'busy' ? <Loader2 className="h-5 w-5 animate-spin" /> : now === 'done' ? <Check className="h-6 w-6" strokeWidth={3} /> : now === 'bad' ? <X className="h-6 w-6" strokeWidth={3} /> : <Icon className="h-5 w-5" />}</span>
                <span><b className="block text-lead leading-tight">{name}</b><span className="text-small text-deep-muted">{{ wait: 'To your guardians, with your location', busy: 'Sending', done: people(f.delivery?.[key]), bad: f.view === 'failed' ? 'Not confirmed' : 'Not sent' }[now]}</span></span>
              </li>
            );
          })}
        </ol>
      </div>
      {counting ? (
        <><button type="button" onClick={() => f.show('sending')} className={cn(BUTTON, 'mb-3 min-h-control border-2 border-deep-on/60')}>Send now</button><button type="button" onClick={() => f.show('cancelled')} className={cn(BUTTON, 'min-h-[88px] bg-white text-title text-deep')}>Cancel</button></>
      ) : (
        <div className="space-y-3">{s.bad && <Retry f={f} className="w-full" />}<Call999 className="border-2 border-white" /><button type="button" onClick={() => setAsking(true)} className={cn(BUTTON, 'min-h-urgent w-full bg-white text-lead text-deep')}>I'm safe, turn it off</button></div>
      )}
    </div>
  );
};

/* Guardian */
const about = (view) => ({
  title: view === 'over' ? `${PERSON.first} turned the alarm off` : view === 'quiet' ? `${PERSON.first} may be in danger` : `${PERSON.first} needs help`,
  where: view === 'noloc' ? 'Location not known' : HERE,
  when: view === 'old' ? 'Last seen here 14 min ago' : view === 'noloc' ? 'The phone sent no location' : 'Live, updated just now',
  Icon: view === 'noloc' ? LocateOff : view === 'old' ? Clock : MapPin,
});
const GuardMap = ({ view, topInset }) => (view === 'noloc' ? <div className="streets grid h-full place-content-center justify-items-center gap-2 bg-tint px-8 text-center text-muted"><LocateOff className="h-8 w-8" aria-hidden="true" /><p>No location yet. It shows here when the phone sends one.</p></div> : <Map faded={view === 'old'} topInset={topInset} />);
const Forced = ({ className }) => <p className={cn('flex gap-2 rounded-control bg-hazard p-3 text-left text-small font-semibold text-hazard-on', className)}><AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />{PERSON.first} may be forced to look safe. Do not call or text this phone. Call 999.</p>;
const Actions = ({ view }) => {
  const quiet = view === 'quiet', noMap = view === 'noloc';
  const call = !quiet && <a href="tel:" onClick={stay} className={cn(BUTTON, 'sheen min-h-urgent bg-primary text-lead text-primary-on')}><Phone className="h-5 w-5" aria-hidden="true" />Call {PERSON.first}</a>;
  return (
    <div className="space-y-2">
      {call}
      <div className="flex gap-2">{quiet && <Call999 className="flex-1" />}{!noMap && <a href="#map" onClick={stay} className={cn(BUTTON, 'min-h-control flex-1 border border-line bg-surface text-ink')}><Navigation className="h-5 w-5" aria-hidden="true" />Open map</a>}{!quiet && <Call999 big={false} className="flex-1" />}</div>
    </div>
  );
};
const Evidence = () => <button type="button" className="flex min-h-touch cursor-pointer items-center gap-2 text-small font-semibold text-primary"><Image className="h-5 w-5" aria-hidden="true" />2 photos, 1 sound clip</button>;
const Hide = ({ className, f }) => <button type="button" onClick={() => f.show('over')} aria-label="Make smaller" className={cn('grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-full', className)}><Minus className="h-6 w-6" /></button>;
const Over = () => (
  <div className="page-light flex h-full flex-col items-center justify-center gap-3 p-6 text-center"><Face className="h-24 w-24" /><h1 className="text-alert font-extrabold">{about('over').title}</h1><p className="text-muted">With the PIN, at 10:41 pm. Call to be sure.</p><a href="tel:" onClick={stay} className={cn(BUTTON, 'sheen mt-3 min-h-urgent w-full bg-primary text-lead text-primary-on')}><Phone className="h-5 w-5" aria-hidden="true" />Call {PERSON.first}</a><button type="button" className={cn(BUTTON, 'min-h-control w-full border border-line bg-surface')}>Close</button></div>
);
const Guardian = ({ f }) => {
  const { view } = f, t = about(view);
  if (view === 'over') return <Over />;
  if (version === 'a') {
    return (
      <div className="flex h-full flex-col">
        <div className="bg-sos p-4 text-sos-on"><div className="flex items-center gap-3"><Face className="h-16 w-16" /><div className="min-w-0 flex-1"><h1 className="text-title font-extrabold leading-tight">{t.title}</h1><p>Panic alarm, 2 min ago</p></div><Hide f={f} /></div>{view === 'quiet' && <Forced className="mt-3" />}</div>
        <div className="min-h-[110px] flex-1"><GuardMap view={view} topInset={40} /></div>
        <div className="space-y-3 bg-page p-4"><div className="flex items-start gap-3"><t.Icon className="mt-0.5 h-6 w-6 shrink-0 text-sos" aria-hidden="true" /><p><b className="block">{t.where}</b><span className="text-small text-muted">{t.when}</span></p></div><div className="flex flex-wrap items-center gap-x-3 gap-y-1"><b>{PERSON.vehicle}</b><Plate className="text-small" /><Evidence /></div><Actions view={view} /></div>
      </div>
    );
  }
  if (version === 'b') {
    return (
      <div className="relative flex h-full flex-col">
        <div className="lift min-h-[120px] flex-1"><GuardMap view={view} topInset={90} /></div>
        <div className="absolute inset-x-3 top-3 z-[1001] flex items-center gap-3 rounded-sheet bg-sos py-2 pl-4 pr-2 text-sos-on shadow-float"><div className="min-w-0 flex-1"><h1 className="text-lead font-extrabold leading-tight">{t.title}</h1><p className="text-small">Panic alarm, 2 min ago</p></div><Hide f={f} /></div>
        <div className="z-[1001] -mt-6 space-y-3 rounded-t-sheet bg-surface p-4 shadow-sheet">
          {view === 'quiet' && <Forced />}
          <div className="flex items-center gap-3"><Face /><p className="min-w-0"><b className="block truncate text-lead">{t.where}</b><span className="text-small text-muted">{t.when}</span></p></div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1"><b>{PERSON.vehicle}</b><Plate className="text-small" /><Evidence /></div>
          <Actions view={view} />
        </div>
      </div>
    );
  }
  const row = 'flex min-h-14 items-center gap-3 py-2';
  return (
    <div className="page-light flex h-full flex-col">
      <div className="flex items-center gap-3 p-4 pb-2"><span className="shrink-0 rounded-full bg-sos p-1"><Face className="h-14 w-14 !shadow-none" /></span><div className="min-w-0 flex-1"><h1 className="text-title font-extrabold leading-tight">{t.title}</h1><p className="font-semibold text-sos">Panic alarm, 2 min ago</p></div><Hide f={f} /></div>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-3">
        {view === 'quiet' && <Forced className="mb-3" />}
        <div className="rounded-sheet bg-surface p-4 pt-2 shadow-raise">
          <div className={row}><t.Icon className="h-6 w-6 shrink-0 text-sos" aria-hidden="true" /><p><b className="block">{t.where}</b><span className="text-small text-muted">{t.when}</span></p></div>
          <div className="h-[clamp(130px,24dvh,230px)] overflow-hidden rounded-control"><GuardMap view={view} topInset={40} /></div>
          <div className="mt-3 text-center"><p className="mb-1 text-small text-muted">In a {PERSON.vehicle}, going to {PERSON.to}</p><Plate className="w-full py-2 text-lead" /></div>
          <div className="-mb-2 mt-1"><Evidence /></div>
        </div>
      </div>
      <div className="bg-surface p-4 shadow-sheet"><Actions view={view} /></div>
    </div>
  );
};

function Sample() {
  const [view, setView] = useState(first === 'wrong' ? 'sent' : first);
  const [wrong, setWrong] = useState(first === 'wrong');
  const [left, setLeft] = useState(10);
  useEffect(() => {
    if (view !== 'count' || query.has('still')) return undefined;
    const timer = setTimeout(() => (left > 1 ? setLeft(left - 1) : setView('sending')), 1000);
    return () => clearTimeout(timer);
  }, [view, left]);
  useEffect(() => {
    if (view !== 'sending' || first === 'sending') return undefined;
    const timer = setTimeout(() => setView('sent'), 1600);
    return () => clearTimeout(timer);
  }, [view]);
  const check = (pin, clear) => {
    const before = view;
    setView('checking');
    setTimeout(() => {
      clear();
      setWrong(pin === '0000');
      setView(pin === '0000' ? before : 'off');
    }, 900);
  };
  const f = { view, wrong, left, delivery: DELIVERY[view], show: setView, check };
  const View = { a: A, b: B, c: C }[version];
  let page = <View f={f} />;
  if (GUARDIAN.includes(view)) page = <Guardian f={f} />;
  if (view === 'off') page = <Ride note={['Alarm is off', 'Your guardians were told.']} close={() => setView('ride')} />;
  if (view === 'cancelled') page = <Ride note={['Alarm cancelled', 'Nothing was sent.']} close={() => setView('ride')} />;
  if (view === 'ride') page = <Ride />;
  return <main className="h-[100dvh] overflow-hidden bg-page text-ink">{page}</main>;
}
createRoot(document.getElementById('root')).render(<Sample />);
