// Preview only: three Home layouts inside the real shell. Sample data, no API calls; SOS only changes local state.
// Query: v=a|b|c, s=<state in samples.js>, theme=dark
import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import L from 'leaflet';
import { MapContainer, Marker, Polyline, TileLayer, useMap } from 'react-leaflet';
import { MemoryRouter } from 'react-router-dom';
import { Car, ChevronDown, ChevronRight, ChevronUp, CircleCheck, Clock, LocateOff, MapPin, MessageCircle, Phone, Search, ShieldAlert, Siren, TriangleAlert, UserPlus, Users, Wifi, WifiOff } from 'lucide-react';
import 'leaflet/dist/leaflet.css';
import './preview.css';
import Button from '../../src/components/common/Button';
import MicButton from '../../src/components/layout/MicButton';
import MobileBottomNav from '../../src/components/layout/MobileBottomNav';
import SideColumn from '../../src/components/layout/SideColumn';
import Sidebar from '../../src/components/layout/Sidebar';
import SosButton from '../../src/components/layout/SosButton';
import { FeedbackProvider } from '../../src/context/FeedbackContext';
import { VoiceContext } from '../../src/context/VoiceContext';
import { ALERTS, DANGERS, END, RECENT, ROUTE, YOU } from './samples';

const query = new URLSearchParams(location.search);
const version = query.get('v') || 'a';
const state = query.get('s') || 'idle';
document.documentElement.dataset.theme = query.get('theme') || 'light';
const none = () => {};
const onRide = state === 'ride' || state === 'lost';

const useWide = (width) => {
  const [wide, setWide] = useState(innerWidth >= width);
  useEffect(() => { const f = () => setWide(innerWidth >= width); addEventListener('resize', f); return () => removeEventListener('resize', f); }, [width]);
  return wide;
};

/* Map */
const pin = (html, size) => L.divIcon({ className: '', html, iconSize: [size, size], iconAnchor: [size / 2, size / 2] });
const youPin = pin(`<div style="width:28px;height:28px;border-radius:50%;background:rgb(var(--c-${state === 'lost' ? 'muted' : 'primary'}));border:5px solid #fff;box-shadow:var(--shadow-float)"></div>`, 28);
const dangerPin = pin('<div style="width:28px;height:28px;margin:3px;display:grid;place-items:center;transform:rotate(45deg);border-radius:5px;background:rgb(var(--c-hazard));border:2px solid rgb(var(--c-on-hazard))"><b style="transform:rotate(-45deg);color:rgb(var(--c-on-hazard));font-size:16px">!</b></div>', 34);
const alertPin = pin('<div style="padding:4px 9px;border-radius:99px;background:rgb(var(--c-sos));color:#fff;border:3px solid #fff;font-weight:700;font-size:14px;width:max-content">SOS</div>', 50);
const endPin = pin('<div style="width:24px;height:24px;background:rgb(var(--c-ink));border:4px solid rgb(var(--c-surface))"></div>', 24);

const Frame = ({ inset }) => {
  const map = useMap();
  useEffect(() => {
    const points = state === 'operator' ? ALERTS.map((a) => a.at) : onRide ? [...ROUTE] : [YOU, ...DANGERS.map((d) => d.at)];
    const fit = () => { map.invalidateSize(); map.fitBounds(points, { paddingTopLeft: [36, inset.top], paddingBottomRight: [36, inset.bottom], maxZoom: 16, animate: false }); };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(map.getContainer());
    return () => watch.disconnect();
  }, [map, inset.top, inset.bottom]);
  return null;
};

const Map = ({ top = 40, bottom = 40 }) => {
  if (state === 'loading') return <div className="h-full bg-tint" />;
  if (state === 'off') return (
    <div className="flex h-full flex-col items-center justify-center gap-2 bg-tint px-8 text-center text-muted" style={{ paddingTop: top, paddingBottom: bottom }}>
      <LocateOff className="h-8 w-8" /><p>The map needs your location.</p>
    </div>
  );
  return (
    <MapContainer center={YOU} zoom={15} zoomControl={false} attributionControl={false} className="isolate h-full w-full !rounded-none !bg-tint">
      <TileLayer className="map-tiles" url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <Frame inset={{ top, bottom }} />
      {onRide && <><Polyline positions={ROUTE} pathOptions={{ color: 'rgb(var(--c-surface))', weight: 11 }} /><Polyline positions={ROUTE} pathOptions={{ color: 'rgb(var(--c-primary))', weight: 6 }} /><Marker position={END} icon={endPin} /></>}
      {state === 'operator' ? ALERTS.map((a) => <Marker key={a.title} position={a.at} icon={alertPin} />) : <>{DANGERS.map((d) => <Marker key={d.title} position={d.at} icon={dangerPin} />)}<Marker position={YOU} icon={youPin} /></>}
    </MapContainer>
  );
};
const Credit = ({ className = '' }) => state !== 'loading' && state !== 'off' && <p className={`absolute z-20 bg-surface/90 px-1.5 text-[12px] leading-5 text-muted ${className}`}>© OpenStreetMap</p>;

/* Pieces */
const TONES = { plain: 'bg-tint text-ink', amber: 'bg-hazard text-hazard-on', red: 'bg-sos text-sos-on' };
const Row = ({ icon: Icon, tone = 'plain', title, detail, arrow = true }) => {
  const Tag = arrow ? 'button' : 'div';
  return (
    <Tag type={arrow ? 'button' : undefined} className="flex min-h-[64px] w-full items-center gap-3 border-b border-line py-2 text-left last:border-0">
      <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-control ${TONES[tone]}`}><Icon className="h-[22px] w-[22px]" /></span>
      <span className="min-w-0 flex-1"><span className="block font-semibold">{title}</span>{detail && <span className="block text-small text-muted">{detail}</span>}</span>
      {arrow && <ChevronRight className="h-5 w-5 shrink-0 text-muted" />}
    </Tag>
  );
};
const Dangers = ({ count = 3 }) => DANGERS.slice(0, count).map((d) => <Row key={d.title} icon={TriangleAlert} tone="amber" {...d} />);
const Shared = () => <Row icon={Users} title="Ma and Rafi" detail={onRide ? 'They can see this ride' : 'They will see your ride'} />;
const AddGuardian = () => <Row icon={UserPlus} title="Add a guardian" detail="Nobody gets your SOS yet" />;
const Bone = ({ className }) => <div className={`animate-wait rounded-control bg-tint ${className}`} />;

// What is true right now, the one main action, and the rest. Each version only arranges these differently.
const CONTENT = {
  idle: {
    head: { icon: TriangleAlert, tone: 'amber', title: '3 dangers near you', detail: 'Farmgate, within 800 m' },
    action: <Button className="w-full">Start ride</Button>,
    more: '3 dangers near you',
    rest: <><Dangers /><Shared /></>,
  },
  new: {
    head: { icon: TriangleAlert, tone: 'amber', title: '3 dangers near you', detail: 'Farmgate, within 800 m' },
    action: <Button className="w-full">Start ride</Button>,
    notice: <AddGuardian />,
    more: '3 dangers near you',
    rest: <Dangers />,
  },
  ride: {
    head: { icon: Wifi, title: '14 min to ধানমন্ডি ২৭', detail: 'Location sent 10 sec ago' },
    notice: <Dangers count={1} />,
    action: <Button className="w-full">I've arrived</Button>,
    more: 'Ride details',
    rest: <><Row arrow={false} icon={Car} title="CNG, ঢাকা মেট্রো-থ ১৪-২৭৩৬" detail="Started at 8:42 pm" /><Shared /></>,
  },
  lost: {
    head: { icon: WifiOff, tone: 'amber', title: 'No signal for 3 min', detail: 'Last location: Indira Road, 8:51 pm' },
    notice: <p>We keep trying to send your location. A normal phone call may still work.</p>,
    action: <div className="space-y-2"><Button className="w-full"><Phone className="h-5 w-5" />Call Ma</Button><Button variant="secondary" className="w-full">I've arrived</Button></div>,
    more: 'Ride details',
    rest: <><Row arrow={false} icon={Clock} title="ধানমন্ডি ২৭" detail="Expected at 9:05 pm" /><Row arrow={false} icon={Car} title="CNG, ঢাকা মেট্রো-থ ১৪-২৭৩৬" detail="Started at 8:42 pm" /></>,
  },
  unsafe: {
    head: { icon: ShieldAlert, tone: 'red', title: 'You are marked unsafe', detail: 'Farmgate, since 8:51 pm' },
    notice: <p>Ma and Rafi can see this in the app. Press “I'm safe” when it is over.</p>,
    action: <div className="space-y-2"><Button variant="sos" size="lg" className="w-full"><Phone className="h-5 w-5" />Call 999</Button><Button variant="secondary" className="w-full"><Phone className="h-5 w-5" />Call Ma</Button></div>,
    more: '3 dangers near you',
    rest: <Dangers />,
  },
  operator: {
    head: { icon: Siren, tone: 'red', title: '2 people need help', detail: 'Newest 2 min ago' },
    action: <Button className="w-full">Open newest alert</Button>,
    more: 'All open alerts',
    rest: ALERTS.map((a, i) => <Row key={a.title} icon={i ? WifiOff : Siren} tone={i ? 'amber' : 'red'} title={a.title} detail={a.detail} />),
  },
  off: {
    head: { icon: LocateOff, title: 'Location is off', detail: 'We cannot show dangers near you' },
    action: <div className="space-y-2"><Button className="w-full">Turn on location</Button><Button variant="secondary" className="w-full">Start ride</Button></div>,
    more: 'Who sees your ride',
    rest: <Shared />,
  },
};
const content = CONTENT[state];

const Head = ({ compact }) => state === 'loading' ? <div role="status" aria-label="Loading"><Bone className="h-6 w-44" /><Bone className="mt-2 h-4 w-32" /></div> : (
  <div className="flex items-start gap-3">
    <span className={`grid shrink-0 place-items-center rounded-control ${TONES[content.head.tone || 'plain']} ${compact ? 'h-10 w-10' : 'h-12 w-12'}`}><content.head.icon className="h-[22px] w-[22px]" /></span>
    <div className="min-w-0"><h1 className={compact ? 'text-lead' : 'text-title'}>{content.head.title}</h1><p className="text-small text-muted">{content.head.detail}</p></div>
  </div>
);
const Chip = ({ className = '' }) => <div className={`absolute left-4 top-4 z-20 max-w-[calc(100%-32px)] rounded-control bg-surface py-2.5 pl-2.5 pr-4 shadow-float ${className}`}><Head compact /></div>;
const Waiting = () => <div className="space-y-3"><Bone className="h-[52px] w-full" /><Bone className="h-16 w-full" /><Bone className="h-16 w-full" /></div>;
const Notice = () => content.notice ? <div className="[&>button]:border-0">{content.notice}</div> : null;

/* A: the picture chosen in step 1. Going somewhere leads; places you went before are one tap away. */
const SheetA = () => {
  if (state === 'loading') return <Waiting />;
  if (state === 'idle' || state === 'new') return (
    <>
      <button type="button" className="flex min-h-urgent w-full items-center gap-3 rounded-control bg-tint px-4 text-left text-lead"><Search className="h-[22px] w-[22px]" />Where are you going?</button>
      <div className="mt-2">{state === 'new' ? <AddGuardian /> : <>{RECENT.map((r) => <Row key={r.title} icon={Clock} {...r} />)}<Shared /></>}</div>
    </>
  );
  return <div className="space-y-4"><Notice />{content.action}<div>{state === 'unsafe' ? null : content.rest}</div></div>;
};
const A = ({ wide }) => wide ? <div className="relative h-full"><Map /><Credit className="right-0 top-0" /></div> : (
  <div className="flex h-full flex-col">
    <div className="relative min-h-[180px] flex-1"><Map top={110} bottom={56} /><Chip /><Credit className="right-0 top-[84px]" /></div>
    <section className="relative z-20 -mt-6 max-h-[62%] overflow-y-auto overscroll-contain rounded-t-sheet bg-surface px-5 pb-3 pt-5 shadow-sheet"><SheetA /></section>
  </div>
);

/* B: the answer in words first, then the action, then the list. The map only supports it. */
const TextB = ({ map }) => (
  <div className="space-y-5 px-5 py-5"><Head />{state === 'loading' ? <Waiting /> : <><Notice />{content.action}</>}
    {map && <div className="relative -mx-5 h-[220px]"><Map top={36} bottom={36} /><Credit className="right-0 top-0" /></div>}
    {state !== 'loading' && <div><h2 className="text-small font-semibold text-muted">{state === 'operator' ? 'Open alerts' : onRide ? 'This ride' : state === 'off' ? 'Your guardians' : 'Near you'}</h2>{content.rest}</div>}
  </div>
);
const B = ({ roomy }) => roomy ? <div className="flex h-full"><div className="w-[420px] shrink-0 overflow-y-auto border-r border-line bg-surface"><TextB /></div><div className="relative min-w-0 flex-1"><Map /><Credit className="right-0 top-0" /></div></div> : <div className="h-full overflow-y-auto bg-surface"><TextB map /></div>;

/* C: the map fills everything. One button stays; the rest opens on demand. */
const C = ({ wide }) => {
  const [open, setOpen] = useState(query.has('open'));
  const Arrow = open ? ChevronDown : ChevronUp;
  return (
    <div className="relative h-full overflow-hidden">
      <Map top={wide ? 60 : 110} bottom={wide ? 60 : state === 'idle' ? 170 : 270} />
      <Chip /><Credit className={wide ? 'right-0 top-0' : 'right-0 top-[84px]'} />
      <section className={`absolute z-20 max-h-[calc(100%-110px)] overflow-y-auto overscroll-contain bg-surface px-5 pb-5 ${wide ? 'bottom-4 left-4 w-[380px] rounded-sheet pt-3 shadow-float' : 'inset-x-0 bottom-0 rounded-t-sheet pt-2 shadow-sheet'}`}>
        {state === 'loading' ? <div className="pt-3"><Bone className="h-[52px] w-full" /></div> : <>
          <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-[48px] w-full items-center justify-between font-semibold">{content.more}<Arrow className="h-5 w-5 text-muted" /></button>
          {open && <div className="mb-3 border-t border-line">{content.rest}</div>}
          <div className="space-y-3"><Notice />{content.action}</div>
        </>}
      </section>
    </div>
  );
};

function Shell() {
  const wide = useWide(768);
  const roomy = useWide(1100);
  const [countdown, setCountdown] = useState(null);
  const [mic, setMic] = useState(true);
  useEffect(() => { if (countdown === null) return undefined; const t = setTimeout(() => setCountdown(countdown > 1 ? countdown - 1 : null), 1000); return () => clearTimeout(t); }, [countdown]);
  const user = { role: state === 'operator' ? 'operator' : 'commuter' };
  const sos = { countdown, sending: false, isUnsafe: state === 'unsafe', press: () => setCountdown(countdown === null ? 5 : null) };
  const Page = { a: A, b: B, c: C }[version];
  const tool = 'flex min-h-[56px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-control px-2 text-small hover:bg-tint';
  return (
    <VoiceContext.Provider value={{ isListening: mic, setHandsFreeActive: setMic, permissionDenied: false }}>
      <div className="flex h-[100dvh] overflow-hidden bg-page text-ink">
        <Sidebar user={user} unreadCount={state === 'new' ? 0 : 2} onSignOut={none} />
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex h-14 shrink-0 items-center justify-between border-b border-line bg-surface pl-5 pr-3 md:hidden"><span className="flex items-center gap-2 text-lead font-bold"><img src="/logo.png" alt="" className="h-8" />PathProhori</span><MicButton className="flex min-h-touch items-center gap-2 px-3 text-small font-semibold text-muted" /></header>
          <main className="min-h-0 flex-1"><Page wide={wide} roomy={roomy} /></main>
          <MobileBottomNav user={user} unreadCount={state === 'new' ? 0 : 2} sos={sos} onAskAssistant={none} onCall={none} onSignOut={none} />
        </div>
        {version === 'a' && wide ? (
          <aside className="flex w-[372px] shrink-0 flex-col border-l border-line bg-surface">
            <div className="min-h-0 flex-1 overflow-y-auto p-5"><Head /><div className="mt-5"><SheetA /></div>{(state === 'idle' || state === 'new') && <div className="mt-5"><h2 className="text-small font-semibold text-muted">Near you</h2><Dangers /></div>}</div>
            <div className="flex items-center justify-between border-t border-line p-4"><div className="flex"><MicButton className={tool} /><button type="button" className={tool}><MessageCircle className="h-[22px] w-[22px]" />Ask</button><button type="button" className={tool}><Phone className="h-[22px] w-[22px]" />Call</button></div>{state !== 'operator' && <SosButton {...sos} />}</div>
          </aside>
        ) : <SideColumn user={user} sos={sos} onAskAssistant={none} onCall={none} />}
      </div>
    </VoiceContext.Provider>
  );
}
createRoot(document.getElementById('root')).render(<MemoryRouter><FeedbackProvider><Shell /></FeedbackProvider></MemoryRouter>);
