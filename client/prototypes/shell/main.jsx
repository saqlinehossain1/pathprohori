// Preview only: three desktop layouts with sample data. No API calls; SOS does nothing here.
import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import L from 'leaflet';
import { MapContainer, Marker, Polyline, TileLayer, ZoomControl } from 'react-leaflet';
import { Bell, ChevronRight, Home, MessageCircle, Mic, MoreHorizontal, Navigation, Phone, Search, ShieldAlert, User } from 'lucide-react';
import 'leaflet/dist/leaflet.css';
import './preview.css';
import Button from '../../src/components/common/Button';
import Input from '../../src/components/common/Input';

const query = new URLSearchParams(location.search);
const MAIN = [['Home', Home], ['Ride', Navigation], ['Dangers', ShieldAlert]];
const MORE = [['Alerts', Bell], ['Voice settings', Mic], ['Profile', User]];
const you = [23.7583, 90.3893];
const route = [you, [23.7561, 90.3853], [23.7543, 90.3797], [23.7555, 90.3752]];
const icon = (html, size) => L.divIcon({ className: '', html, iconSize: [size, size], iconAnchor: [size / 2, size / 2] });
const youIcon = icon('<div style="width:26px;height:26px;border-radius:50%;background:rgb(var(--c-primary));border:4px solid #fff;box-shadow:var(--shadow-float)"></div>', 26);
const dangerIcon = icon('<div style="width:30px;height:30px;display:grid;place-items:center;transform:rotate(45deg);background:rgb(var(--c-hazard));border:2px solid rgb(var(--c-on-hazard))"><b style="transform:rotate(-45deg);color:rgb(var(--c-on-hazard))">!</b></div>', 30);
const endIcon = icon('<div style="width:22px;height:22px;background:rgb(var(--c-ink));border:4px solid #fff"></div>', 22);

const Map = () => (
  <div className="absolute inset-0 isolate bg-tint">
    <MapContainer center={[23.7568, 90.3825]} zoom={15} zoomControl={false} className="h-full w-full" style={{ borderRadius: 0 }}>
      <TileLayer className="quiet-tiles" url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="© OpenStreetMap" />
      <ZoomControl position="topright" />
      <Polyline positions={route} pathOptions={{ color: 'rgb(var(--c-surface))', weight: 11 }} />
      <Polyline positions={route} pathOptions={{ color: 'rgb(var(--c-primary))', weight: 6 }} />
      <Marker position={you} icon={youIcon} /><Marker position={route[3]} icon={endIcon} /><Marker position={[23.7605, 90.3842]} icon={dangerIcon} />
    </MapContainer>
  </div>
);

const Sos = ({ className = '' }) => <button type="button" aria-label="Send SOS" className={`h-16 min-w-[92px] shrink-0 rounded-full bg-sos px-6 text-title text-sos-on ${className}`}>SOS</button>;
const Logo = ({ word = true }) => <span className="flex items-center gap-2 text-lead font-bold"><img src="/logo.png" alt={word ? '' : 'PathProhori'} className="h-9" />{word && 'PathProhori'}</span>;

const Row = ({ icon: Icon, title, detail, amber }) => (
  <button type="button" className="flex min-h-[64px] w-full items-center gap-3 border-b border-line text-left last:border-0">
    <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-control ${amber ? 'bg-hazard text-hazard-on' : 'bg-tint'}`}><Icon className="h-[22px] w-[22px]" /></span>
    <span className="min-w-0 flex-1"><span className="block font-semibold">{title}</span><span className="block text-small text-muted">{detail}</span></span><ChevronRight className="h-5 w-5 text-muted" />
  </button>
);
const HomePanel = () => (
  <div className="space-y-5"><div><h1 className="text-title">Farmgate</h1><p className="text-small text-muted">1 danger report within 800 m</p></div>
    <button type="button" className="flex min-h-control w-full items-center gap-3 rounded-control bg-tint px-4 text-lead"><Search className="h-[22px] w-[22px]" />Where to?</button>
    <Button className="w-full">Start ride</Button>
    <div><Row amber icon={ShieldAlert} title="Street lights out" detail="350 m away, 20 min ago, confirmed by 4" /><Row icon={User} title="Ma and Rafi" detail="They will see your ride" /></div></div>
);
const ProfilePage = () => (
  <div className="mx-auto w-full max-w-xl space-y-5"><h1 className="text-title">Profile</h1><Input label="Full name" defaultValue="Nadia Islam" /><Input label="Phone" defaultValue="01700000000" /><Input label="Email" defaultValue="nadia@example.com" disabled />
    <h2 className="pt-3 text-lead">Guardians</h2><div><Row icon={User} title="Ma" detail="01700000001" /><Row icon={User} title="Rafi" detail="01700000002" /></div><Button>Save changes</Button></div>
);

const item = (active) => `flex cursor-pointer select-none items-center rounded-control transition-colors duration-quick hover:bg-tint ${active ? 'bg-tint font-bold text-primary' : 'text-ink'}`;

// A: wide sidebar with everything written out, SOS at its foot
const Sidebar = ({ page, go }) => (
  <div className="flex h-full">
    <aside className="flex w-[248px] shrink-0 flex-col border-r border-line bg-surface p-4">
      <div className="px-3 pb-5 pt-1"><Logo /></div>
      <nav className="space-y-1">{[...MAIN, ...MORE].map(([name, Icon]) => <button key={name} type="button" onClick={() => go(name)} className={`${item(page === name)} min-h-[48px] w-full gap-3 px-3`}><Icon className="h-[22px] w-[22px]" />{name}</button>)}</nav>
      <div className="mt-auto space-y-1"><button type="button" className={`${item(false)} min-h-[48px] w-full gap-3 px-3`}><MessageCircle className="h-[22px] w-[22px]" />Ask Prohori</button><button type="button" className={`${item(false)} min-h-[48px] w-full gap-3 px-3`}><Phone className="h-[22px] w-[22px]" />Call someone</button><div className="pt-3"><Sos className="w-full" /></div></div>
    </aside>
    {page === 'Profile' ? <main className="flex-1 overflow-y-auto p-8"><ProfilePage /></main> : <><main className="w-[360px] shrink-0 overflow-y-auto border-r border-line bg-surface p-5"><HomePanel /></main><div className="relative flex-1"><Map /></div></>}
  </div>
);

// B: top bar, the map takes the whole window and the panel floats on it
const TopBar = ({ page, go }) => (
  <div className="flex h-full flex-col">
    <header className="flex h-[84px] shrink-0 items-center gap-2 border-b border-line bg-surface pl-6 pr-4">
      <Logo /><nav className="ml-5 flex flex-1 gap-1">{[...MAIN, ...MORE.slice(0, 1)].map(([name, Icon]) => <button key={name} type="button" onClick={() => go(name)} className={`${item(page === name)} min-h-[48px] gap-2 px-3`}><Icon className="h-[22px] w-[22px]" />{name}</button>)}<button type="button" onClick={() => go('Profile')} className={`${item(page === 'Profile')} min-h-[48px] gap-2 px-3`}><MoreHorizontal className="h-[22px] w-[22px]" />More</button></nav><Sos />
    </header>
    {page === 'Profile' ? <main className="flex-1 overflow-y-auto p-8"><ProfilePage /></main> : <div className="relative flex-1"><Map /><main className="absolute left-5 top-5 max-h-[calc(100%-40px)] w-[360px] overflow-y-auto rounded-sheet bg-surface p-5 shadow-float"><HomePanel /></main></div>}
  </div>
);

// C: the phone bar turned on its side, SOS bottom right like on the phone
const Rail = ({ page, go }) => (
  <div className="flex h-full">
    <aside className="flex w-[96px] shrink-0 flex-col items-center border-r border-line bg-surface py-4">
      <Logo word={false} />
      <nav className="mt-5 w-full space-y-1 px-2">{[...MAIN, MORE[0], ['More', MoreHorizontal]].map(([name, Icon]) => { const on = page === name || (name === 'More' && page === 'Profile'); return <button key={name} type="button" onClick={() => go(name === 'More' ? 'Profile' : name)} className={`${item(on)} min-h-[68px] w-full flex-col justify-center gap-0.5 text-small`}><Icon className="h-[22px] w-[22px]" />{name}</button>; })}</nav>
    </aside>
    {page === 'Profile' ? <main className="flex-1 overflow-y-auto p-8"><ProfilePage /></main> : <div className="relative flex-1"><Map /></div>}
    <aside className={`flex shrink-0 flex-col border-l border-line bg-surface ${page === 'Profile' ? 'w-[132px]' : 'w-[372px]'}`}>
      <main className="flex-1 overflow-y-auto p-5">{page !== 'Profile' && <HomePanel />}</main>
      <div className="flex items-center justify-between gap-3 border-t border-line p-5">{page !== 'Profile' && <button type="button" className={`${item(false)} min-h-[48px] gap-2 px-3`}><Phone className="h-[22px] w-[22px]" />Call someone</button>}<Sos /></div>
    </aside>
  </div>
);

const LAYOUTS = { a: ['A: Sidebar', Sidebar], b: ['B: Top bar', TopBar], c: ['C: Rail', Rail] };
function App() {
  const [v, setV] = useState(query.get('v') || 'a');
  const [page, setPage] = useState(query.get('page') || 'Home');
  const [dark, setDark] = useState(query.get('theme') === 'dark');
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  const Layout = LAYOUTS[v][1];
  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden">
      <div className="flex shrink-0 flex-wrap items-center gap-2 bg-ink px-4 py-2 text-small text-surface">{Object.entries(LAYOUTS).map(([key, [name]]) => <button key={key} type="button" aria-pressed={v === key} onClick={() => setV(key)} className={`min-h-touch rounded-control px-4 font-semibold ${v === key ? 'bg-surface text-ink' : ''}`}>{name}</button>)}<button type="button" onClick={() => setDark(!dark)} className="ml-auto min-h-touch px-3 underline">{dark ? 'Show light' : 'Show dark'}</button></div>
      <div className="min-h-0 flex-1"><Layout page={page} go={setPage} /></div>
    </div>
  );
}
createRoot(document.getElementById('root')).render(<App />);
