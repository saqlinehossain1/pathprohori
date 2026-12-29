// Preview only: three alerts pages in the blue look. Sample data, no API calls, nothing is sent and nobody is called.
// Query: v=a|b|c, s=<state in samples.js>
import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import L from 'leaflet';
import { AlertTriangle, Bell, CarFront, Check, CheckCheck, ChevronDown, Image, LocateOff, LogOut, MapPin, Navigation, Phone, Radio, Route, Siren, Timer } from 'lucide-react';
import './preview.css';
import Button from '../../src/components/common/Button';
import EmptyState from '../../src/components/common/EmptyState';
import ErrorState from '../../src/components/common/ErrorState';
import Skeleton from '../../src/components/common/Skeleton';
import HomeMap from '../../src/components/home/HomeMap';
import { Face } from '../../src/components/home/HomeParts';
import MicButton from '../../src/components/layout/MicButton';
import MobileBottomNav from '../../src/components/layout/MobileBottomNav';
import { FeedbackProvider, useConfirm, useToast } from '../../src/context/FeedbackContext';
import { VoiceContext } from '../../src/context/VoiceContext';
import { cn } from '../../src/utils/cn';
import { ago } from '../../src/utils/ago';
import { getAlerts, KINDS } from './samples';

const query = new URLSearchParams(location.search);
const version = query.get('v') || 'a';
const none = () => {};
const PRESS = 'cursor-pointer transition-transform duration-quick ease-settle active:scale-[0.96]';
const CARD = 'rounded-sheet bg-surface shadow-raise';
const BLUE = 'surface-deep streets overflow-hidden rounded-sheet shadow-float';
const ACTION = cn('flex min-h-control min-w-0 items-center justify-center gap-2 rounded-control px-3 text-center font-bold', PRESS);

const age = (a) => ago(Date.now() - a.minutes * 60000);
const levelOf = (a) => KINDS[a.kind].level;
const said = (a) => KINDS[a.kind].said || KINDS[a.kind].says;
const isAlarm = (a) => levelOf(a) === 'alarm';
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const first = (person) => person.name.split(' ')[0];
const dayOf = (a) => {
  const at = new Date(Date.now() - a.minutes * 60000);
  const days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(at).setHours(0, 0, 0, 0)) / 86400000);
  return days === 0 ? 'Today' : days === 1 ? 'Yesterday' : at.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' });
};
const byDay = (list) => list.reduce((days, a) => {
  const day = dayOf(a);
  if (days.at(-1)?.day !== day) days.push({ day, items: [] });
  days.at(-1).items.push(a);
  return days;
}, []);

/* Same road signs as on the Dangers page: shape, colour and word together. A finished alert has no warning colour. */
const ICONS = { panic: Siren, forced: Siren, route: Route, stop: Timer, unsafe: AlertTriangle, near: AlertTriangle, zoneIn: AlertTriangle, zoneOut: LogOut };
const SHAPES = {
  alarm: '<path d="M14 3h16l11 11v16L30 41H14L3 30V14Z" fill="rgb(var(--c-sos))" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>',
  warning: '<rect x="7" y="7" width="30" height="30" rx="5" transform="rotate(45 22 22)" fill="rgb(var(--c-hazard))" stroke="#fff" stroke-width="3"/>',
  over: '<circle cx="22" cy="22" r="18" fill="rgb(var(--c-tint))"/>',
};
const MARK = { alarm: 'rgb(var(--c-on-sos))', warning: 'rgb(var(--c-on-hazard))', over: 'rgb(var(--c-primary))' };
const Sign = ({ a, className = 'h-12 w-12' }) => {
  const Icon = ICONS[a.kind];
  const look = a.isActive ? levelOf(a) : 'over';
  return (
    <span className={cn('relative grid shrink-0 place-items-center', className)} aria-hidden="true">
      <svg viewBox="0 0 44 44" className="absolute inset-0 h-full w-full" dangerouslySetInnerHTML={{ __html: SHAPES[look] }} />
      <Icon className="relative h-[42%] w-[42%]" strokeWidth={2.5} style={{ color: MARK[look] }} />
    </span>
  );
};

/* Shared pieces */
const Header = () => (
  <header className="z-30 flex h-14 shrink-0 items-center gap-2 px-3">
    <span className="mr-auto flex min-w-0 items-center gap-2 pl-1">
      <img src="/brand/mark.webp" alt="" width="24" height="32" className="h-8 w-auto shrink-0" />
      <span className="truncate font-extrabold tracking-[-0.02em]">PathProhori</span>
    </span>
    <MicButton className="flex min-h-touch shrink-0 cursor-pointer items-center gap-2 rounded-full bg-surface px-4 text-small font-semibold shadow-raise" />
  </header>
);

const New = () => <span className="ml-1.5 inline-block rounded-full bg-primary px-2 align-middle text-small font-bold leading-5 text-primary-on">New</span>;

/** The one thing to do. Someone who may be forced is not called: their phone may be in the wrong hands. */
const MainAction = ({ a, className }) => {
  if (a.kind === 'forced') return <a href="#999" className={cn(ACTION, 'bg-sos text-sos-on', className)}><Phone className="h-5 w-5 shrink-0" aria-hidden="true" />Call 999</a>;
  if (a.person.phone) return <a href="#call" className={cn(ACTION, 'bg-primary text-primary-on', className)}><Phone className="h-5 w-5 shrink-0" aria-hidden="true" /><span className="truncate">Call {first(a.person)}</span></a>;
  return a.at ? <a href="#map" className={cn(ACTION, 'bg-primary text-primary-on', className)}><Navigation className="h-5 w-5 shrink-0" aria-hidden="true" />See where they are</a> : null;
};

const Facts = ({ a }) => (
  <div className="space-y-2">
    <p className="flex gap-2">{a.place ? <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-muted" aria-hidden="true" /> : <LocateOff className="mt-0.5 h-5 w-5 shrink-0 text-muted" aria-hidden="true" />}<span className="min-w-0 break-words">{a.place || 'Their phone sent no location'}</span></p>
    {a.ride && (
      <p className="flex gap-2">
        <CarFront className="mt-0.5 h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
        <span className="min-w-0 break-words">{a.ride} {a.plate && <b className="inline-block rounded-md border-2 border-[rgb(16_24_44)] bg-white px-1.5 text-small tracking-wide text-[rgb(16_24_44)]">{a.plate}</b>}</span>
      </p>
    )}
    {a.kind === 'forced' && <p className="rounded-control bg-hazard p-3 text-small font-semibold text-hazard-on">Someone may be forcing them to look safe. Do not call or text this phone.</p>}
  </div>
);

const Link = ({ icon: Icon, children, ...props }) => <button type="button" className={cn('flex min-h-touch items-center gap-2 font-bold text-primary', PRESS)} {...props}><Icon className="h-5 w-5" aria-hidden="true" />{children}</button>;
const More = ({ a, f, mapToo = true }) => (
  <div className="flex flex-wrap gap-x-6">
    {mapToo && a.at && (a.person.phone || a.kind === 'forced') && <Link icon={Navigation}>Open map</Link>}
    {isAlarm(a) && <Link icon={Image}>Photos and sound</Link>}
    {a.isActive && a.hasLive && <Link icon={Radio}>Live page</Link>}
    {a.isActive && <Link icon={Check} onClick={() => f.finish(a)}>It is over</Link>}
  </div>
);

/** A finished alert, or one for information: a quiet row that opens. */
const Row = ({ a, f, hasFace = true }) => {
  const isOpen = f.openId === a.id;
  return (
    <li>
      <button type="button" aria-expanded={isOpen} onClick={() => f.open(a.id)} className="flex min-h-[72px] w-full cursor-pointer items-center gap-3 px-4 py-2.5 text-left active:bg-tint">
        <span className="relative shrink-0">
          {hasFace ? <Face name={a.person.name} photo={a.person.photo} className="h-11 w-11" /> : <Sign a={a} className="h-10 w-10" />}
          {hasFace && <Sign a={a} className="!absolute -bottom-1.5 -right-2 h-7 w-7 rounded-full bg-surface" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className={cn('line-clamp-2 break-words', a.isNew ? 'font-bold' : 'font-medium')}>{hasFace ? `${a.person.name} ${said(a)}` : said(a).replace(/^./, (c) => c.toUpperCase())}{a.isNew && <New />}</span>
          <span className="block truncate text-small text-muted">{age(a)} · {a.detail || a.place}</span>
        </span>
        <ChevronDown className={cn('h-5 w-5 shrink-0 text-muted transition-transform duration-move', isOpen && 'rotate-180')} aria-hidden="true" />
      </button>
      {isOpen && <div className="animate-rise space-y-3 px-4 pb-3"><Facts a={a} />{a.person.phone && <MainAction a={{ ...a, kind: a.kind === 'forced' ? 'panic' : a.kind }} className="w-full" />}{isAlarm(a) && <More a={a} f={f} />}</div>}
    </li>
  );
};

const Earlier = ({ f, title = 'Earlier' }) => {
  const [limit, setLimit] = useState(12);
  if (!f.earlier.length) return null;
  return (
    <section>
      <div className="flex min-h-touch items-center justify-between pt-3">
        <h2 className="text-title">{title}</h2>
        {f.earlier.some((a) => a.isNew) && <Link icon={CheckCheck} onClick={f.readAll}>Mark all read</Link>}
      </div>
      {byDay(f.earlier.slice(0, limit)).map(({ day, items }) => (
        <div key={day}>
          <h3 className="pb-2 pt-3 text-small font-bold text-muted">{day}</h3>
          <ul className={cn(CARD, 'divide-y divide-line overflow-hidden')}>{items.map((a) => <Row key={a.id} a={a} f={f} />)}</ul>
        </div>
      ))}
      {f.earlier.length > limit && <Button variant="secondary" className="mt-3 w-full" onClick={() => setLimit(limit + 12)}>Show {Math.min(12, f.earlier.length - limit)} more</Button>}
    </section>
  );
};

const Nothing = ({ f }) => {
  if (f.loading) return <div role="status" className="space-y-3"><span className="sr-only">Loading alerts</span><Skeleton className="h-44 rounded-sheet" /><Skeleton className="h-20 rounded-sheet" /><Skeleton className="h-20 rounded-sheet" /></div>;
  if (f.failed) return <div className={CARD}><ErrorState title="Alerts did not load" message="Someone may need help and we cannot show it. Call them if you are worried." onRetry={() => f.show('list')} /></div>;
  return <div className={CARD}><EmptyState icon={Bell} title="No alerts yet" message="When someone you look after sends an alarm or feels unsafe, it shows up here." /></div>;
};

/** Says what this list knows, not that everyone is safe. */
const Quiet = ({ f }) => (
  <section className={cn(BLUE, 'p-5')}>
    <h2 className="text-title">No active alerts</h2>
    <p className="mt-0.5 text-deep-muted">The last one came {age(f.earlier[0])}, from {f.earlier[0].person.name}.</p>
  </section>
);
const Page = ({ children }) => <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-8 pt-1">{children}</div>;
const isEmpty = (f) => f.loading || f.failed || !f.all.length;

/* A: what needs you now as large cards, everything else by day. */
const NowCard = ({ a, f }) => (
  <li className="overflow-hidden rounded-sheet bg-surface shadow-float">
    <div className={cn('flex items-center gap-3 p-4', isAlarm(a) ? 'bg-sos text-sos-on' : 'bg-hazard text-hazard-on')}>
      <Face name={a.person.name} photo={a.person.photo} className="h-14 w-14 !border-white text-title" />
      <div className="min-w-0 flex-1">
        <h2 className="text-lead font-bold leading-snug"><span className="line-clamp-2 break-words">{a.person.name}</span>{KINDS[a.kind].says}</h2>
        <p className="text-small font-medium">{isAlarm(a) ? 'Alarm' : 'Warning'} · {age(a)}</p>
      </div>
      {React.createElement(ICONS[a.kind], { className: 'h-7 w-7 shrink-0', 'aria-hidden': true })}
    </div>
    <div className="space-y-3 p-4 pb-2"><Facts a={a} /><MainAction a={a} className="w-full" /><More a={a} f={f} /></div>
  </li>
);
const A = ({ f }) => (
  <Page>
    <h1 className="pb-3 text-title">Alerts</h1>
    {isEmpty(f) ? <Nothing f={f} /> : (
      <>
        {f.active.length ? <ul className="arrive space-y-3">{f.active.map((a) => <NowCard key={a.id} a={a} f={f} />)}</ul> : <Quiet f={f} />}
        <Earlier f={f} />
      </>
    )}
  </Page>
);

/* B: one card for each person, so five alerts about one ride are one thing to read. */
const PersonCard = ({ person, items, f }) => {
  const now = items.find((a) => a.isActive);
  const [isOpen, setIsOpen] = useState(query.get('s') === 'open' && Boolean(now));
  const latest = now || items[0];
  const rest = items.filter((a) => a !== now);
  const news = rest.filter((a) => a.isNew).length;
  return (
    <li className={cn(CARD, 'overflow-hidden', now && 'shadow-float')}>
      <div className="flex items-center gap-3 p-4 pb-3">
        <span className="relative shrink-0">
          <Face name={person.name} photo={person.photo} className={cn('h-14 w-14 text-title', now && (isAlarm(now) ? '!border-sos' : '!border-hazard'))} />
          {now && <Sign a={now} className="!absolute -bottom-2 -right-2 h-9 w-9" />}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="line-clamp-2 break-words text-lead font-bold leading-snug">{person.name}</h2>
          <p className={cn('text-small', now ? 'font-bold text-ink' : 'text-muted')}>{now ? `${KINDS[now.kind].says.replace(/^./, (c) => c.toUpperCase())} · ${age(now)}` : `Last alert ${age(latest)}`}</p>
        </div>
      </div>
      {now && <div className="space-y-3 px-4 pb-1"><Facts a={now} /><MainAction a={now} className="w-full" /><More a={now} f={f} /></div>}
      {rest.length > 0 && (
        <div className="border-t border-line">
          <button type="button" aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)} className="flex min-h-[52px] w-full cursor-pointer items-center gap-2 px-4 text-left font-semibold text-primary active:bg-tint">
            <span className="flex-1">{plural(rest.length, 'earlier alert', 'earlier alerts')}{news > 0 && <New />}</span>
            <ChevronDown className={cn('h-5 w-5 transition-transform duration-move', isOpen && 'rotate-180')} aria-hidden="true" />
          </button>
          {isOpen && <ul className="animate-rise divide-y divide-line border-t border-line">{rest.slice(0, 6).map((a) => <Row key={a.id} a={a} f={f} hasFace={false} />)}</ul>}
        </div>
      )}
    </li>
  );
};
const B = ({ f }) => {
  const people = [...Map.groupBy([...f.active, ...f.earlier], (a) => a.person.id).values()];
  const need = f.active.length ? new Set(f.active.map((a) => a.person.id)).size : 0;
  return (
    <Page>
      {isEmpty(f) ? <><h1 className="pb-3 text-title">Alerts</h1><Nothing f={f} /></> : (
        <>
          <section className={cn(BLUE, 'p-5')}>
            <h1 className="text-title"><span className="sr-only">Alerts. </span>{need ? `${plural(need, 'person needs', 'people need')} you` : 'No active alerts'}</h1>
            <p className="mt-0.5 text-deep-muted">Alerts from {plural(people.length, 'person', 'people')} in the last 7 days</p>
          </section>
          <ul className="arrive mt-3 space-y-3">{people.map((items) => <PersonCard key={items[0].person.id} person={items[0].person} items={items} f={f} />)}</ul>
        </>
      )}
    </Page>
  );
};

/* C: where they are first. Tap a face or a card, the other one follows. */
const facePin = (a, isChosen) => {
  const size = isChosen ? 60 : 46;
  const box = document.createElement('div');
  box.className = `relative grid h-full w-full place-items-center overflow-hidden rounded-full border-4 bg-logo-wine text-lead font-bold text-logo-petal shadow-float ${isAlarm(a) ? 'border-sos' : 'border-hazard'}`;
  box.textContent = [...a.person.name][0];
  if (a.person.photo) { const img = document.createElement('img'); img.src = a.person.photo; img.alt = ''; img.className = 'absolute inset-0 h-full w-full object-cover'; box.append(img); }
  return L.divIcon({ className: '', html: box, iconSize: [size, size], iconAnchor: [size / 2, size / 2] });
};
const C = ({ f }) => {
  const [chosen, setChosen] = useState(f.active[0]?.id);
  const pins = useMemo(() => f.active.filter((a) => a.at).map((a) => ({ id: a.id, at: a.at, icon: facePin(a, a.id === chosen), name: `${a.person.name} ${KINDS[a.kind].says}`, onOpen: () => setChosen(a.id) })), [f.active, chosen]);
  const spots = useMemo(() => pins.map((p) => p.at), [f.active]);
  const now = f.active.find((a) => a.id === chosen) || f.active[0];
  if (isEmpty(f) || !now) return <Page><h1 className="pb-3 text-title">Alerts</h1>{isEmpty(f) ? <Nothing f={f} /> : <><Quiet f={f} /><Earlier f={f} /></>}</Page>;
  return (
    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-8">
      <h1 className="sr-only">Alerts</h1>
      {pins.length > 0 && <div className="h-[30dvh] min-h-[150px]"><HomeMap pins={pins} fitTo={spots} topInset={36} /></div>}
      <div className={cn('relative z-10 px-4', pins.length > 0 && '-mt-2')}>
        <section className="overflow-hidden rounded-sheet bg-surface shadow-float">
          {f.active.length > 1 && (
            <div role="group" aria-label="Active alerts" className="flex gap-2 overflow-x-auto p-3 pb-0 [scrollbar-width:none]">
              {f.active.map((a) => (
                <button key={a.id} type="button" aria-pressed={a === now} onClick={() => setChosen(a.id)} className={cn('flex min-h-[52px] max-w-[190px] shrink-0 items-center gap-2 rounded-full py-1 pl-1.5 pr-4', PRESS, a === now ? 'bg-tint font-bold shadow-[inset_0_0_0_2px_rgb(var(--c-primary))]' : 'bg-tint/60 font-semibold')}>
                  <Sign a={a} className="h-10 w-10" /><span className="truncate">{first(a.person)}</span>
                </button>
              ))}
            </div>
          )}
          <div key={now.id} className="space-y-2.5 p-4 pb-2 pt-3">
            <div className="flex items-center gap-3">
              {f.active.length === 1 && <Sign a={now} className="h-14 w-14" />}
              <div className="min-w-0"><h2 className="text-title leading-tight"><span className="line-clamp-2 break-words">{now.person.name}</span> {KINDS[now.kind].says}</h2><p className="mt-1 text-small text-muted">{isAlarm(now) ? 'Alarm' : 'Warning'} · {age(now)}</p></div>
            </div>
            <Facts a={now} /><MainAction a={now} className="w-full" /><More a={now} f={f} />
          </div>
        </section>
        <Earlier f={f} />
      </div>
    </div>
  );
};

function Sample() {
  const start = query.get('s') || 'list';
  const [view, setView] = useState(start);
  const [all, setAll] = useState(() => getAlerts(start));
  const [openId, setOpenId] = useState(start === 'open' ? 3 : null);
  const [mic, setMic] = useState(true);
  const [countdown, setCountdown] = useState(null);
  const confirm = useConfirm();
  const toast = useToast();
  useEffect(() => { if (countdown === null) return undefined; const t = setTimeout(() => setCountdown(countdown > 1 ? countdown - 1 : null), 1000); return () => clearTimeout(t); }, [countdown]);
  const change = (id, part) => setAll((list) => list.map((a) => (id === null || a.id === id ? { ...a, ...part } : a)));
  const active = useMemo(() => all.filter((a) => a.isActive).sort((a, b) => isAlarm(b) - isAlarm(a) || a.minutes - b.minutes), [all]);
  const earlier = useMemo(() => all.filter((a) => !a.isActive).sort((a, b) => a.minutes - b.minutes), [all]);
  const f = {
    all, active, earlier, openId, loading: view === 'loading', failed: view === 'failed',
    show: (state) => { setView(state); setAll(getAlerts(state)); },
    open: (id) => { setOpenId(openId === id ? null : id); change(id, { isNew: false }); },
    readAll: () => change(null, { isNew: false }),
    finish: async (a) => {
      if (!(await confirm({ title: `Is it over for ${a.person.name}?`, message: 'Only say yes if you have spoken to them or are with them. The alert moves to Earlier.', confirmLabel: 'Yes, it is over' }))) return;
      change(a.id, { isActive: false, isNew: false });
      toast('Moved to Earlier');
    },
  };
  const View = { a: A, b: B, c: C }[version];
  const sos = { countdown, sending: false, isUnsafe: false, press: () => setCountdown(countdown === null ? 5 : null) };
  return (
    <VoiceContext.Provider value={{ isListening: mic, setHandsFreeActive: setMic, permissionDenied: false }}>
      <div className="page-light flex h-[100dvh] flex-col overflow-hidden text-ink">
        <div className="relative flex min-h-0 flex-1 flex-col">
          <Header />
          <main className="flex min-h-0 flex-1 flex-col"><View key={view} f={f} /></main>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-5 bg-gradient-to-t from-page to-transparent" aria-hidden="true" />
        </div>
        <MobileBottomNav user={{ role: start === 'operator' ? 'operator' : 'commuter' }} unreadCount={all.filter((a) => a.isNew).length} sos={sos} onAskAssistant={none} onCall={none} onSignOut={none} />
      </div>
    </VoiceContext.Provider>
  );
}
createRoot(document.getElementById('root')).render(<MemoryRouter initialEntries={['/notifications']}><FeedbackProvider><Sample /></FeedbackProvider></MemoryRouter>);
