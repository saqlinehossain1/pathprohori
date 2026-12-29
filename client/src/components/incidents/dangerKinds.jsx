import React from 'react';
import L from 'leaflet';
import { CircleAlert, CloudRain, Construction, Footprints, Hand, MoonStar, TrafficCone, UserX } from 'lucide-react';
import { cn } from '../../utils/cn';

/* How bad it is: shape, colour and word all say it, like signs on the road.
   Eight sides like a stop sign, a diamond like a caution sign, a plain circle for the rest. */
export const LEVELS = { high: 'Serious', medium: 'Take care', low: 'Minor' };
// The words the server stores.
export const SEVERITY = { high: 'High Alert', medium: 'Med Severity', low: 'Low Severity' };
export const getLevel = (severity) => {
  if (/^high/i.test(severity)) return 'high';
  return /^low/i.test(severity) ? 'low' : 'medium';
};

// The server stores a title and a severity. A kind fills in both, so a report takes two taps.
// words: how older reports with a title of their own get a picture. Bangla has no word edges that \b understands.
export const KINDS = [
  { name: 'Harassment', icon: Hand, level: 'high', words: /harass|\bteas|molest|হয়রানি|হয়রানি|উত্ত্যক্ত/i },
  { name: 'Robbery', icon: UserX, level: 'high', words: /\brob|snatch|mugg|theft|thief|ছিনতাই|ডাকাতি|চুরি/i },
  { name: 'Being followed', icon: Footprints, level: 'high', words: /follow|stalk|পিছু/i },
  { name: 'Dark street', icon: MoonStar, level: 'medium', words: /\bdark|street ?light|\blights?\b|অন্ধকার/i },
  { name: 'Flooded road', icon: CloudRain, level: 'medium', words: /flood|water|জলাবদ্ধ|বন্যা/i },
  { name: 'Broken road', icon: Construction, level: 'medium', words: /broken road|pothole|manhole|গর্ত|ভাঙা/i },
  { name: 'Road blocked', icon: TrafficCone, level: 'low', words: /block|closed|বন্ধ/i },
  { name: 'Something else', icon: CircleAlert, level: 'medium' },
];
const getIcon = (title = '') => KINDS.find(({ words }) => words?.test(title))?.icon || CircleAlert;

const SHAPES = {
  high: '<path d="M14 3h16l11 11v16L30 41H14L3 30V14Z" fill="rgb(var(--c-sos))" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>',
  medium: '<rect x="7" y="7" width="30" height="30" rx="5" transform="rotate(45 22 22)" fill="rgb(var(--c-hazard))" stroke="#fff" stroke-width="3"/>',
  low: '<circle cx="22" cy="22" r="17" fill="rgb(var(--c-surface))" stroke="rgb(var(--c-ink))" stroke-width="3.5"/>',
};
const MARK = { high: 'rgb(var(--c-on-sos))', medium: 'rgb(var(--c-on-hazard))', low: 'rgb(var(--c-ink))' };

/** The word for the level always stands beside it, so it is hidden from screen readers. */
export const DangerSign = ({ level, title, className = 'h-14 w-14' }) => {
  const Icon = getIcon(title);
  return (
    <span className={cn('relative grid shrink-0 place-items-center', className)} aria-hidden="true">
      <svg viewBox="0 0 44 44" className="absolute inset-0 h-full w-full" dangerouslySetInnerHTML={{ __html: SHAPES[level] }} />
      <Icon className="relative h-[42%] w-[42%]" strokeWidth={2.5} style={{ color: MARK[level] }} />
    </span>
  );
};

const pins = {};
/** The same sign on the map, larger when chosen. Kept, so the map does not rebuild its pins on every render. */
export const dangerPin = (level, isChosen) => {
  const key = `${level}${isChosen}`;
  if (!pins[key]) {
    const box = isChosen ? 56 : 44;
    const sign = isChosen ? 52 : 32;
    pins[key] = L.divIcon({
      className: '',
      iconSize: [box, box],
      iconAnchor: [box / 2, box / 2],
      html: `<div class="grid h-full w-full place-items-center"><svg viewBox="0 0 44 44" width="${sign}" height="${sign}" aria-hidden="true" style="filter:drop-shadow(0 2px 4px rgb(20 40 110/.4))">${SHAPES[level]}<path d="M22 13v10M22 29.5v.5" stroke="${MARK[level]}" stroke-width="4.5" stroke-linecap="round"/></svg></div>`,
    });
  }
  return pins[key];
};
