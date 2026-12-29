// Preview only: three pages for a shared tracking link, in the blue look. Sample data, no API calls; the call buttons do nothing.
// Query: v=a|b|c, s=<state in samples.js>
import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapContainer, Marker, Polyline, TileLayer, useMap } from 'react-leaflet';
import { BatteryLow, CarFront, Check, ChevronDown, Clock, Flag, Link2Off, LocateFixed, LocateOff, Map as MapIcon, MapPin, Navigation, Phone, Share2, Siren, UserRound } from 'lucide-react';
import './preview.css';
import ErrorState from '../../src/components/common/ErrorState';
import Skeleton from '../../src/components/common/Skeleton';
import { Face } from '../../src/components/home/HomeParts';
import { FeedbackProvider, useToast } from '../../src/context/FeedbackContext';
import { ago } from '../../src/utils/ago';
import { cn } from '../../src/utils/cn';
import { formatClock } from '../../src/utils/format';
import { endPin } from '../../src/utils/mapPins';
import { getRide } from './samples';

const query = new URLSearchParams(location.search);
const version = query.get('v') || 'a';
const state = query.get('s') || 'live';
const PRESS = 'cursor-pointer transition-transform duration-quick ease-settle active:scale-[0.96]';
const CARD = 'rounded-sheet bg-surface shadow-raise';
const ACTION = cn('flex min-h-control min-w-0 items-center justify-center gap-2 rounded-control px-3 text-center font-bold', PRESS);
const stop = (event) => event.preventDefault();

/* What the page says first. Red only for an alarm, amber when someone should act or when we do not know. */
const LOOKS = {
  live: { ground: 'surface-deep', quiet: 'text-deep-muted', band: 'surface-deep' },
  over: { ground: 'surface-deep', quiet: 'text-deep-muted', band: 'surface-deep' },
  unsafe: { ground: 'bg-hazard text-hazard-on', quiet: '', band: 'bg-hazard text-hazard-on' },
  stale: { ground: 'bg-hazard text-hazard-on', quiet: '', band: 'bg-hazard text-hazard-on' },
  alarm: { ground: 'bg-sos text-sos-on', quiet: '', band: 'bg-sos text-sos-on' },
};
const seenAt = (ride) => (ride.minutes ? `Location from ${ago(Date.now() - ride.minutes * 60000)}` : 'Location from just now');
// The first line of the page already says how old the location is, except in these.
const Age = ({ ride }) => (['alarm', 'unsafe', 'over'].includes(ride.mode) ? <span className="block text-small font-normal">{seenAt(ride)}</span> : null);
const say = (ride) => {
  const { first, mode, minutes, at } = ride;
  if (mode === 'alarm') return [`${first} needs help`, 'Their alarm is on. Call 999 first.'];
  if (mode === 'unsafe') return [`${first} feels unsafe`, 'They asked people to look out for them. Call them now.'];
  if (mode === 'stale') return [`No news for ${minutes} minutes`, `${first}'s phone may be off or without signal. You see the last place we know.`];
  if (mode === 'over') return ['The alarm is over', `${first}'s ride is still on.`];
  return [`${first} is on the way`, at ? seenAt(ride) : 'The phone has not sent a location yet.'];
};

const CallPerson = ({ ride, className }) =>
  ride.phone ? (
    <a href={`tel:${ride.phone}`} onClick={stop} className={cn(ACTION, className)}><Phone className="h-5 w-5 shrink-0" aria-hidden="true" /><span className="truncate">Call {ride.first}</span></a>
  ) : null;
const Call999 = ({ className }) => <a href="tel:999" onClick={stop} className={cn(ACTION, 'bg-sos text-sos-on', className)}><Siren className="h-5 w-5 shrink-0" aria-hidden="true" />Call 999</a>;

/** Call the person first, but in an alarm the police first. The same for every alarm: a ringing phone can put someone at risk. */
const Calls = ({ ride, onDark }) => {
  const isAlarm = ride.mode === 'alarm';
  const person = <CallPerson key="p" ride={ride} className={cn('flex-1', onDark ? 'bg-white text-deep' : isAlarm ? 'bg-tint text-primary' : 'bg-primary text-primary-on')} />;
  const police = <Call999 key="9" className={cn(isAlarm || !ride.phone ? 'flex-1' : 'shrink-0 px-4', onDark && 'border-2 border-white', isAlarm && onDark && 'border-0 !bg-white !text-danger')} />;
  return (
    <div>
      <div className={cn('flex gap-3', isAlarm && 'flex-col')}>{isAlarm ? [police, onDark ? <CallPerson key="p" ride={ride} className="flex-1 border-2 border-white" /> : person] : [person, police]}</div>
      {isAlarm && ride.phone && <p className="pt-2 text-center text-small">A call may be heard by someone near them.</p>}
      {!ride.phone && <p className="pt-2 text-center text-small">There is no phone number for {ride.first} here.</p>}
    </div>
  );
};

const Low = ({ ride, className }) =>
  ride.battery <= 15 && ride.mode !== 'stale' ? (
    <p className={cn('flex items-center gap-2 text-small font-semibold', className)}><BatteryLow className="h-5 w-5 shrink-0" aria-hidden="true" />Battery {ride.battery}%. The phone may switch off soon.</p>
  ) : null;

const Header = () => {
  const toast = useToast();
  return (
    <header className="flex shrink-0 items-center justify-between px-4 py-2">
      <span className="flex items-center gap-2 text-lead font-bold"><img src="/brand/mark.webp" alt="" width="27" height="32" className="h-8 w-auto" />PathProhori</span>
      <button type="button" onClick={() => toast('Link copied')} aria-label="Copy this link" className={cn('grid h-11 w-11 place-items-center rounded-full bg-surface shadow-raise', PRESS)}><Share2 className="h-5 w-5" aria-hidden="true" /></button>
    </header>
  );
};

/* ---- Map ---- */
const faceIcon = (ride) => {
  const ring = { alarm: 'border-sos', unsafe: 'border-hazard', stale: 'border-hazard' }[ride.mode] || 'border-white';
  const mark = document.createElement('div');
  mark.className = cn('relative isolate h-14 w-14', ride.mode === 'live' && 'ring-out');
  const face = document.createElement('div');
  face.className = cn('relative grid h-14 w-14 place-items-center overflow-hidden rounded-full border-4 bg-primary text-lead font-bold text-primary-on shadow-float', ring);
  face.textContent = [...ride.first][0];
  if (ride.photo) {
    const image = document.createElement('img');
    image.src = ride.photo;
    image.alt = '';
    image.className = cn('absolute inset-0 h-full w-full object-cover', ride.mode === 'stale' && 'grayscale');
    face.append(image);
  }
  mark.append(face);
  return L.divIcon({ className: '', html: mark, iconSize: [56, 56], iconAnchor: [28, 28] });
};
const Fit = ({ ride, turn }) => {
  const map = useMap();
  useEffect(() => {
    map.fitBounds([...ride.trail, ...ride.ahead], { padding: [44, 44], animate: false });
    const watch = new ResizeObserver(() => { map.invalidateSize({ animate: false }); });
    watch.observe(map.getContainer());
    return () => watch.disconnect();
  }, [map]);
  useEffect(() => { if (turn) map.setView(ride.at, 16); }, [turn]);
  return null;
};
const RideMap = ({ ride, className, lift = false }) => {
  const [turn, setTurn] = useState(0);
  if (!ride.at) return (
    <div className={cn('grid place-content-center justify-items-center gap-2 bg-tint px-8 text-center', className)}>
      <LocateOff className="h-8 w-8 text-primary" aria-hidden="true" />
      <p className="font-bold">No location yet</p>
      <p className="text-small text-muted">The map shows up here when their phone sends one.</p>
    </div>
  );
  return (
    <div className={cn('relative isolate overflow-hidden bg-tint', className)}>
      <MapContainer center={ride.at} zoom={14} zoomControl={false} attributionControl={false} className="h-full w-full !rounded-none !bg-tint">
        <TileLayer className="map-tiles" url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <Polyline positions={ride.ahead} pathOptions={{ color: 'rgb(var(--c-primary))', weight: 5, opacity: 0.45, dashArray: '1 10' }} />
        <Polyline positions={ride.trail} pathOptions={{ color: 'rgb(var(--c-surface))', weight: 11 }} />
        <Polyline positions={ride.trail} pathOptions={{ color: 'rgb(var(--c-primary))', weight: 6 }} />
        <Marker position={ride.ahead.at(-1)} icon={endPin} title={ride.to} />
        <Marker position={ride.at} icon={faceIcon(ride)} title={ride.name} />
        <Fit ride={ride} turn={turn} />
      </MapContainer>
      <button type="button" onClick={() => setTurn(turn + 1)} aria-label={`Show ${ride.first}`} className={cn('glass absolute right-3 z-[1000] grid h-12 w-12 place-items-center rounded-full shadow-float', lift ? 'bottom-9' : 'bottom-3', PRESS)}><LocateFixed className="h-[22px] w-[22px]" aria-hidden="true" /></button>
      <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className={cn('absolute left-3 z-[1000] rounded-md bg-surface/90 px-1.5 text-[12px] leading-5 text-muted', lift ? 'bottom-8' : 'bottom-1')}>© OpenStreetMap</a>
    </div>
  );
};

/* ---- The ride ---- */
const Row = ({ icon: Icon, label, children }) => children ? (
  <div className="flex gap-3 py-3">
    <Icon className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
    <div className="min-w-0"><dt className="text-small text-muted">{label}</dt><dd className="break-words font-semibold">{children}</dd></div>
  </div>
) : null;
const Details = ({ ride, hasPlace = true }) => (
  <dl className="divide-y divide-line">
    {hasPlace && <Row icon={MapPin} label={ride.minutes ? `Last place, ${ago(Date.now() - ride.minutes * 60000)}` : 'Now near'}>{ride.place}</Row>}
    <Row icon={CarFront} label="Vehicle">{ride.vehicle}</Row>
    <Row icon={Flag} label="Number plate">{ride.plate}</Row>
    <Row icon={UserRound} label="Driver">{ride.driver}</Row>
    {hasPlace && <Row icon={Navigation} label={`From ${ride.from}, ${formatClock(ride.started)}`}>To {ride.to}</Row>}
  </dl>
);
const detailsTitle = (ride) => (ride.mode === 'alarm' ? 'Tell 999 this' : 'Their ride');
const Directions = ({ ride, className }) => ride.at ? <a href={`https://www.google.com/maps/search/?api=1&query=${ride.at}`} onClick={stop} className={cn(ACTION, 'bg-tint text-primary', className)}><Navigation className="h-5 w-5" aria-hidden="true" />Open in Maps</a> : null;
const Ends = () => <p className="px-4 pt-1 text-center text-small text-muted">This page closes when they arrive, or after 4 hours.</p>;

/* ---- A: the map, and one sheet that answers ---- */
const VersionA = ({ ride }) => {
  const [title, detail] = say(ride);
  const [isOpen, setIsOpen] = useState(ride.mode === 'alarm');
  const { band, quiet } = LOOKS[ride.mode];
  return (
    <main className="flex min-h-0 flex-1 flex-col">
      <RideMap ride={ride} lift className="min-h-[150px] flex-1" />
      <section className="relative z-10 -mt-6 flex max-h-[76%] shrink-0 flex-col overflow-hidden rounded-t-[28px] bg-surface shadow-sheet">
        <div className={cn('streets flex shrink-0 items-center gap-3 px-4 py-3.5', band)}>
          <Face name={ride.name} photo={ride.photo} className="h-14 w-14 shrink-0 border-[3px] text-lead" />
          <div className="min-w-0"><h1 className="text-title leading-snug">{title}</h1><p className={cn('text-small', quiet)}>{detail}</p></div>
        </div>
        <div className="min-h-0 overflow-y-auto overscroll-contain px-4 pb-4 pt-3">
          <Low ride={ride} className="pb-3" />
          {ride.place && <p className="line-clamp-2 break-words pb-3"><span className="text-muted">{ride.mode === 'stale' ? 'Last near ' : 'Near '}</span><b>{ride.place}</b><Age ride={ride} /></p>}
          <Calls ride={ride} />
          <button type="button" aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)} className="mt-2 flex min-h-touch w-full cursor-pointer items-center justify-between font-bold text-primary">{detailsTitle(ride)}<ChevronDown className={cn('h-5 w-5 transition-transform duration-move', isOpen && 'rotate-180')} aria-hidden="true" /></button>
          {isOpen && <div className="animate-rise"><Details ride={ride} /><Directions ride={ride} className="mb-2 mt-2" /><Ends /></div>}
        </div>
      </section>
    </main>
  );
};

/* ---- B: the answer first, large ---- */
const VersionB = ({ ride }) => {
  const [title, detail] = say(ride);
  const { ground, quiet } = LOOKS[ride.mode];
  const isAmber = ground.includes('hazard');
  return (
    <main className="min-h-0 flex-1 overflow-y-auto px-4 pb-6 pt-1">
      <div className="arrive space-y-3">
        <section className={cn('streets flex flex-col items-center overflow-hidden rounded-sheet p-5 text-center shadow-float', ground)}>
          <Face name={ride.name} photo={ride.photo} className="h-24 w-24 border-4 text-alert" />
          <h1 className="w-full break-words pt-3 text-[1.75rem] font-extrabold leading-[1.25] tracking-[-0.02em]">{title}</h1>
          <p className={cn('pt-1', quiet)}>{detail}</p>
          <Low ride={ride} className="pt-3" />
          <div className="w-full pt-5">{isAmber ? <Calls ride={ride} /> : <Calls ride={ride} onDark />}</div>
        </section>
        <section className={cn(CARD, 'overflow-hidden')}>
          {ride.place && <div className="px-5 pb-3 pt-4"><h2 className="line-clamp-2 break-words text-lead font-bold">{ride.mode === 'stale' ? 'Last near ' : 'Near '}{ride.place}</h2><p className="text-small text-muted">{['live', 'stale'].includes(ride.mode) ? `On the way to ${ride.to}` : seenAt(ride)}</p></div>}
          <RideMap ride={ride} className="h-[230px]" />
        </section>
        <section className={cn(CARD, 'px-5 pb-4 pt-4')}>
          <h2 className="text-lead font-bold">{detailsTitle(ride)}</h2>
          <Details ride={ride} hasPlace={ride.mode === 'alarm'} />
          <Directions ride={ride} />
        </section>
        <Ends />
      </div>
    </main>
  );
};

/* ---- C: their road, from start to end, with the person on it ---- */
const Stop = ({ dot, children, isLast, line }) => (
  <li className="relative flex gap-3">
    <div className="relative flex w-14 shrink-0 justify-center">
      {!isLast && <span className={cn('absolute bottom-0 top-0 w-1.5', line)} aria-hidden="true" />}
      <span className="relative">{dot}</span>
    </div>
    <div className={cn('min-w-0 flex-1', !isLast && 'pb-6')}>{children}</div>
  </li>
);
const VersionC = ({ ride }) => {
  const [title, detail] = say(ride);
  const [hasMap, setHasMap] = useState(false);
  const { ground, quiet } = LOOKS[ride.mode];
  return (
    <main className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-6 pt-2">
        <ol className="arrive">
          <Stop line="bg-primary" dot={<span className="block h-6 w-6 rounded-full border-[5px] border-primary bg-surface" />}>
            <p className="font-bold leading-6">{ride.from}</p><p className="text-small text-muted">Started {formatClock(ride.started)}</p>
          </Stop>
          <Stop line="bg-[radial-gradient(circle,rgb(var(--c-primary)/.55)_2.5px,transparent_3px)] bg-[length:6px_14px]" dot={<Face name={ride.name} photo={ride.photo} className={cn('h-14 w-14 border-4 text-lead shadow-float', ride.mode === 'alarm' && '!border-sos', ['unsafe', 'stale'].includes(ride.mode) && '!border-hazard')} />}>
            <section className={cn('streets overflow-hidden rounded-sheet p-4 shadow-float', ground)}>
              <h1 className="break-words text-title leading-snug">{title}</h1>
              <p className={cn('pt-0.5', quiet)}>{detail}</p>
              {ride.place && <p className="line-clamp-3 break-words pt-3 font-bold">{ride.mode === 'stale' ? 'Last near ' : 'Near '}{ride.place}<Age ride={ride} /></p>}
              <Low ride={ride} className="pt-3" />
              {ride.at && <button type="button" aria-expanded={hasMap} onClick={() => setHasMap(!hasMap)} className={cn('mt-4 flex min-h-touch w-full items-center justify-center gap-2 rounded-control bg-white px-3 font-bold text-deep', PRESS)}><MapIcon className="h-5 w-5" aria-hidden="true" />{hasMap ? 'Close the map' : 'See it on the map'}</button>}
            </section>
            {hasMap && <RideMap ride={ride} className="mt-3 h-[260px] animate-rise rounded-sheet shadow-raise" />}
          </Stop>
          <Stop isLast dot={<svg viewBox="0 0 36 46" className="h-10 w-8" aria-hidden="true"><path d="M18 44C15 38 3 28 3 17a15 15 0 0 1 30 0c0 11-12 21-15 27Z" fill="rgb(130 38 69)" /><circle cx="18" cy="17" r="5.5" fill="#fff" /></svg>}>
            <p className="line-clamp-2 break-words pt-1 font-bold">{ride.to}</p><p className="text-small text-muted">Where they are going</p>
          </Stop>
        </ol>
        <section className={cn(CARD, 'mb-3 mt-6 px-5 pb-3 pt-4')}><h2 className="text-lead font-bold">{detailsTitle(ride)}</h2><Details ride={ride} hasPlace={ride.mode === 'alarm'} /></section>
        <Ends />
      </div>
      <div className="shrink-0 bg-surface px-4 pb-4 pt-3 shadow-sheet"><Calls ride={ride} /></div>
    </main>
  );
};

/* ---- The link shows nothing any more. The server then sends no name and no phone number. ---- */
const ENDS = {
  arrived: (ride) => [Check, 'They arrived', `They ended their ride to ${ride.to} at ${formatClock(ride.ended)}. Their location is not shared any more.`],
  expired: () => [Clock, 'This link has ended', 'A link works for 4 hours. This does not say that they arrived. Call them to be sure.'],
  wrong: () => [Link2Off, 'This link does not work', 'Open the whole link from the message again, or ask them for a new one.'],
};
const Ended = ({ ride }) => {
  const [Icon, title, detail] = ENDS[state](ride);
  return (
    <main className="flex flex-1 flex-col px-4 pb-4 pt-1">
      <section className="surface-deep streets flex flex-1 flex-col items-center justify-center overflow-hidden rounded-sheet p-6 text-center shadow-float">
        <span className="grid h-28 w-28 place-items-center rounded-full bg-white text-deep shadow-[0_0_0_14px_rgb(255_255_255/0.14)]"><Icon className="h-12 w-12" strokeWidth={2.4} aria-hidden="true" /></span>
        <h1 className="pt-9 text-[1.75rem] font-extrabold leading-[1.25] tracking-[-0.02em]">{title}</h1>
        <p className="max-w-[32ch] pt-2 text-deep-muted">{detail}</p>
      </section>
      {state !== 'arrived' && <p className="pt-4 text-center">Worried about them? <a href="tel:999" onClick={stop} className="inline-flex min-h-touch items-center font-bold text-danger underline">Call 999</a></p>}
    </main>
  );
};

const App = () => {
  const ride = useRef(getRide(state)).current;
  const Page = { a: VersionA, b: VersionB, c: VersionC }[version];
  let page = <Page ride={ride} />;
  if (ENDS[state]) page = <Ended ride={ride} />;
  if (state === 'loading') page = <main role="status" aria-label="Loading their ride" className="flex-1 space-y-3 px-4 pt-1"><Skeleton className="h-64 !rounded-sheet" /><Skeleton className="h-40 !rounded-sheet" /></main>;
  if (state === 'failed') page = <main className="grid flex-1 place-content-center px-4 text-center"><ErrorState title="Could not load their ride" message="Check your connection and try again. This does not say that anything is wrong." onRetry={() => {}} /><a href="tel:999" onClick={stop} className="inline-flex min-h-touch items-center justify-center font-bold text-danger underline">In danger? Call 999</a></main>;
  return <div className="page-light flex h-[100dvh] flex-col text-ink"><Header />{page}</div>;
};
createRoot(document.getElementById('root')).render(<FeedbackProvider><App /></FeedbackProvider>);
