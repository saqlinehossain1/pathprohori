// Preview only: three danger feeds in the blue look. Sample data, no API calls, nothing is sent.
// Query: v=a|b|c, s=<state in samples.js>
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import L from 'leaflet';
import { MapContainer, Marker, TileLayer, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { ArrowLeft, BadgeCheck, Camera, Check, ChevronDown, ChevronRight, List, LocateOff, Map as MapIcon, MapPin, Maximize2, Megaphone, MessageCircle, Minimize2, Plus, Search, Ellipsis, X } from 'lucide-react';
import './preview.css';
import Button from '../../src/components/common/Button';
import EmptyState from '../../src/components/common/EmptyState';
import ErrorState from '../../src/components/common/ErrorState';
import Input, { fieldClass } from '../../src/components/common/Input';
import Skeleton from '../../src/components/common/Skeleton';
import MicButton from '../../src/components/layout/MicButton';
import MobileBottomNav from '../../src/components/layout/MobileBottomNav';
import { FeedbackProvider } from '../../src/context/FeedbackContext';
import { VoiceContext } from '../../src/context/VoiceContext';
import { cn } from '../../src/utils/cn';
import { ago } from '../../src/utils/ago';
import { DANGERS, HERE, KINDS, LONG, YOU, iconFor } from './samples';

const query = new URLSearchParams(location.search);
const version = query.get('v') || 'a';
const none = () => {};
const PRESS = 'cursor-pointer transition-transform duration-quick ease-settle active:scale-[0.96]';
const CARD = 'rounded-sheet bg-surface shadow-raise';
const BLUE = 'surface-deep streets overflow-hidden rounded-sheet shadow-float';

const metresFromYou = ([lat, lng]) => Math.hypot((lat - YOU[0]) * 111320, (lng - YOU[1]) * 111320 * Math.cos((YOU[0] * Math.PI) / 180));
const far = (metres) => (metres < 950 ? `${Math.round(metres / 50) * 50} m` : `${(metres / 1000).toFixed(1)} km`);
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const age = (d) => ago(Date.now() - d.minutes * 60000);
const confirmed = (d) => (d.yes ? plural(d.yes, 'person confirmed', 'people confirmed') : 'Not confirmed yet');

/* Danger signs: shape, colour and word all say how bad it is, like signs on the road.
   Eight sides like a stop sign, a diamond like a caution sign, a plain circle for the rest. */
const LEVELS = { high: 'Serious', medium: 'Take care', low: 'Minor' };
const SHAPES = {
  high: '<path d="M14 3h16l11 11v16L30 41H14L3 30V14Z" fill="rgb(var(--c-danger-sign, 196 18 47))" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>',
  medium: '<rect x="7" y="7" width="30" height="30" rx="5" transform="rotate(45 22 22)" fill="rgb(var(--c-hazard))" stroke="#fff" stroke-width="3"/>',
  low: '<circle cx="22" cy="22" r="17" fill="rgb(var(--c-surface))" stroke="rgb(var(--c-ink))" stroke-width="3.5"/>',
};
const MARK = { high: '#fff', medium: 'rgb(var(--c-on-hazard))', low: 'rgb(var(--c-ink))' };
const Sign = ({ d, className = 'h-12 w-12' }) => {
  const Icon = iconFor(d.kind);
  return (
    <span className={cn('relative grid shrink-0 place-items-center', className)} aria-hidden="true">
      <svg viewBox="0 0 44 44" className="absolute inset-0 h-full w-full" dangerouslySetInnerHTML={{ __html: SHAPES[d.level] }} />
      <Icon className="relative h-[42%] w-[42%]" strokeWidth={2.5} style={{ color: MARK[d.level] }} />
    </span>
  );
};
const signPin = (level, on) => {
  const size = on ? 56 : 44;
  const inner = on ? 52 : 32;
  return L.divIcon({
    className: '', iconSize: [size, size], iconAnchor: [size / 2, size / 2],
    html: `<div class="grid h-full w-full place-items-center"><svg viewBox="0 0 44 44" width="${inner}" height="${inner}" style="filter:drop-shadow(0 2px 4px rgb(20 40 110/.4))">${SHAPES[level]}<path d="M22 13v10M22 29.5v.5" stroke="${MARK[level]}" stroke-width="4.5" stroke-linecap="round"/></svg></div>`,
  });
};
const youPin = L.divIcon({ className: '', iconSize: [40, 40], iconAnchor: [20, 20], html: '<div class="grid h-10 w-10 place-items-center rounded-full border-[3px] border-white bg-primary font-bold text-primary-on shadow-float">N</div>' });

const Follow = ({ dangers, chosen, inset, small, you }) => {
  const map = useMap();
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const show = () => {
    map.invalidateSize({ animate: false });
    if (chosen) {
      map.setView(chosen.at, 15, { animate: false });
      map.panBy([0, (inset[1] - inset[0]) / 2], { animate: !still, duration: 0.2 });
      return;
    }
    const points = [...(you ? [YOU] : []), ...dangers.filter((d) => metresFromYou(d.at) < 5000).map((d) => d.at)];
    if (points.length) map.fitBounds(points, { paddingTopLeft: [32, inset[0]], paddingBottomRight: [32, inset[1]], maxZoom: 16, animate: false });
  };
  useEffect(show, [map, chosen?.id, dangers.length, inset[0], inset[1]]);
  useEffect(() => { small ? map.dragging.disable() : map.dragging.enable(); }, [map, small]);
  useEffect(() => { const watch = new ResizeObserver(show); watch.observe(map.getContainer()); return () => watch.disconnect(); }, [map, chosen?.id, dangers.length, inset[0], inset[1]]);
  return null;
};
const DangerMap = ({ f, inset = [30, 30], small }) => (
  <div className="relative isolate h-full w-full bg-tint">
    <MapContainer center={YOU} zoom={15} zoomControl={false} attributionControl={false} className="h-full w-full !rounded-none !bg-tint">
      <TileLayer className="map-tiles" url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
      {f.shown.map((d) => <Marker key={d.id} position={d.at} icon={signPin(d.level, d.id === f.openId)} title={`${LEVELS[d.level]}: ${d.title}`} zIndexOffset={d.id === f.openId ? 900 : 0} eventHandlers={{ click: () => f.open(d.id) }} />)}
      {!f.off && <Marker position={YOU} icon={youPin} interactive={false} keyboard={false} zIndexOffset={500} />}
      <Follow dangers={f.shown} chosen={f.shown.find((d) => d.id === f.openId)} inset={inset} small={small} you={!f.off} />
    </MapContainer>
    <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="absolute bottom-0 left-1/2 z-[1000] -translate-x-1/2 whitespace-nowrap rounded-t-md bg-surface/90 px-1.5 text-[12px] leading-5 text-muted">© OpenStreetMap</a>
  </div>
);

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

const FILTERS = [['all', 'All'], ['high', 'Serious'], ['near', 'Within 5 km'], ['checked', 'Checked'], ['mine', 'Mine']];
const Filters = ({ f, floating }) => {
  const field = useRef(null);
  const chips = useRef(null);
  useEffect(() => { if (f.searching) field.current?.focus(); }, [f.searching]);
  useEffect(() => { const on = chips.current?.querySelector('[aria-pressed=true]'); if (on) chips.current.scrollLeft = on.offsetLeft - chips.current.offsetWidth / 2 + on.offsetWidth / 2; }, [f.filter, f.searching]);
  const look = floating ? 'glass shadow-float' : 'bg-surface shadow-raise';
  if (f.searching) {
    return (
      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" aria-hidden="true" />
        <input ref={field} value={f.text} onChange={(e) => f.set({ text: e.target.value })} aria-label="Search dangers" placeholder="Search a place or danger" className={cn(fieldClass, 'pl-12 pr-14')} />
        <button type="button" aria-label="Close search" onClick={() => f.set({ searching: false, text: '' })} className="absolute right-1 top-1/2 grid h-11 w-11 -translate-y-1/2 cursor-pointer place-items-center"><X className="h-5 w-5" /></button>
      </div>
    );
  }
  return (
    <div ref={chips} role="group" aria-label="Show" className="relative -mx-4 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none]">
      <button type="button" aria-label="Search dangers" onClick={() => f.set({ searching: true })} className={cn('grid h-11 w-11 shrink-0 place-items-center rounded-full', PRESS, look)}><Search className="h-5 w-5" /></button>
      {FILTERS.filter(([key]) => key !== 'near' || !f.off).map(([key, label]) => {
        const on = f.filter === key;
        return <button key={key} type="button" aria-pressed={on} onClick={() => f.set({ filter: key, openId: null })} className={cn('flex min-h-touch shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-4 text-small font-semibold', PRESS, on ? 'bg-primary text-primary-on shadow-raise' : look)}>{on && <Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" />}{label}</button>;
      })}
    </div>
  );
};

const Meta = ({ d, f }) => (
  <span className="mt-0.5 block text-small text-muted">
    <b className="font-bold text-ink">{LEVELS[d.level]}</b>{!f.off && <> · <span className="whitespace-nowrap tabular-nums">{far(metresFromYou(d.at))}</span></>} · <span className="whitespace-nowrap tabular-nums">{age(d)}</span>
  </span>
);

/** Confirming keeps the list true, so it is one tap and shows what you chose. */
const Votes = ({ d, f }) => {
  const vote = f.votes[d.id];
  const count = { yes: d.yes + (vote === 'yes'), no: d.no + (vote === 'no') };
  return (
    <div>
      <p className="text-small font-semibold">Is it still there?</p>
      <div className="mt-2 grid grid-cols-2 gap-2.5">
        {[['yes', 'Yes', Check], ['no', 'No', X]].map(([key, label, Icon]) => (
          <button key={key} type="button" aria-pressed={vote === key} onClick={() => f.vote(d.id, key)} className={cn('flex min-h-[48px] items-center justify-center gap-2 rounded-control font-bold', PRESS, vote === key ? 'bg-primary text-primary-on' : 'bg-tint text-primary')}>
            <Icon className="h-5 w-5" strokeWidth={2.5} aria-hidden="true" />{label}<span className="tabular-nums font-semibold">{count[key]}</span>
          </button>
        ))}
      </div>
    </div>
  );
};
const Facts = ({ d }) => (
  <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-small text-muted">
    {d.checked && <li className="flex items-center gap-1.5 font-semibold text-primary"><BadgeCheck className="h-[18px] w-[18px]" aria-hidden="true" />Checked by the team</li>}
    {d.photo && <li className="flex items-center gap-1.5"><Camera className="h-[18px] w-[18px]" aria-hidden="true" />Has a photo</li>}
    <li>Goes away in {d.left} h</li>
  </ul>
);
const Discuss = ({ d }) => (
  <button type="button" onClick={none} className="flex min-h-[48px] w-full cursor-pointer items-center gap-2 border-t border-line pt-1 text-left font-bold text-primary"><MessageCircle className="h-5 w-5" aria-hidden="true" /><span className="flex-1">{d.comments ? plural(d.comments, 'comment', 'comments') : 'Write the first comment'}</span><ChevronRight className="h-5 w-5" aria-hidden="true" /></button>
);

const Row = ({ d, f, bare, onMap }) => {
  const on = f.openId === d.id;
  const box = useRef(null);
  useEffect(() => { if (on) box.current?.scrollIntoView({ block: 'nearest' }); }, [on]);
  return (
    <li ref={box} className="scroll-m-4 border-b border-line first:rounded-t-sheet last:rounded-b-sheet last:border-0">
      <button type="button" aria-expanded={on} onClick={() => f.open(on ? null : d.id)} className="flex min-h-[76px] w-full cursor-pointer items-center gap-3 rounded-[inherit] px-3 py-3 text-left active:bg-tint">
        {!bare && <Sign d={d} />}
        <span className="min-w-0 flex-1">
          <span className={cn('break-words font-bold', on ? 'block' : 'line-clamp-2')}>{d.title}</span>
          <Meta d={d} f={f} />
          <span className={cn('block break-words text-small text-muted', !on && 'truncate')}>{d.place}{!on && ` · ${d.yes} confirmed`}</span>
        </span>
        <ChevronDown className={cn('h-5 w-5 shrink-0 text-muted transition-transform duration-move', on && 'rotate-180')} aria-hidden="true" />
      </button>
      {on && (
        <div className="animate-rise space-y-3 px-4 pb-1">
          {d.text && <p className="text-pretty break-words">{d.text}</p>}
          <Facts d={d} />
          <Votes d={d} f={f} />
          {onMap && <button type="button" onClick={onMap} className="flex min-h-touch cursor-pointer items-center gap-2 font-bold text-primary"><MapIcon className="h-5 w-5" aria-hidden="true" />See it on the map</button>}
          <Discuss d={d} />
        </div>
      )}
    </li>
  );
};

/** Why there is nothing in the list, and the way on. */
const Nothing = ({ f }) => {
  if (f.loading) return <div role="status" className="space-y-3"><span className="sr-only">Loading dangers</span>{[0, 1, 2].map((i) => <Skeleton key={i} className="h-[76px] rounded-sheet" />)}</div>;
  if (f.failed) return <div className={CARD}><ErrorState title="Could not load dangers" message="There may be dangers near you that we cannot show." onRetry={() => f.show('list')} /></div>;
  if (!f.all.length) return <div className={CARD}><EmptyState icon={Megaphone} title="Nothing reported yet" message="No one has reported a danger. If you see one, tell others." /></div>;
  const name = f.text ? `"${f.text}"` : FILTERS.find(([key]) => key === f.filter)[1];
  return <div className={CARD}><EmptyState icon={Search} title={`Nothing under ${name}`} message={`${plural(f.all.length, 'other danger is', 'other dangers are')} hidden.`} action={<Button variant="secondary" onClick={() => f.set({ filter: 'all', text: '', searching: false })}>Show all</Button>} /></div>;
};
const OffNote = ({ f }) => f.off && !f.loading && !f.failed && <div className={cn(CARD, 'flex items-center gap-3 p-4')}><LocateOff className="h-6 w-6 shrink-0 text-muted" aria-hidden="true" /><p className="min-w-0 flex-1 text-small">Location is off, so the newest come first.</p><button type="button" onClick={() => f.show('list')} className="min-h-touch shrink-0 cursor-pointer px-1 font-bold text-primary">Turn on</button></div>;
const Thanks = ({ f }) => f.sent && <div role="status" className="animate-rise flex items-center gap-3 rounded-sheet bg-tint p-4"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary text-primary-on"><Check className="h-6 w-6" strokeWidth={3} aria-hidden="true" /></span><p className="min-w-0 flex-1"><b className="block">Report sent</b><span className="text-small text-muted">People near it can see it now.</span></p><button type="button" aria-label="Close" onClick={() => f.set({ sent: false })} className="grid h-11 w-11 cursor-pointer place-items-center"><X className="h-5 w-5" /></button></div>;
const summary = (f) => {
  if (f.loading) return 'Looking for dangers';
  if (f.failed) return 'Dangers did not load';
  if (!f.all.length) return 'Nothing reported yet';
  if (f.off) return plural(f.all.length, 'danger reported', 'dangers reported');
  const near = f.all.filter((d) => metresFromYou(d.at) <= 1000).length;
  return near ? `${plural(near, 'danger', 'dangers')} within 1 km` : 'None within 1 km';
};

/* Reporting, the same in all three. Two taps for most reports: what, then send. */
const Report = ({ f }) => {
  const r = f.reporting;
  const back = r.kind ? () => f.report() : () => f.set({ reporting: null });
  const change = (more) => f.set({ reporting: { ...r, ...more } });
  return (
    <div role="dialog" aria-label="Report a danger" className="page-light animate-rise absolute inset-0 z-[1100] flex flex-col">
      <div className="flex shrink-0 items-center gap-1 px-4 pt-2">
        <button type="button" aria-label="Back" onClick={back} className={cn('-ml-2 grid h-12 w-12 shrink-0 place-items-center rounded-full', PRESS)}><ArrowLeft className="h-6 w-6" /></button>
        <h1 className="text-title">{r.kind ? 'Check and send' : 'What did you see?'}</h1>
      </div>
      {!r.kind ? (
        <div className="grid min-h-0 flex-1 auto-rows-fr grid-cols-2 gap-3 overflow-y-auto px-4 pb-4 pt-2">
          {KINDS.map(({ name, icon: Icon, level }) => (
            <button key={name} type="button" onClick={() => change({ kind: name, level, title: name === 'Something else' ? '' : name })} className={cn(CARD, 'flex min-h-[92px] flex-col items-start justify-between gap-2 p-4 text-left', PRESS)}>
              <Icon className="h-8 w-8 text-primary" aria-hidden="true" /><span className="font-bold leading-snug">{name}</span>
            </button>
          ))}
        </div>
      ) : (
        <>
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 pb-4 pt-2">
            <div className={cn(CARD, 'space-y-4 p-4')}>
              <Input label="What is it?" value={r.title} onChange={(e) => change({ title: e.target.value })} placeholder="Broken manhole cover" />
              <fieldset>
                <legend className="mb-2 text-small font-semibold">How bad is it?</legend>
                <div className="grid grid-cols-3 gap-2.5">
                  {Object.entries(LEVELS).map(([key, label]) => (
                    <button key={key} type="button" aria-pressed={r.level === key} onClick={() => change({ level: key })} className={cn('flex min-h-[88px] flex-col items-center justify-center gap-1.5 rounded-control px-1 text-small', PRESS, r.level === key ? 'bg-tint font-bold shadow-[inset_0_0_0_2.5px_rgb(var(--c-primary))]' : 'font-semibold shadow-[inset_0_0_0_1.5px_rgb(var(--c-line))]')}><Sign d={{ kind: r.kind, level: key }} className="h-10 w-10" />{label}</button>
                  ))}
                </div>
              </fieldset>
            </div>
            <button type="button" onClick={none} className={cn(CARD, 'flex min-h-[72px] w-full items-center gap-3 px-4 text-left', PRESS)}><MapPin className="h-6 w-6 shrink-0 text-primary" aria-hidden="true" /><span className="min-w-0 flex-1"><span className="block text-small text-muted">Where</span><span className="block truncate font-bold">{f.off ? 'Choose the place' : `Here, ${HERE}`}</span></span><span className="font-bold text-primary">{f.off ? 'Choose' : 'Change'}</span></button>
            <div className={cn(CARD, 'px-4')}>
              <button type="button" aria-expanded={r.more} onClick={() => change({ more: !r.more })} className="flex min-h-[68px] w-full cursor-pointer items-center gap-3 text-left"><span className="min-w-0 flex-1"><span className="block font-bold">Photo and more</span><span className="block text-small text-muted">Optional. Shown for 24 hours.</span></span><ChevronDown className={cn('h-5 w-5 shrink-0 text-muted transition-transform duration-move', r.more && 'rotate-180')} aria-hidden="true" /></button>
              {r.more && <div className="space-y-4 pb-4"><Button variant="secondary" className="w-full"><Camera className="h-5 w-5" aria-hidden="true" />Add a photo</Button><Input label="What should others know?" placeholder="Use the other side of the road" /><label className="block text-small font-semibold">Show it for<select defaultValue="24 hours" className={cn(fieldClass, 'mt-1.5 cursor-pointer font-normal')}>{['1 hour', '6 hours', '12 hours', '24 hours', '2 days', '3 days', '7 days'].map((t) => <option key={t}>{t}</option>)}</select></label></div>}
            </div>
          </div>
          <div className="shrink-0 px-4 pb-2 pt-1"><Button size="lg" className="w-full" disabled={!r.title.trim()} onClick={f.send}>Send report</Button></div>
        </>
      )}
    </div>
  );
};

/* A: like Home and Ride. Map card, one blue card that starts a report, then the list. */
const A = ({ f }) => (
  <div className="arrive flex flex-col gap-3 min-h-0 flex-1 overflow-y-auto px-4 pb-6 pt-1 [&>*]:shrink-0">
    <div className={cn('relative isolate overflow-hidden rounded-sheet shadow-float', f.big ? 'h-[62dvh]' : 'h-[28dvh] min-h-[168px]')}>
      <DangerMap f={f} small={!f.big} inset={[68, 26]} />
      <div className="absolute inset-x-3 top-3 z-[1001] flex items-start justify-between gap-2">
        <h1 className="glass rounded-control px-4 py-2.5 font-bold shadow-float"><span className="sr-only">Dangers. </span>{summary(f)}</h1>
        <button type="button" aria-label={f.big ? 'Make the map smaller' : 'Make the map larger'} onClick={() => f.set({ big: !f.big })} className={cn('glass grid h-12 w-12 shrink-0 place-items-center rounded-full shadow-float', PRESS)}>{f.big ? <Minimize2 className="h-5 w-5" /> : <Maximize2 className="h-5 w-5" />}</button>
      </div>
    </div>
    <Thanks f={f} />
    {/* Bad or empty news comes before the invitation to report. */}
    {!f.all.length && <Nothing f={f} />}
    <section className={cn(BLUE, 'px-3 pb-3 pt-3.5')}>
      <h2 className="px-1 text-lead font-bold">What did you see?</h2>
      <div className="mt-3 grid grid-cols-4 gap-1">
        {['Harassment', 'Flooded road', 'Dark street'].map((name) => { const { icon: Icon, level } = KINDS.find((k) => k.name === name); return <button key={name} type="button" onClick={() => f.report({ kind: name, level, title: name })} className={cn('flex min-w-0 flex-col items-center gap-1.5 rounded-control py-1 text-center text-small font-semibold leading-tight', PRESS)}><span className="grid h-14 w-14 place-items-center rounded-full bg-deep-on text-deep"><Icon className="h-6 w-6" aria-hidden="true" /></span>{name}</button>; })}
        <button type="button" aria-label="Report something else" onClick={() => f.report()} className={cn('flex min-w-0 flex-col items-center gap-1.5 rounded-control py-1 text-center text-small font-semibold leading-tight', PRESS)}><span className="grid h-14 w-14 place-items-center rounded-full bg-deep-on/15"><Ellipsis className="h-6 w-6" aria-hidden="true" /></span>Other</button>
      </div>
    </section>
    <OffNote f={f} />
    {f.all.length > 0 && <Filters f={f} />}
    {f.shown.length ? <ul className={CARD}>{f.shown.map((d) => <Row key={d.id} d={d} f={f} />)}</ul> : f.all.length > 0 && <Nothing f={f} />}
  </div>
);

/* B: a road that starts where you are. No map needed, so it opens at once on a weak connection. */
const B = ({ f }) => {
  const mark = (km) => <li key={`mark${km}`} className="relative flex h-9 items-center pl-[68px] text-small font-bold text-muted"><span className="absolute left-3 grid w-12 place-items-center rounded-full bg-primary py-0.5 tabular-nums text-primary-on">{km}</span>Further than this</li>;
  const items = [];
  let passed = 0;
  f.shown.forEach((d) => {
    if (!f.off) for (const km of [1, 5]) if (metresFromYou(d.at) > km * 1000 && passed < km) { passed = km; items.push(mark(`${km} km`)); }
    items.push(
      <li key={d.id} className="relative pl-[68px]">
        <button type="button" tabIndex={-1} aria-hidden="true" onClick={() => f.open(f.openId === d.id ? null : d.id)} className="absolute left-2 top-3 cursor-pointer"><Sign d={d} className="h-14 w-14" /></button>
        <ul className={CARD}><Row d={d} f={f} bare onMap={() => f.set({ big: true })} /></ul>
      </li>
    );
  });
  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4 pt-1">
        <section className={cn(BLUE, 'relative p-5')}>
          <h1 className="text-title"><span className="sr-only">Dangers. </span>{summary(f)}</h1>
          <p className="mt-0.5 truncate text-deep-muted">{f.off ? 'Location is off' : `You are at ${HERE}`}</p>
          <button type="button" onClick={() => f.set({ big: !f.big })} aria-expanded={f.big} className={cn('mt-4 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-control bg-deep-on/15 font-bold', PRESS)}><MapIcon className="h-5 w-5" aria-hidden="true" />{f.big ? 'Hide the map' : 'Show the map'}</button>
        </section>
        {f.big && <div className="mt-3 h-[38dvh] overflow-hidden rounded-sheet shadow-float"><DangerMap f={f} inset={[40, 40]} /></div>}
        <div className="mt-3 space-y-3"><Thanks f={f} /><OffNote f={f} />{f.all.length > 0 && <Filters f={f} />}</div>
        {f.shown.length ? (
          <div className="relative mt-2">
            {/* The road itself */}
            <span aria-hidden="true" className="absolute -top-2 bottom-0 left-[22px] w-7 rounded-b-full bg-muted/30"><span className="absolute inset-y-3 left-1/2 -translate-x-1/2 border-l-[3px] border-dashed border-surface" /></span>
            <ul className="arrive space-y-3 pt-2">{items}</ul>
          </div>
        ) : <div className="mt-3"><Nothing f={f} /></div>}
      </div>
      <div className="relative z-20 shrink-0 px-4 pb-1.5 pt-1"><Button size="lg" className="w-full !shadow-float" onClick={() => f.report()}><Plus className="h-6 w-6" aria-hidden="true" />Report a danger</Button></div>
    </>
  );
};

/* C: the map is the page. Cards to swipe at the bottom; card and sign always match. */
const C = ({ f }) => {
  const strip = useRef(null);
  const timer = useRef();
  const moving = useRef(false);
  const chosen = f.shown.find((d) => d.id === f.openId) || f.shown[0];
  useEffect(() => { if (!f.openId && f.shown.length && !f.list) f.open(f.shown[0].id); }, [f.shown.length, f.filter, f.list]);
  useEffect(() => {
    const card = strip.current?.querySelector(`[data-id="${f.openId}"]`);
    if (!card || moving.current) { moving.current = false; return; }
    strip.current.scrollTo({ left: card.offsetLeft - 16, behavior: 'auto' });
  }, [f.openId, f.list]);
  // Once a swipe has settled, the card in view becomes the chosen sign.
  const settle = () => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const box = strip.current;
      if (!box) return;
      const atEnd = box.scrollLeft + box.clientWidth >= box.scrollWidth - 4;
      const cards = [...box.children];
      const near = atEnd ? cards.at(-1) : cards.reduce((a, b) => (Math.abs(b.offsetLeft - 16 - box.scrollLeft) < Math.abs(a.offsetLeft - 16 - box.scrollLeft) ? b : a));
      if (near.dataset.id !== String(f.openId)) { moving.current = true; f.open(Number(near.dataset.id)); }
    }, 90);
  };
  return (
    <div className="relative isolate min-h-0 flex-1">
      <DangerMap f={{ ...f, openId: f.list ? null : chosen?.id }} inset={[130, 250]} />
      <div className="absolute inset-x-0 top-[60px] z-[1001] space-y-2 px-4">
        <h1 className="sr-only">Dangers. {summary(f)}</h1>
        {f.all.length > 0 && <Filters f={f} floating />}<Thanks f={f} /><OffNote f={f} />
      </div>
      {f.list ? (
        <div className="page-light animate-rise absolute inset-0 z-[1002] overflow-y-auto px-4 pb-24 pt-[60px]"><Filters f={f} /><div className="mt-2">{f.shown.length ? <ul className={CARD}>{f.shown.map((d) => <Row key={d.id} d={d} f={f} />)}</ul> : <Nothing f={f} />}</div></div>
      ) : null}
      <div className={cn('absolute inset-x-0 bottom-0 pb-2', f.list ? 'z-[1003]' : 'z-[1001]')}>
        <div className="mb-3 flex justify-between px-4">
          {f.shown.length > 0 ? <button type="button" onClick={() => f.set({ list: !f.list, openId: null })} className={cn('glass flex min-h-[52px] items-center gap-2 rounded-full px-5 font-bold shadow-float', PRESS)}>{f.list ? <MapIcon className="h-5 w-5" aria-hidden="true" /> : <List className="h-5 w-5" aria-hidden="true" />}{f.list ? 'Map' : 'List'}</button> : <span />}
          <button type="button" onClick={() => f.report()} className={cn('sheen flex min-h-[52px] items-center gap-2 rounded-full bg-primary px-5 font-bold text-primary-on shadow-float', PRESS)}><Plus className="h-5 w-5" strokeWidth={3} aria-hidden="true" />Report</button>
        </div>
        {!f.list && (f.shown.length ? (
          <ul ref={strip} onScroll={settle} className="relative flex snap-x snap-mandatory scroll-px-4 items-end gap-3 overflow-x-auto px-4 pb-3 pt-1 [scrollbar-width:none]">
            {f.shown.map((d) => (
              <li key={d.id} data-id={d.id} className={cn(CARD, 'w-[90%] shrink-0 snap-start p-4 shadow-float last:w-full')}>
                <button type="button" onClick={() => f.set({ list: true, openId: d.id })} className="flex w-full cursor-pointer items-center gap-3 text-left"><Sign d={d} /><span className="min-w-0 flex-1"><h2 className="line-clamp-2 break-words font-bold">{d.title}</h2><Meta d={d} f={f} /><span className="block truncate text-small text-muted">{d.place}</span></span><ChevronRight className="-mr-1 h-5 w-5 shrink-0 text-muted" aria-hidden="true" /></button>
                <div className="mt-3"><Votes d={d} f={f} /></div>
              </li>
            ))}
          </ul>
        ) : <div className="px-4 pb-3"><Nothing f={f} /></div>)}
      </div>
    </div>
  );
};

function Sample() {
  const first = query.get('s') || 'list';
  const [view, setView] = useState(first);
  const [mic, setMic] = useState(true);
  const [countdown, setCountdown] = useState(null);
  const [votes, setVotes] = useState({});
  const [mine, setMine] = useState(first === 'sent' ? [{ ...DANGERS[0], id: 90, title: 'Broken road', kind: 'Broken road', place: HERE, at: [23.7577, 90.3899], minutes: 0, yes: 0, left: 24, comments: 0, photo: false, checked: false, mine: true, text: '' }] : []);
  const [state, setState] = useState({ filter: first === 'filter' ? 'mine' : 'all', text: '', searching: false, openId: first === 'open' ? 1 : null, big: false, list: false, sent: first === 'sent', reporting: first === 'report' ? {} : first === 'form' ? { kind: 'Broken road', level: 'medium', title: 'Broken road' } : null });
  useEffect(() => { if (countdown === null) return undefined; const t = setTimeout(() => setCountdown(countdown > 1 ? countdown - 1 : null), 1000); return () => clearTimeout(t); }, [countdown]);
  const off = view === 'off';
  const empty = ['none', 'failed', 'loading'].includes(view);
  const all = useMemo(() => {
    const list = [...mine, ...(empty ? [] : view === 'many' ? LONG : DANGERS)].filter((d) => view !== 'filter' || !d.mine);
    return list.sort((a, b) => (off ? a.minutes - b.minutes : metresFromYou(a.at) - metresFromYou(b.at)));
  }, [view, mine]);
  const { filter, text } = state;
  const shown = all.filter((d) => (filter === 'all' || (filter === 'high' && d.level === 'high') || (filter === 'near' && metresFromYou(d.at) <= 5000) || (filter === 'checked' && d.checked) || (filter === 'mine' && d.mine)) && `${d.title} ${d.place} ${d.text}`.toLowerCase().includes(text.toLowerCase()));
  const set = (change) => setState((old) => ({ ...old, ...change }));
  const f = {
    ...state, off, all, shown, votes, set, loading: view === 'loading', failed: view === 'failed', show: setView,
    open: (openId) => set({ openId }),
    vote: (id, choice) => setVotes((old) => ({ ...old, [id]: old[id] === choice ? undefined : choice })),
    report: (reporting = {}) => set({ reporting }),
    send: () => { const { kind, level, title } = state.reporting; setMine([{ id: Date.now(), kind, level, title, place: HERE, at: [23.7577, 90.3899], minutes: 0, yes: 0, no: 0, left: 24, comments: 0, mine: true, text: '' }, ...mine]); set({ reporting: null, sent: true, filter: 'all', text: '', openId: null }); },
  };
  const View = { a: A, b: B, c: C }[version];
  const sos = { countdown, sending: false, isUnsafe: false, press: () => setCountdown(countdown === null ? 5 : null) };
  return (
    <VoiceContext.Provider value={{ isListening: mic, setHandsFreeActive: setMic, permissionDenied: false }}>
      <div className="page-light flex h-[100dvh] flex-col overflow-hidden text-ink">
        <div className="relative flex min-h-0 flex-1 flex-col">
          <Header floating={version === 'c'} />
          <main className="flex min-h-0 flex-1 flex-col"><View f={f} /></main>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-5 bg-gradient-to-t from-page to-transparent" aria-hidden="true" />
          {state.reporting && <Report f={f} />}
        </div>
        <MobileBottomNav user={{ role: 'commuter' }} unreadCount={0} sos={sos} onAskAssistant={none} onCall={none} onSignOut={none} />
      </div>
    </VoiceContext.Provider>
  );
}
createRoot(document.getElementById('root')).render(<MemoryRouter initialEntries={['/live-danger-feed']}><FeedbackProvider><Sample /></FeedbackProvider></MemoryRouter>);
