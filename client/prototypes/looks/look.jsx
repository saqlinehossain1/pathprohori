// Preview only: three looks for the whole app. Sample data, no API calls, nothing is sent.
// Query: v=a|b|c, s=home|ride|login. "Where are you going?" starts the sample ride; "I've arrived" ends it.
import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import L from 'leaflet';
import { MapContainer, Marker, Polyline, TileLayer, useMap } from 'react-leaflet';
import { ArrowRight, Car, ChevronRight, Clock, Eye, Home, Mic, MoreHorizontal, Navigation, Phone, ShieldAlert, TriangleAlert } from 'lucide-react';
import 'leaflet/dist/leaflet.css';
import './preview.css';
import { DANGERS, END, RECENT, ROUTE, YOU } from './samples';

const query = new URLSearchParams(location.search);
const look = query.get('v') || 'a';
document.documentElement.dataset.look = look;
const press = 'cursor-pointer transition-transform duration-quick ease-settle active:scale-[0.96]';
const short = innerHeight < 700;
const PLATE = 'ঢাকা মেট্রো-থ ১৪-২৭৩৬';

/* Map */
const pin = (html, size) => L.divIcon({ className: '', html, iconSize: [size, size], iconAnchor: [size / 2, size / 2] });
const you = pin('<div class="relative isolate h-7 w-7 ring-out"><div class="h-7 w-7 rounded-full border-[5px] border-white bg-primary shadow-float"></div></div>', 28);
const end = pin('<div class="h-6 w-6 rounded-md border-4 border-white bg-primary shadow-float"></div>', 24);
const danger = pin('<div class="grid h-7 w-7 rotate-45 place-items-center rounded-[7px] border-2 border-hazard-on bg-hazard shadow-float"><b class="-rotate-45 leading-none text-hazard-on">!</b></div>', 28);
const Fit = ({ pad, ride }) => {
  const map = useMap();
  useEffect(() => {
    const fit = () => { map.invalidateSize(); map.fitBounds(ride ? ROUTE : [YOU, ...DANGERS.map((d) => d.at)], { paddingTopLeft: [pad[3], pad[0]], paddingBottomRight: [pad[1], pad[2]], maxZoom: 16, animate: false }); };
    fit(); const w = new ResizeObserver(fit); w.observe(map.getContainer()); return () => w.disconnect();
  }, [map, ride, pad.join()]);
  return null;
};
const Map = ({ ride, pad = [40, 40, 40, 40], credit = 'right-0 top-0' }) => (
  <div className="relative isolate h-full w-full">
    <MapContainer center={YOU} zoom={15} zoomControl={false} attributionControl={false} className="h-full w-full !rounded-none !bg-tint">
      <TileLayer className="map-tiles" url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <Fit pad={pad} ride={ride} />
      {ride && <><Polyline positions={ROUTE} pathOptions={{ color: look === 'a' ? 'rgb(var(--c-primary) / 0.3)' : '#fff', weight: 13 }} /><Polyline positions={ROUTE} pathOptions={{ color: 'rgb(var(--c-primary))', weight: 6, className: 'draw-route' }} eventHandlers={{ add: ({ target }) => target.getElement()?.setAttribute('pathLength', 1) }} /><Marker position={END} icon={end} /></>}
      {DANGERS.map((d) => <Marker key={d.title} position={d.at} icon={danger} />)}<Marker position={YOU} icon={you} />
    </MapContainer>
    <p className={`absolute z-[1000] bg-surface/85 px-1.5 text-[12px] leading-5 text-muted ${credit}`}>© OpenStreetMap</p>
  </div>
);

/* Shared pieces */
const useWide = () => { const q = matchMedia('(min-width: 768px)'); const [w, set] = useState(q.matches); useEffect(() => { const f = () => set(q.matches); q.addEventListener('change', f); return () => q.removeEventListener('change', f); }, []); return w; };
const useSos = () => { const [n, set] = useState(null); useEffect(() => { if (n === null) return undefined; const t = setTimeout(() => set(n > 1 ? n - 1 : null), 1000); return () => clearTimeout(t); }, [n]); return [n, () => set(n === null ? 5 : null)]; };
const Sos = ({ className = 'h-16 min-w-[92px] rounded-full' }) => {
  const [n, tap] = useSos();
  return <button type="button" onClick={tap} aria-label={n === null ? 'Send SOS' : 'Cancel SOS'} className={`${press} sheen flex shrink-0 flex-col items-center justify-center text-title leading-tight shadow-[0_0_0_4px_rgb(var(--c-sos)/0.2),0_10px_22px_-6px_rgb(var(--c-sos)/0.7)] ${n === null ? 'bg-sos text-sos-on' : 'bg-white !bg-none text-black'} ${className}`}>{n === null ? 'SOS' : <><span className="tabular-nums">{n}</span><span className="text-small">Cancel</span></>}</button>;
};
const NAV = [[Home, 'Home'], [Navigation, 'Ride'], [ShieldAlert, 'Dangers'], [MoreHorizontal, 'More']];
const Nav = ({ on, off, className, vertical }) => <nav aria-label="Main" className={className}>{NAV.map(([Icon, name], i) => <button key={name} type="button" className={`flex min-h-[60px] min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-[18px] text-small ${vertical ? 'w-full flex-none py-2.5' : ''} ${i ? off : on}`}><Icon className="h-[22px] w-[22px]" strokeWidth={i ? 2 : 2.6} />{name}</button>)}</nav>;
const Faces = ({ ring = 'border-surface' }) => <span className="flex shrink-0">{['M', 'R'].map((x, i) => <span key={x} className={`grid h-10 w-10 place-items-center rounded-full border-2 font-bold ${ring} ${i ? '-ml-3 bg-tint text-ink' : 'bg-primary text-primary-on'}`}>{x}</span>)}</span>;
const Logo = ({ className = 'h-11 w-11' }) => <span className={`grid shrink-0 place-items-center rounded-[14px] bg-white shadow-raise ${className}`}><img src="/logo.png" alt="PathProhori" className="h-[70%] w-auto" /></span>;
const Field = ({ label, type = 'text', className }) => <label className="block"><span className="mb-1.5 block text-small font-semibold">{label}</span><span className="relative block"><input type={type} className={`min-h-control w-full rounded-control border border-edge px-4 text-body outline-none focus:border-primary focus:shadow-[0_0_0_4px_rgb(var(--c-primary)/0.25)] ${className}`} />{type === 'password' && <Eye className="absolute right-4 top-4 h-5 w-5 text-muted" />}</span></label>;
const Form = ({ field = 'bg-surface', button = 'bg-primary text-primary-on' }) => <form onSubmit={(e) => e.preventDefault()} className="space-y-4"><Field label="Email" type="email" className={field} /><Field label="Password" type="password" className={field} /><button type="submit" className={`${press} sheen !mt-6 min-h-control w-full rounded-control font-semibold shadow-raise ${button}`}>Sign in</button><p className="text-muted">New here? <a href="#new" className="font-semibold text-primary underline underline-offset-4">Create an account</a></p></form>;
const Danger999 = () => <a href="#call" className="inline-flex min-h-touch items-center gap-2 font-semibold text-danger underline underline-offset-4"><Phone className="h-5 w-5" />In danger? Call 999</a>;

/* A: Night glass. The map is the whole screen; everything floats on it. */
const Dial = () => (
  <span className="relative grid h-[104px] w-[104px] shrink-0 place-items-center">
    <svg viewBox="0 0 104 104" fill="none" aria-hidden="true" className="absolute inset-0 -rotate-90"><circle cx="52" cy="52" r="45" stroke="rgb(255 255 255 / 0.12)" strokeWidth="8" /><circle cx="52" cy="52" r="45" pathLength="100" strokeDasharray="44 100" stroke="rgb(var(--c-primary))" strokeWidth="8" strokeLinecap="round" /></svg>
    <span className="text-center leading-none"><b className="block text-[34px] tabular-nums">14</b><span className="text-small text-muted">min</span></span>
  </span>
);
const NightPanel = ({ ride, setRide }) => ride ? (
  <div className="arrive space-y-4">
    <div className="flex items-center gap-4"><Dial /><div className="min-w-0"><p className="text-small text-muted">On the way to</p><h1 className="text-title">ধানমন্ডি ২৭</h1><p className="mt-1 text-small">Due 11:43 pm</p><p className="text-small text-muted">Location sent 10 sec ago</p></div></div>
    <button type="button" onClick={() => setRide(false)} className={`${press} sheen min-h-control w-full rounded-[18px] bg-primary font-bold text-primary-on`}>I've arrived</button>
    <div className="well-night flex items-center gap-3 rounded-[18px] p-3"><Car className="mx-2 h-6 w-6 shrink-0 text-primary" /><span className="min-w-0 flex-1"><b className="block">{PLATE}</b><span className="text-small text-muted">CNG</span></span><Faces ring="border-[#141b2e]" /></div>
  </div>
) : (
  <div className="arrive space-y-3">
    <button type="button" onClick={() => setRide(true)} className={`${press} well-night flex min-h-[64px] w-full items-center gap-3 rounded-[20px] pl-5 pr-2 text-left`}><span className="flex-1 text-lead">Where are you going?</span><span className="sheen grid h-12 w-12 place-items-center rounded-[14px] bg-primary text-primary-on"><ArrowRight className="h-6 w-6" /></span></button>
    <div className="grid grid-cols-2 gap-3">{RECENT.map((r) => <button key={r.title} type="button" onClick={() => setRide(true)} className={`${press} rounded-[18px] border border-white/10 bg-white/5 px-4 py-3 text-left`}><b className="block truncate">{r.title}</b><span className="text-small text-muted">{r.detail}</span></button>)}</div>
    <div className="flex items-center gap-3 px-1"><Faces ring="border-[#141b2e]" /><span><b className="block">Ma and Rafi</b><span className="text-small text-muted">They get your SOS</span></span></div>
  </div>
);
const Night = ({ page, ride, setRide, wide }) => {
  if (page === 'login') return (
    <div className="relative h-full overflow-y-auto"><div className="fixed inset-0"><Map ride pad={[short ? 20 : 60, 60, wide ? 60 : short ? 490 : 500, wide ? 520 : 60]} /><div className="absolute inset-0 z-[1001] bg-gradient-to-t from-page via-page/50 to-transparent md:bg-gradient-to-r" /></div>
      <div className="relative z-10 flex min-h-full flex-col justify-end p-3 md:w-[480px] md:justify-center md:p-10"><div className="arrive panel-night rounded-[30px] p-6"><div className="mb-6 flex items-center gap-4"><Logo className="h-14 w-14" /><div><p className="text-small text-muted">PathProhori</p><h1 className="text-title">Sign in</h1></div></div><Form field="bg-black/30" /><div className="mt-3"><Danger999 /></div></div></div></div>
  );
  return (
    <div className="relative h-full overflow-hidden">
      <Map ride={ride} pad={wide ? [60, 460, 60, 150] : [110, 40, ride ? 400 : 380, 40]} credit={wide ? 'bottom-0 left-[120px]' : 'right-0 top-[84px]'} />
      <header className="panel-night absolute left-3 right-3 top-3 z-10 flex items-center gap-3 rounded-[22px] p-2.5 md:left-[128px] md:right-auto md:pr-6"><span className="md:hidden"><Logo /></span><span className="sheen hidden h-11 w-11 place-items-center rounded-[14px] bg-hazard text-hazard-on md:grid"><TriangleAlert className="h-6 w-6" /></span><span className="min-w-0 flex-1"><b className="block">{ride ? 'Your ride is being shared' : '3 dangers near you'}</b><span className="text-small text-muted">{ride ? 'Ma and Rafi can follow it' : 'Farmgate, within 800 m'}</span></span><button type="button" aria-label="Mic on" className="grid h-11 w-11 place-items-center rounded-full bg-white/10 text-primary md:ml-4"><Mic className="h-5 w-5" /></button></header>
      {wide && <aside className="panel-night absolute bottom-3 left-3 top-3 z-10 flex w-[100px] flex-col items-center gap-4 rounded-[28px] p-2.5 pt-4"><Logo className="h-14 w-14" /><Nav vertical className="flex w-full flex-col gap-1" on="bg-white/15 font-bold text-ink" off="text-muted hover:bg-white/5" /></aside>}
      <section className="panel-night absolute bottom-[104px] left-3 right-3 z-10 rounded-[28px] p-4 md:bottom-auto md:left-auto md:top-3 md:w-[400px] md:p-5"><NightPanel ride={ride} setRide={setRide} />{wide && <div className="mt-5 space-y-1 border-t border-white/10 pt-3">{DANGERS.map((d) => <p key={d.title} className="flex items-center gap-3 py-1.5"><TriangleAlert className="h-5 w-5 text-hazard" /><span><b className="block">{d.title}</b><span className="text-small text-muted">{d.detail}</span></span></p>)}</div>}</section>
      {wide ? <div className="absolute bottom-6 right-6 z-10"><Sos className="h-[84px] w-[84px] rounded-full" /></div> : <div className="absolute bottom-3 left-3 right-3 z-10 flex gap-2.5"><Nav className="panel-night flex min-w-0 flex-1 rounded-[26px] p-2" on="bg-white/15 font-bold text-ink" off="text-muted" /><Sos className="h-[78px] w-[78px] rounded-[26px]" /></div>}
    </div>
  );
};

/* B: Bright blue. Tiles of different sizes; the map is one of them. */
const Tile = ({ className = '', children, ...props }) => { const Tag = props.onClick ? 'button' : 'div'; return <Tag {...props} className={`relative overflow-hidden rounded-[26px] text-left shadow-raise ${props.onClick ? press : ''} ${className}`}>{children}</Tag>; };
const Line = () => <div className="relative my-5 h-2 rounded-full bg-white/25"><div className="h-2 w-[44%] rounded-full bg-white" /><span className="absolute -top-[14px] left-[44%] grid h-9 w-9 -translate-x-1/2 place-items-center rounded-full bg-white text-primary shadow-float"><Car className="h-5 w-5" /></span></div>;
const Bright = ({ page, ride, setRide, wide }) => {
  if (page === 'login') return (
    <div className="page-blue flex h-full overflow-y-auto"><div className="mx-auto flex w-full max-w-[480px] flex-col p-5 md:justify-center"><div className="arrive space-y-5"><div className="flex items-center gap-3 text-lead font-bold"><Logo />PathProhori</div>{!wide && <Tile className="h-[190px]"><Map ride pad={[40, 40, 40, 40]} /></Tile>}<h1 className="text-alert">Sign in</h1><Form /><Danger999 /></div></div>{wide && <div className="flex-1 p-5"><Tile className="h-full"><Map ride pad={[80, 80, 220, 80]} /><p className="panel-blue absolute bottom-5 left-5 z-[1000] max-w-[360px] rounded-[22px] p-5 text-title">Start a ride, and your guardians can follow it on the map.</p></Tile></div>}</div>
  );
  const hero = ride ? (
    <Tile className="panel-blue p-5"><p className="text-white/85">On the way to ধানমন্ডি ২৭</p><h1 className="text-[44px] font-bold leading-tight tabular-nums">14 min left</h1><Line /><div className="flex justify-between text-small"><span>Started 11:18 pm</span><b>Due 11:43 pm</b></div><button type="button" onClick={() => setRide(false)} className={`${press} mt-5 min-h-control w-full rounded-[18px] bg-white font-bold text-primary`}>I've arrived</button></Tile>
  ) : (
    <Tile onClick={() => setRide(true)} className="panel-blue flex w-full items-end gap-4 p-5 pt-9"><span className="flex-1"><span className="block text-[30px] font-bold leading-[1.2]">Where are you going?</span><span className="mt-1 block text-white/85">Set a place and start your ride</span></span><span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-white text-primary shadow-float"><ArrowRight className="h-6 w-6" /></span></Tile>
  );
  const map = <Tile className="h-[34dvh] md:h-full"><Map ride={ride} pad={[90, 50, 40, 50]} credit="bottom-0 right-3" /><div className="glass absolute left-3 top-3 z-[1000] flex items-center gap-2.5 rounded-full py-2 pl-2 pr-4 shadow-float"><span className="grid h-9 w-9 place-items-center rounded-full bg-hazard text-hazard-on"><TriangleAlert className="h-5 w-5" /></span><span className="leading-tight"><b className="block">3 dangers near you</b><span className="text-small text-muted">Farmgate, within 800 m</span></span></div></Tile>;
  const tiles = <div className="grid grid-cols-2 gap-3">{!ride && RECENT.map((r) => <Tile key={r.title} onClick={() => setRide(true)} className="bg-surface p-4"><Clock className="mb-4 h-6 w-6 text-primary" /><b className="block truncate text-lead">{r.title}</b><span className="text-small text-muted">{r.detail}</span></Tile>)}<Tile className="bg-surface p-4"><Faces /><b className="mt-3 block text-lead">Ma and Rafi</b><span className="text-small text-muted">{ride ? 'They can follow this ride' : 'They get your SOS'}</span></Tile>{ride ? <Tile className="bg-surface p-4"><Car className="mb-4 h-7 w-7 text-primary" /><b className="block">{PLATE}</b><span className="text-small text-muted">CNG</span></Tile> : <Tile className="bg-hazard/25 p-4"><TriangleAlert className="mb-4 h-7 w-7" /><b className="block text-lead leading-snug">Street lights out</b><span className="text-small">350 m away</span></Tile>}</div>;
  if (wide) return <div className="page-blue flex h-full gap-4 p-4"><aside className="flex w-24 flex-col items-center gap-5 rounded-[28px] bg-surface p-2.5 pt-4 shadow-raise"><Logo className="h-14 w-14" /><Nav vertical className="flex w-full flex-col gap-1" on="bg-tint font-bold text-primary" off="text-muted hover:bg-tint/60" /></aside><div className="min-w-0 flex-1">{map}</div><div className="flex w-[380px] flex-col gap-3"><div className="arrive min-h-0 flex-1 space-y-3 overflow-y-auto p-1">{hero}{tiles}</div><div className="flex items-center justify-between rounded-[28px] bg-surface p-4 shadow-raise"><button type="button" className="flex items-center gap-2 px-2 font-semibold text-muted"><Mic className="h-5 w-5 text-primary" />Mic on</button><Sos /></div></div></div>;
  return <div className="page-blue flex h-full flex-col"><div className="min-h-0 flex-1 overflow-y-auto px-4 pb-5"><header className="flex items-center justify-between py-3"><span className="flex items-center gap-3 text-lead font-bold"><Logo />PathProhori</span><button type="button" aria-label="Mic on" className="grid h-11 w-11 place-items-center rounded-full bg-surface text-primary shadow-raise"><Mic className="h-5 w-5" /></button></header><div className="arrive space-y-3">{map}{hero}{tiles}</div></div><div className="flex items-center gap-1 rounded-t-[28px] bg-surface px-3 pb-3 pt-2.5 shadow-sheet"><Nav className="flex min-w-0 flex-1" on="font-bold text-primary" off="text-muted" /><Sos /></div></div>;
};

/* C: Jamdani plum. Woven pattern from the logo's colour family, and the ride as a ticket. */
const Stop = ({ square, label, value }) => <div className="flex items-center gap-3"><span className={`h-4 w-4 shrink-0 border-4 border-primary ${square ? 'rounded-[4px] bg-primary' : 'rounded-full'}`} /><span><span className="block text-small text-muted">{label}</span><b className="block text-lead">{value}</b></span></div>;
const Ticket = ({ ride, setRide }) => (
  <div className="ticket-shade"><div className="ticket rounded-[22px]" style={{ '--tear': ride ? '132px' : '146px' }}>
    <div className={`p-5 ${ride ? 'h-[132px]' : 'h-[146px]'}`}>{ride ? <div className="flex h-full items-center justify-between"><div><p className="text-small text-muted">Time left</p><p className="text-[46px] font-bold leading-none tabular-nums text-primary">14<span className="ml-1 text-lead text-ink">min</span></p><p className="mt-1 text-small text-muted">Due 11:43 pm</p></div><div className="rounded-[10px] border-[3px] border-ink px-3 py-1.5 text-center font-bold leading-snug">ঢাকা মেট্রো-থ<br /><span className="text-title">১৪-২৭৩৬</span></div></div> : <div className="relative space-y-3"><span className="absolute left-[7px] top-9 h-7 border-l-2 border-dotted border-edge" /><Stop label="From" value="Farmgate" /><Stop square label="To" value="Where are you going?" /></div>}</div>
    <div className="mx-5 border-t-2 border-dashed border-line" />
    <div className="p-5 pt-4"><button type="button" onClick={() => setRide(!ride)} className={`${press} sheen flex min-h-control w-full items-center justify-center gap-2 rounded-control bg-primary font-bold text-primary-on`}>{ride ? "I've arrived" : <>Choose a place<ArrowRight className="h-5 w-5" /></>}</button></div>
  </div></div>
);
const PlumRow = ({ icon: Icon, tone, title, detail, faces }) => <button type="button" className="group flex min-h-[64px] w-full cursor-pointer items-center gap-3 border-b border-line py-2 text-left last:border-0">{faces ? <Faces ring="border-page" /> : <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-[12px] ${tone || 'bg-tint text-primary'}`}><Icon className="h-5 w-5" /></span>}<span className="flex-1"><b className="block">{title}</b><span className="text-small text-muted">{detail}</span></span><ChevronRight className="h-5 w-5 text-muted transition-transform duration-quick group-hover:translate-x-1" /></button>;
const Plum = ({ page, ride, setRide, wide }) => {
  if (page === 'login') return <div className="flex h-full"><div className="flex w-full flex-col overflow-y-auto bg-page md:w-[500px] md:shrink-0"><div className="panel-plum weave px-6 pb-16 pt-8"><Logo className="h-16 w-16" /><h1 className="mt-6 text-alert">Sign in</h1><p className="text-white/85">PathProhori</p></div><div className="arrive relative -mt-8 mx-4 rounded-[24px] bg-surface p-6 shadow-float"><Form /></div><div className="p-6"><Danger999 /></div></div>{wide && <div className="panel-plum weave flex-1 p-6" style={{ '--weave': 0.1 }}><div className="h-full overflow-hidden rounded-[28px] shadow-float"><Map ride pad={[80, 80, 80, 80]} /></div></div>}</div>;
  const list = <div>{!ride && RECENT.map((r) => <PlumRow key={r.title} icon={Clock} {...r} />)}<PlumRow faces title="Ma and Rafi" detail={ride ? 'They can follow this ride' : 'They get your SOS'} /><PlumRow icon={TriangleAlert} tone="bg-hazard text-hazard-on" title="Street lights out" detail="350 m away, 20 min ago" /></div>;
  const head = <div><p className="text-white/85">{ride ? 'On the way to' : 'Farmgate, within 800 m'}</p><h1 className="text-title font-bold leading-tight min-[380px]:text-[28px]">{ride ? 'ধানমন্ডি ২৭' : '3 dangers near you'}</h1></div>;
  if (wide) return <div className="flex h-full"><aside className="panel-plum weave flex w-24 shrink-0 flex-col items-center gap-5 p-2 pt-4"><Logo className="h-14 w-14" /><Nav vertical className="flex w-full flex-col gap-1" on="bg-[#fff6ee] font-bold text-primary" off="text-white hover:bg-white/10" /></aside><div className="min-w-0 flex-1"><Map ride={ride} pad={[60, 60, 60, 60]} /></div><div className="flex w-[400px] shrink-0 flex-col bg-page"><div className="panel-plum weave px-6 pb-20 pt-7">{head}</div><div className="arrive relative -mt-14 min-h-0 flex-1 space-y-4 overflow-y-auto px-5"><Ticket ride={ride} setRide={setRide} />{list}</div><div className="flex items-center justify-between border-t border-line bg-surface p-4"><button type="button" className="flex items-center gap-2 px-2 font-semibold text-muted"><Mic className="h-5 w-5 text-primary" />Mic on</button><Sos /></div></div></div>;
  return <div className="flex h-full flex-col bg-page"><header className="panel-plum weave z-10 rounded-b-[26px] px-4 pb-4 pt-3 shadow-float"><div className="flex items-center gap-3"><Logo className="h-12 w-12" /><div className="flex-1">{head}</div><button type="button" aria-label="Mic on" className="grid h-11 w-11 place-items-center rounded-full bg-white/15"><Mic className="h-5 w-5" /></button></div></header><div className="relative -mt-6 min-h-[150px] flex-1"><Map ride={ride} pad={short ? [44, 40, 24, 40] : [60, 40, 60, 40]} credit="right-0 top-6" /></div><section className="arrive relative z-10 -mt-8 max-h-[56%] space-y-3 overflow-y-auto px-4 pb-3"><Ticket ride={ride} setRide={setRide} />{list}</section><div className="flex items-center gap-1 border-t border-line bg-surface px-3 py-2.5"><Nav className="flex min-w-0 flex-1" on="bg-tint font-bold text-primary" off="text-muted" /><span className="w-1.5" /><Sos /></div></div>;
};

function App() {
  const wide = useWide();
  const [ride, setRide] = useState(query.get('s') === 'ride');
  const Page = { a: Night, b: Bright, c: Plum }[look];
  return <div className="h-[100dvh] overflow-hidden bg-page text-ink"><Page key={ride} page={query.get('s') === 'login' ? 'login' : 'app'} ride={ride} setRide={setRide} wide={wide} /></div>;
}
createRoot(document.getElementById('root')).render(<App />);
