import React from 'react';
import L from 'leaflet';
import { AlertTriangle, BatteryWarning, LogOut, Route, Siren, Timer, WifiOff } from 'lucide-react';
import { cn } from '../../utils/cn';

/* level: 'alarm' sent SMS, calls and email. 'warning' is a message in the app only. 'note' asks for nothing.
   says: while it is going on. said: afterwards. */
export const KINDS = {
  panic: { level: 'alarm', icon: Siren, says: 'needs help', said: 'needed help' },
  forced: { level: 'alarm', icon: Siren, says: 'may be in danger', said: 'may have been in danger' },
  route: { level: 'alarm', icon: Route, says: 'left the planned route and did not answer', said: 'left the planned route' },
  stop: { level: 'alarm', icon: Timer, says: 'stopped for a long time and did not answer', said: 'stopped for a long time' },
  battery: { level: 'alarm', icon: BatteryWarning, says: 'has an almost empty phone', said: 'had an almost empty phone' },
  signal: { level: 'warning', icon: WifiOff, says: 'has lost signal', said: 'lost signal for a while' },
  unsafe: { level: 'warning', icon: AlertTriangle, says: 'feels unsafe', said: 'felt unsafe' },
  near: { level: 'warning', icon: AlertTriangle, says: 'is near a reported danger', said: 'was near a reported danger' },
  zoneIn: { level: 'warning', icon: AlertTriangle, says: 'entered a danger zone', said: 'entered a danger zone' },
  zoneOut: { level: 'note', icon: LogOut, says: 'left a danger zone', said: 'left a danger zone' },
  other: { level: 'warning', icon: AlertTriangle, says: 'has a safety warning', said: 'had a safety warning' },
};

// Same signs as on the Dangers page: shape, colour and word together. A finished alert has no warning colour.
const SHAPES = {
  alarm: '<path d="M14 3h16l11 11v16L30 41H14L3 30V14Z" fill="rgb(var(--c-sos))" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>',
  warning: '<rect x="7" y="7" width="30" height="30" rx="5" transform="rotate(45 22 22)" fill="rgb(var(--c-hazard))" stroke="#fff" stroke-width="3"/>',
  over: '<circle cx="22" cy="22" r="18" fill="rgb(var(--c-tint))"/>',
};
const MARK = { alarm: 'rgb(var(--c-on-sos))', warning: 'rgb(var(--c-on-hazard))', over: 'rgb(var(--c-primary))' };

/** What happened always stands beside it in words, so it is hidden from screen readers. */
export const AlertSign = ({ alert, className = 'h-12 w-12' }) => {
  const { icon: Icon, level } = KINDS[alert.kind];
  const look = alert.isActive ? level : 'over';
  return (
    <span className={cn('relative grid shrink-0 place-items-center', className)} aria-hidden="true">
      <svg viewBox="0 0 44 44" className="absolute inset-0 h-full w-full" dangerouslySetInnerHTML={{ __html: SHAPES[look] }} />
      <Icon className="relative h-[42%] w-[42%]" strokeWidth={2.5} style={{ color: MARK[look] }} />
    </span>
  );
};

/** A face on the map, larger when chosen. Built as elements, not as text, because names and photos come from people. */
export const facePin = ({ name, photo, isAlarm, isChosen }) => {
  const size = isChosen ? 60 : 46;
  const face = document.createElement('div');
  face.className = cn(
    'relative grid h-full w-full place-items-center overflow-hidden rounded-full border-4 bg-logo-wine text-lead font-bold text-logo-petal shadow-float',
    isAlarm ? 'border-sos' : 'border-hazard'
  );
  // The letter stays under the photo, so it shows while the photo loads or when it fails.
  face.textContent = [...name][0]?.toUpperCase() || '';
  if (photo) {
    const image = document.createElement('img');
    image.src = photo;
    image.alt = '';
    image.className = 'absolute inset-0 !h-full !w-full scale-110 object-cover object-[50%_25%]';
    image.onerror = () => image.remove();
    face.append(image);
  }
  return L.divIcon({ className: '', html: face, iconSize: [size, size], iconAnchor: [size / 2, size / 2] });
};
