// Preview only: three ways to start and follow a ride, in the blue look. Sample data, no API calls, nothing is sent.
// Query: v=a|b|c, s=<state in samples.js>
import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { ArrowDownUp, ArrowLeft, BatteryLow, Camera, Check as Tick, ChevronDown, ChevronRight, Clock, LocateFixed, LocateOff, MapPin, Minus, Navigation, Phone, Plus, Search, WifiOff, X } from 'lucide-react';
import './preview.css';
import Button from '../../src/components/common/Button';
import Input, { fieldClass } from '../../src/components/common/Input';
import HomeMap from '../../src/components/home/HomeMap';
import { Faces, InfoTile, StatusHead, TileGrid } from '../../src/components/home/HomeParts';
import MicButton from '../../src/components/layout/MicButton';
import MobileBottomNav from '../../src/components/layout/MobileBottomNav';
import { FeedbackProvider } from '../../src/context/FeedbackContext';
import { VoiceContext } from '../../src/context/VoiceContext';
import { cn } from '../../src/utils/cn';
import { CHECK_SECONDS, END, HERE, PLACES, RECENT, ROUTE, YOU } from './samples';
import { VEHICLES, VehicleArt } from './vehicles';

const query = new URLSearchParams(location.search);
const version = query.get('v') || 'a';
const none = () => {};
const PRESS = 'cursor-pointer transition-transform duration-quick ease-settle active:scale-[0.96]';
const CARD = 'rounded-sheet bg-surface shadow-raise';
const BLUE = 'surface-deep streets overflow-hidden rounded-sheet shadow-float';
const STARTING = ['empty', 'ready', 'more', 'off'];

/* Shared pieces */
const Header = ({ floating }) => (
  <header className={cn('z-30 flex h-14 shrink-0 items-center gap-2 px-3', floating && 'pointer-events-none absolute inset-x-0 top-0')}>
    <span className={cn('mr-auto flex min-w-0 items-center gap-2 pl-1', floating && 'glass rounded-full py-1.5 pl-3 pr-4 shadow-float')}>
      <img src="/brand/mark.webp" alt="" width="24" height="32" className={cn('w-auto shrink-0', floating ? 'h-7' : 'h-8')} />
      <span className="truncate font-extrabold tracking-[-0.02em]">PathProhori</span>
    </span>
    <MicButton className={cn('pointer-events-auto flex min-h-touch shrink-0 cursor-pointer items-center gap-2 rounded-full px-4 text-small font-semibold', floating ? 'glass shadow-float' : 'bg-surface shadow-raise')} />
  </header>
);

const Map = ({ f, topInset = 20, canDrag }) => {
  if (!f.from && !f.riding) {
    return <div className="streets flex h-full flex-col items-center justify-center gap-2 bg-tint px-8 text-center text-muted"><LocateOff className="h-8 w-8" aria-hidden="true" /><p>The map needs your location.</p></div>;
  }
  const hasEnd = f.riding || Boolean(f.to);
  return <HomeMap key={hasEnd} you={YOU} isLive={f.riding && f.view !== 'lost'} isFaded={f.view === 'lost'} end={hasEnd ? END : undefined} route={hasEnd ? ROUTE : []} topInset={topInset} canDrag={canDrag} />;
};

/** From and to, joined by the road between them. dark: on the blue card. */
const Places = ({ f, dark }) => {
  const line = (key, label, empty) => (
    <button type="button" onClick={() => f.set({ picking: key })} className="flex min-h-[56px] w-full min-w-0 cursor-pointer items-center text-left">
      <span className="min-w-0 flex-1">
        <span className={cn('block text-small', dark ? 'text-deep-muted' : 'text-muted')}>{label}</span>
        <span className={cn('block truncate font-bold', !f[key] && !dark && 'text-primary')}>{f[key] || empty}</span>
      </span>
    </button>
  );
  return (
    <div className="flex items-stretch gap-3">
      <span className="flex w-6 shrink-0 flex-col items-center py-5" aria-hidden="true">
        <span className={cn('h-4 w-4 shrink-0 rounded-full border-4', dark ? 'border-deep-on bg-transparent' : 'border-primary bg-surface')} />
        <span className={cn('my-1.5 flex-1 border-l-2 border-dashed', dark ? 'border-deep-on/60' : 'border-edge/60')} />
        <svg viewBox="0 0 36 46" className="h-7 shrink-0"><path d="M18 44C15 38 3 28 3 17a15 15 0 0 1 30 0c0 11-12 21-15 27Z" fill={dark ? 'rgb(var(--c-petal))' : 'rgb(var(--c-wine))'} /><circle cx="18" cy="17" r="5.5" fill={dark ? 'rgb(var(--c-wine))' : '#fff'} /></svg>
      </span>
      <div className={cn('min-w-0 flex-1 divide-y', dark ? 'divide-deep-on/20' : 'divide-line')}>{line('from', 'From', 'Choose a start point')}{line('to', 'To', 'Where are you going?')}</div>
      {f.from && f.to && <button type="button" aria-label="Swap start and destination" onClick={() => f.set({ from: f.to, to: f.from })} className={cn('grid h-12 w-12 shrink-0 self-center rounded-full place-items-center', PRESS, dark ? 'bg-deep-on/15' : 'bg-tint text-primary')}><ArrowDownUp className="h-5 w-5" aria-hidden="true" /></button>}
    </div>
  );
};

const VehicleTile = ({ name, f, className, art = 'h-9', onPick }) => {
  const on = f.vehicle === name;
  return (
    <button type="button" aria-pressed={on} onClick={() => { f.set({ vehicle: name }); onPick?.(); }} style={on ? { '--pane': 'rgb(var(--c-tint))' } : undefined}
      className={cn('relative flex flex-col items-center justify-center gap-1.5 rounded-control bg-surface px-2 py-2.5 text-small text-ink', PRESS, on ? 'font-bold shadow-[inset_0_0_0_2.5px_rgb(var(--c-primary))]' : 'font-semibold shadow-raise', className)}>
      <VehicleArt name={name} className={cn('w-auto text-primary', art)} />{name}
      {on && <span className="absolute right-1.5 top-1.5 grid h-5 w-5 place-items-center rounded-full bg-primary text-primary-on"><Tick className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" /></span>}
    </button>
  );
};
const VehicleStrip = ({ f }) => (
  <div role="group" aria-label="What are you riding in?" className="-mx-4 flex snap-x gap-2.5 overflow-x-auto px-4 py-1.5 [scrollbar-width:none]">
    {VEHICLES.map((name) => <VehicleTile key={name} name={name} f={f} className="w-[92px] shrink-0 snap-center" />)}
  </div>
);
const clock = (minutes) => new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' }).format(Date.now() + minutes * 60000).toLowerCase();
const Minutes = ({ f, dark }) => {
  const round = cn('grid h-12 w-12 place-items-center rounded-full disabled:opacity-40', PRESS, dark ? 'bg-deep-on/15' : 'bg-tint text-primary');
  return (
    <div className="flex items-center gap-3">
      <span className="min-w-0 flex-1 tabular-nums" aria-live="polite"><span className="block text-lead font-bold">{f.minutes} min</span><span className={cn('block text-small', dark ? 'text-deep-muted' : 'text-muted')}>There by {clock(f.minutes)}</span></span>
      <button type="button" aria-label="5 minutes less" disabled={f.minutes <= 5} onClick={() => f.set({ minutes: f.minutes - 5 })} className={round}><Minus className="h-5 w-5" /></button>
      <button type="button" aria-label="5 minutes more" onClick={() => f.set({ minutes: f.minutes + 5 })} className={round}><Plus className="h-5 w-5" /></button>
    </div>
  );
};
const Watchers = ({ dark }) => <div className="flex items-center gap-3"><Faces people={[{ name: 'Ma' }, { name: 'Rafi' }]} /><span className={cn('text-small', dark ? 'text-deep-muted' : 'text-muted')}>Ma and Rafi can follow this ride</span></div>;
const DetailFields = () => <div className="space-y-4"><Input label="Number plate" placeholder="ঢাকা মেট্রো-থ ১৪-২৭৩৬" /><Button variant="secondary" className="w-full"><Camera className="h-5 w-5" aria-hidden="true" />Take a photo of the vehicle</Button><Input label="Vehicle colour" placeholder="Blue" /><Input label="About the driver" placeholder="Blue shirt, beard" /></div>;
const Details = ({ f }) => (
  <div className={cn(CARD, 'px-4')}>
    <button type="button" aria-expanded={f.more} onClick={() => f.set({ more: !f.more })} className="flex min-h-[68px] w-full cursor-pointer items-center gap-3 text-left"><span className="min-w-0 flex-1"><span className="block font-bold">Plate and photo</span><span className="block text-small text-muted">Optional. Helps Ma and Rafi find you.</span></span><ChevronDown className={cn('h-5 w-5 shrink-0 text-muted transition-transform duration-move', f.more && 'rotate-180')} aria-hidden="true" /></button>
    {f.more && <div className="pb-4"><DetailFields /></div>}
  </div>
);
const StartButton = ({ f, white }) => (
  <button type="button" disabled={!f.from || !f.to} onClick={() => f.show('ride')} className={cn('flex min-h-urgent w-full items-center justify-center gap-2 rounded-control text-lead font-bold disabled:opacity-60', PRESS, white ? 'bg-deep-on text-deep' : 'sheen bg-primary text-primary-on shadow-float')}>{!f.from ? 'Choose a start point' : 'Start ride'}{f.from && <Navigation className="h-5 w-5" aria-hidden="true" />}</button>
);
const RecentTiles = ({ f }) => <TileGrid>{RECENT.map(({ title, detail, minutes }) => <InfoTile key={title} icon={Clock} title={title} detail={detail} onOpen={() => f.set({ to: title, minutes })} />)}</TileGrid>;

/** Search, full height, with the keyboard up. The same in every version. */
const Picker = ({ f }) => {
  const [text, setText] = useState('');
  const field = useRef(null);
  useEffect(() => field.current?.focus(), []);
  const pick = (title) => f.set({ [f.picking]: title, picking: null, ...(f.picking === 'to' && f.step === 1 ? { step: 2 } : {}) });
  const found = text ? PLACES.filter((place) => place.toLowerCase().includes(text.toLowerCase())) : RECENT.map((r) => r.title);
  const row = (Icon, title, detail, onClick) => <li key={title}><button type="button" onClick={onClick} className="flex min-h-[64px] w-full cursor-pointer items-center gap-3 px-3 text-left active:bg-tint"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-control bg-tint text-primary"><Icon className="h-[22px] w-[22px]" aria-hidden="true" /></span><span className="min-w-0"><span className="block truncate font-bold">{title}</span>{detail && <span className="block text-small text-muted">{detail}</span>}</span></button></li>;
  return (
    <div role="dialog" aria-label={f.picking === 'to' ? 'Choose a destination' : 'Choose a start point'} className="page-light animate-rise absolute inset-0 z-40 flex flex-col px-4 pt-3">
      <div className="flex items-center gap-1">
        <button type="button" aria-label="Back" onClick={() => f.set({ picking: null })} className={cn('-ml-2 grid h-12 w-12 shrink-0 place-items-center rounded-full', PRESS)}><ArrowLeft className="h-6 w-6" /></button>
        <div className="relative flex-1"><Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" aria-hidden="true" /><input ref={field} value={text} onChange={(e) => setText(e.target.value)} aria-label="Search a place" placeholder={f.picking === 'to' ? 'Where are you going?' : 'Where do you start?'} className={cn(fieldClass, 'pl-12')} /></div>
      </div>
      <ul className={cn(CARD, 'mt-4 divide-y divide-line overflow-hidden')}>
        {!text && row(MapPin, 'Pick on the map', null, () => pick('Panthapath'))}
        {!text && f.picking === 'from' && row(LocateFixed, 'Where I am now', HERE, () => pick(HERE))}
        {found.map((title) => row(Clock, title, null, () => pick(title)))}
        {!found.length && <li className="p-4 text-muted">No place found. Try another spelling, or pick it on the map.</li>}
      </ul>
    </div>
  );
};

/* The ride itself */
const HEADS = {
  ride: { icon: Navigation, title: 'Your ride is on', detail: 'Last signal 10 sec ago' },
  late: { icon: Clock, tone: 'hazard', title: 'Later than planned', detail: 'Last signal 10 sec ago' },
  lost: { icon: WifiOff, tone: 'hazard', title: 'Signal lost', detail: 'Last signal 3 min ago' },
  battery: { icon: BatteryLow, tone: 'hazard', title: 'Battery at 9%', detail: 'Last signal 10 sec ago' },
};
const NOTES = { lost: 'We keep trying to send your location. A phone call may still work.', battery: 'At 5% Ma and Rafi get a last alert with your location.' };
const headOf = (f) => HEADS[f.view] || HEADS.ride;
const Time = ({ f, big }) => {
  const late = f.view === 'late';
  const part = late ? 1 : 0.44;
  return (
    <>
      <p className="truncate text-deep-muted">On the way to {f.to || 'ধানমন্ডি ২৭'}</p>
      {big && !late
        ? <p className="mt-1 flex items-end gap-2 tabular-nums"><span className="text-[4.5rem] font-extrabold leading-[0.95] tracking-[-0.04em]">14</span><span className="pb-1.5 text-title">min left</span></p>
        : <p className="mt-0.5 text-[1.5rem] font-extrabold leading-[1.3] tracking-[-0.02em] tabular-nums min-[360px]:text-alert">{late ? `Was due ${clock(-6)}` : 'About 14 min left'}</p>}
      <div className="mb-3 mt-6 h-2 rounded-full bg-deep-on/25" aria-hidden="true"><div className="relative mr-14 h-2"><div className="absolute left-0 h-2 rounded-full bg-deep-on" style={{ width: `calc(${part * 100}% + 12px)` }} /><span className="absolute -top-5 grid h-10 w-14 place-items-center rounded-full bg-logo-petal text-primary shadow-float" style={{ left: `${part * 100}%` }}><VehicleArt name={f.vehicle} className="h-6" /></span></div></div>
      <p className="flex justify-between gap-3 pt-2.5 text-small tabular-nums"><span>Started {clock(-11)}</span><span className="font-bold">Due {clock(late ? -6 : 14)}</span></p>
    </>
  );
};
const Arrived = ({ f, white }) => <button type="button" onClick={() => f.show('done')} className={cn('min-h-control w-full rounded-control px-5 font-bold', PRESS, white ? 'bg-deep-on text-deep' : 'sheen bg-primary text-primary-on shadow-float')}>I've arrived</button>;
const Note = ({ f }) => NOTES[f.view] ? <div className="space-y-3"><p className="px-1 text-pretty">{NOTES[f.view]}</p>{f.view === 'lost' && <Button variant="secondary" className="w-full"><Phone className="h-5 w-5" aria-hidden="true" />Call Ma</Button>}</div> : null;
const RideTiles = ({ f }) => (
  <TileGrid>
    <InfoTile look="petal" top={<Faces people={[{ name: 'Ma' }, { name: 'Rafi' }]} />} title="Ma and Rafi" detail="They can follow this ride" onOpen={none} />
    <InfoTile top={<VehicleArt name={f.vehicle} className="h-10 text-primary" />} title={f.vehicle} detail="ঢাকা মেট্রো-থ ১৪-২৭৩৬" onOpen={none} />
  </TileGrid>
);
const Later = ({ f }) => <button type="button" className={cn(CARD, 'flex min-h-[64px] w-full items-center gap-3 px-4 text-left', PRESS)} onClick={() => f.show('ride')}><Clock className="h-6 w-6 shrink-0 text-primary" aria-hidden="true" /><span className="min-w-0 flex-1 font-bold">Running late? Add 10 min</span><Plus className="h-5 w-5 shrink-0 text-muted" aria-hidden="true" /></button>;

const Done = ({ f }) => (
  <div className="arrive h-full space-y-3 overflow-y-auto px-4 pb-5 pt-1">
    <div className={cn(BLUE, 'relative p-6')}>
      <svg viewBox="0 0 320 120" className="mb-5 w-full" aria-hidden="true"><path d="M20 96C80 96 70 40 140 48s70 40 146 2" pathLength="1" className="draw-route" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" /><circle cx="20" cy="96" r="9" fill="rgb(var(--c-deep))" stroke="#fff" strokeWidth="5" /><path d="M286 54c-3-8-19-19-19-34a19 19 0 0 1 38 0c0 15-16 26-19 34z" transform="translate(0 2)" fill="rgb(var(--c-petal))" /><path d="m278 22 6 6 11-12" fill="none" stroke="rgb(var(--c-wine))" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /></svg>
      <h1 className="text-alert">You've arrived</h1>
      <p className="mt-1 text-deep-muted">{HERE} to {f.to || 'ধানমন্ডি ২৭'}, 25 min</p>
    </div>
    <p className="px-1 text-pretty text-muted">Your location is no longer sent. This ride is deleted after 48 hours.</p>
    <Button className="w-full" size="lg" onClick={() => f.show('empty')}>Done</Button>
  </div>
);

/** One question, one big answer. It says what happens if nobody answers. SOS stays free below. */
const SafetyCheck = ({ f }) => {
  const [left, setLeft] = useState(84);
  const button = useRef(null);
  useEffect(() => { button.current?.focus({ preventScroll: true }); const t = setInterval(() => setLeft((n) => Math.max(0, n - 1)), 1000); return () => clearInterval(t); }, []);
  const time = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  return (
    <div className="absolute inset-0 z-40 flex items-end bg-scrim/60 p-3">
      <div role="alertdialog" aria-modal="true" aria-labelledby="ask" aria-describedby="why" className={cn(BLUE, 'max-h-full w-full overflow-y-auto p-5 text-center')}>
        <h1 id="ask" className="text-[2.25rem] font-extrabold leading-[1.15] tracking-[-0.02em]">Are you OK?</h1>
        <p id="why" className="mt-1">{f.view === 'stop' ? 'You have not moved for 5 minutes.' : 'You left your planned route.'}</p>
        <div className="relative mx-auto my-4 h-36 w-36 min-[360px]:my-6 min-[360px]:h-44 min-[360px]:w-44">
          <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden="true"><circle cx="50" cy="50" r="45" fill="none" stroke="#fff" strokeOpacity=".22" strokeWidth="8" /><circle cx="50" cy="50" r="45" fill="none" stroke="#fff" strokeWidth="8" strokeLinecap="round" pathLength="1" strokeDasharray={`${left / CHECK_SECONDS} 1`} /></svg>
          <p role="timer" aria-label={`${left} seconds left`} className="absolute inset-0 grid place-items-center text-[2.75rem] font-extrabold tabular-nums tracking-[-0.03em]">{time}</p>
        </div>
        <span role="status" className="sr-only">{[60, 30, 10].includes(left) ? `${left} seconds left to answer` : ''}</span>
        <button ref={button} type="button" onClick={() => f.show('ride')} className={cn('min-h-[72px] w-full rounded-control bg-deep-on text-title text-deep', PRESS)}>I'm OK</button>
        <p className="mt-4 text-pretty text-deep-muted">No answer? Ma and Rafi get an SOS with your location.</p>
      </div>
    </div>
  );
};

/* A: the same shape as Home. Map card, blue card, then the rest. The button stays at the bottom. */
const Page = ({ children, foot }) => <><div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 pb-4 pt-1">{children}</div>{foot && <div className="relative z-20 shrink-0 px-4 pb-1.5 pt-1">{foot}</div>}</>;
const A = ({ f }) => f.riding ? (
  <Page>
    <div className="relative isolate h-[34dvh] min-h-[170px] overflow-hidden rounded-sheet shadow-raise"><Map f={f} topInset={88} canDrag={false} /><div className="glass absolute left-2.5 top-2.5 z-10 max-w-[calc(100%-20px)] rounded-control py-2 pl-2 pr-4 shadow-float"><StatusHead {...headOf(f)} compact /></div></div>
    <div className={cn(BLUE, 'p-5')}><Time f={f} /><div className="mt-4"><Arrived f={f} white /></div></div>
    <Note f={f} /><RideTiles f={f} /><Later f={f} />
  </Page>
) : (
  <Page foot={f.to && <StartButton f={f} />}>
    <div className="relative isolate h-[24dvh] min-h-[130px] overflow-hidden rounded-sheet shadow-raise"><h1 className="sr-only">Start a ride</h1><Map f={f} topInset={24} canDrag={false} /></div>
    <div className={cn(BLUE, 'px-4 py-2')}><Places f={f} dark /></div>
    {!f.to ? <><h2 className="px-1 pt-1 text-small font-semibold text-muted">Go again</h2><RecentTiles f={f} /></> : <><VehicleStrip f={f} /><div className={cn(CARD, 'p-4')}><Minutes f={f} /></div><Details f={f} /><div className="px-1 py-1"><Watchers /></div></>}
  </Page>
);

/* B: one question on each screen, large answers, a ticket at the end. The ride is the ticket, with the time very large. */
const B = ({ f }) => {
  if (f.riding) {
    return (
      <>
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 pb-4 pt-1">
          <div className={cn(BLUE, 'p-5')}><Time f={f} big /></div>
          <Note f={f} />
          <div className={cn(CARD, 'overflow-hidden')}><div className="p-3"><StatusHead {...headOf(f)} compact /></div><div className="h-[26dvh] min-h-[150px]"><Map f={f} canDrag={false} topInset={24} /></div></div>
          <RideTiles f={f} /><Later f={f} />
        </div>
        <div className="relative z-20 shrink-0 px-4 pb-1.5 pt-1"><Arrived f={f} /></div>
      </>
    );
  }
  const { step } = f;
  const title = ['Where are you going?', 'What are you riding in?', 'Ready to go?'][step - 1];
  return (
    <>
      <div key={`h${step}`} className={cn(BLUE, 'mx-4 mt-1 shrink-0 p-5')}>
        <div className="flex items-center gap-2">
          {step > 1 && <button type="button" aria-label="Back" onClick={() => f.set({ step: step - 1 })} className={cn('-ml-2 grid h-12 w-12 place-items-center rounded-full bg-deep-on/15', PRESS)}><ArrowLeft className="h-6 w-6" /></button>}
          <div className="flex flex-1 gap-1.5" role="img" aria-label={`Step ${step} of 3`}>{[1, 2, 3].map((n) => <span key={n} className={cn('h-2 flex-1 rounded-full', n <= step ? 'bg-deep-on' : 'bg-deep-on/25')} />)}</div>
        </div>
        <h1 className="mt-4 text-balance text-[1.625rem] font-extrabold leading-[1.2] tracking-[-0.02em]">{title}</h1>
        {step === 1 && <button type="button" onClick={() => f.set({ picking: 'to' })} className={cn('mt-4 flex min-h-urgent w-full items-center gap-3 rounded-control bg-surface px-4 text-muted', PRESS)}><Search className="h-[22px] w-[22px] text-primary" aria-hidden="true" />Search a place</button>}
      </div>
      <div key={step} className="arrive min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 pb-4 pt-3">
        {step === 1 && <>
          <TileGrid>{RECENT.map(({ title: name, detail, minutes }) => <InfoTile key={name} icon={Clock} title={name} detail={detail} onOpen={() => f.set({ to: name, minutes, step: 2 })} />)}</TileGrid>
          <button type="button" onClick={() => f.set({ to: 'Panthapath', step: 2 })} className={cn(CARD, 'flex min-h-[68px] w-full items-center gap-3 px-4 text-left font-bold', PRESS)}><MapPin className="h-6 w-6 text-primary" aria-hidden="true" /><span className="flex-1">Pick on the map</span><ChevronRight className="h-5 w-5 text-muted" aria-hidden="true" /></button>
          {!f.from && <p className="px-1 text-muted">Location is off. We ask for your start point next.</p>}
        </>}
        {step === 2 && <div className="grid grid-cols-2 gap-3 [&>:last-child]:col-span-2">{VEHICLES.map((name) => <VehicleTile key={name} name={name} f={f} art="h-14" className="min-h-[116px] rounded-sheet text-body" onPick={() => f.set({ step: 3 })} />)}</div>}
        {step === 3 && <>
          <div className={cn(CARD, 'overflow-hidden')}>
            <div className="h-[18dvh] min-h-[110px]"><Map f={f} canDrag={false} topInset={20} /></div>
            <div className="px-4 py-2"><Places f={f} /></div>
            {/* The tear line of a bus ticket */}
            <div className="relative mx-5 border-t-2 border-dashed border-line" aria-hidden="true"><span className="absolute -left-[30px] -top-2.5 h-5 w-5 rounded-full bg-page" /><span className="absolute -right-[30px] -top-2.5 h-5 w-5 rounded-full bg-page" /></div>
            <button type="button" onClick={() => f.set({ step: 2 })} className="flex min-h-[68px] w-full cursor-pointer items-center gap-3 px-4 text-left"><VehicleArt name={f.vehicle} className="h-9 text-primary" /><span className="flex-1 font-bold">{f.vehicle}</span><span className="text-small font-bold text-primary">Change</span></button>
            <div className="border-t border-line p-4"><Minutes f={f} /></div>
          </div>
          <Details f={f} /><div className="px-1 py-1"><Watchers /></div>
        </>}
      </div>
      {step === 3 && <div className="relative z-20 shrink-0 px-4 pb-1.5 pt-1"><StartButton f={f} /></div>}
    </>
  );
};

/* C: the map is the page. Glass on top, one blue dock in reach of the thumb. */
const C = ({ f }) => {
  const [details, setDetails] = useState(f.more);
  return (
    <>
      <div className={cn("relative isolate shrink-0 grow", f.riding ? "basis-[130px]" : "basis-[196px]")}>
        <Map f={f} canDrag topInset={innerHeight < 700 ? 90 : f.riding ? 160 : 230} />
        <div className="glass absolute inset-x-3 top-[60px] z-[1001] rounded-sheet px-3 py-1 shadow-float">{f.riding ? <div className="py-1.5"><StatusHead {...headOf(f)} compact /></div> : <><h1 className="sr-only">Start a ride</h1><Places f={f} /></>}</div>
      </div>
      <div className="relative z-20 min-h-0 overflow-y-auto overscroll-contain px-3 pb-3 pt-3">
        {f.riding ? (
          <div className={cn(BLUE, 'p-5')}><Time f={f} />{NOTES[f.view] && <p className="mt-3 text-pretty">{NOTES[f.view]}</p>}<div className="mt-4 flex gap-2.5">{f.view === 'lost' && <button type="button" className={cn('flex min-h-control flex-1 items-center justify-center gap-2 rounded-control bg-deep-on/15 font-bold', PRESS)}><Phone className="h-5 w-5" aria-hidden="true" />Call Ma</button>}<div className="flex-1"><Arrived f={f} white /></div></div>{!NOTES[f.view] && <div className="mt-4"><Watchers dark /></div>}</div>
        ) : !f.to ? <RecentTiles f={f} /> : (
          <div className={cn(BLUE, 'space-y-3 p-4')}><VehicleStrip f={f} /><Minutes f={f} dark /><StartButton f={f} white /><button type="button" onClick={() => setDetails(true)} className="min-h-touch w-full cursor-pointer text-small font-bold underline underline-offset-4">Add plate and photo (optional)</button></div>
        )}
      </div>
      {details && !f.riding && <div className="absolute inset-0 z-40 flex items-end bg-scrim/50"><div role="dialog" aria-label="Plate and photo" className="animate-rise max-h-full w-full overflow-y-auto rounded-t-sheet bg-surface p-5 shadow-sheet"><div className="mb-3 flex items-center justify-between"><h2 className="text-title">Plate and photo</h2><button type="button" aria-label="Close" onClick={() => setDetails(false)} className="-mr-2 grid h-12 w-12 cursor-pointer place-items-center"><X className="h-6 w-6" /></button></div><DetailFields /><Button className="mt-5 w-full" onClick={() => setDetails(false)}>Save</Button></div></div>}
    </>
  );
};

function Sample() {
  const first = query.get('s') || 'empty';
  const ready = !['empty', 'off'].includes(first);
  const [view, setView] = useState(first);
  const [form, setForm] = useState({ from: first === 'off' ? '' : HERE, to: ready ? RECENT[0].title : '', vehicle: 'CNG', minutes: 25, more: first === 'more', step: Number(query.get('step')) || (ready ? 3 : 1), picking: null });
  const [mic, setMic] = useState(true);
  const [countdown, setCountdown] = useState(null);
  useEffect(() => { if (countdown === null) return undefined; const t = setTimeout(() => setCountdown(countdown > 1 ? countdown - 1 : null), 1000); return () => clearTimeout(t); }, [countdown]);
  const checking = view === 'stop' || view === 'route';
  const f = {
    ...form, view, riding: !STARTING.includes(view),
    set: (change) => setForm((old) => ({ ...old, ...change })),
    show: (next) => { setView(next); if (next === 'empty') setForm((old) => ({ ...old, from: HERE, to: '', step: 1, more: false })); },
  };
  const View = { a: A, b: B, c: C }[version];
  const sos = { countdown, sending: false, isUnsafe: false, press: () => setCountdown(countdown === null ? 5 : null) };
  return (
    <VoiceContext.Provider value={{ isListening: mic, setHandsFreeActive: setMic, permissionDenied: false }}>
      <div className="page-light flex h-[100dvh] flex-col overflow-hidden text-ink">
        <div className="relative flex min-h-0 flex-1 flex-col">
          <Header floating={version === 'c' && view !== 'done'} />
          <main className="flex min-h-0 flex-1 flex-col">{view === 'done' ? <Done f={f} /> : <View key={String(f.riding)} f={f} />}</main>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-5 bg-gradient-to-t from-page to-transparent" aria-hidden="true" />
          {f.picking && <Picker f={f} />}
          {checking && <SafetyCheck f={f} />}
        </div>
        <MobileBottomNav user={{ role: 'commuter' }} unreadCount={0} sos={sos} onAskAssistant={none} onCall={none} onSignOut={none} />
      </div>
    </VoiceContext.Provider>
  );
}
createRoot(document.getElementById('root')).render(<MemoryRouter initialEntries={['/log-journey']}><FeedbackProvider><Sample /></FeedbackProvider></MemoryRouter>);
