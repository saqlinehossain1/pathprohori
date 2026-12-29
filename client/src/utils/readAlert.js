import { toPoint } from './places';

const KIND_OF_TYPE = {
  SILENT_DURESS: 'forced',
  ROUTE_DEVIATION: 'route',
  UNEXPECTED_STOP: 'stop',
  BATTERY_CRITICAL: 'battery',
  SIGNAL_LOST: 'signal',
  FEELING_UNSAFE: 'unsafe',
  HAZARD_PROXIMITY: 'near',
  ZONE_ENTRY: 'zoneIn',
  ZONE_EXIT: 'zoneOut',
};
// After a reload every warning has the same type, and only the server's title still says what it was about.
const KIND_OF_TITLE = [
  ['signal', /^Signal lost/i],
  ['zoneIn', /^Safety zone entered: ?(.*)$/i],
  ['zoneOut', /^Safety zone exited: ?(.*)$/i],
  ['near', /Near Hazard \((.*)\)$/i],
  ['unsafe', /unsafe/i],
];

const isForced = ({ status, severity, title, message }) =>
  status === 'DURESS' || severity === 'CRITICAL' || /silent duress/i.test(`${title} ${message}`);

const getKind = (raw) => {
  const known = KIND_OF_TYPE[raw.alertType] || KIND_OF_TYPE[raw.type];
  if (known === 'forced' || (raw.type !== 'WARNING' && isForced(raw))) return { kind: 'forced' };
  if (raw.type !== 'WARNING') return { kind: known || 'panic' };
  const title = String(raw.title || '').trim();
  for (const [kind, words] of KIND_OF_TITLE) {
    const found = title.match(words);
    if (found) return { kind, subject: found[1]?.trim() };
  }
  return { kind: known || 'other' };
};

// The ride reaches this list only inside the server's sentence: "… mode in Car (AB-1). Destination: Uttara …" when it
// arrives live, "… mode. Car (AB-1) -> Uttara." after a reload. Anything else means no ride is shown.
const LIVE_RIDE = / mode in (.*?) \(([^)]*)\)\. Destination: ([^\n]*?)\.?$/;
const SAVED_RIDE = /(?: mode| route| unexpectedly| empty| immediately| marked resolved| \(resolved\))\. (.+?)(?: \(([^)]*)\))?(?: -> (.+))?\.$/;
const NO_VALUE = /^(vehicle|undefined|null|n\/a|in transit|destination)?$/i;
const clean = (text = '') => (NO_VALUE.test(text.trim()) ? '' : text.trim());

const getRide = ({ type, message = '' }) => {
  if (type === 'WARNING') return {};
  const [, vehicle, plate, destination] = message.match(LIVE_RIDE) || message.match(SAVED_RIDE) || [];
  const to = clean(destination);
  return { ride: [clean(vehicle), to && `to ${to}`].filter(Boolean).join(' '), plate: clean(plate) };
};

/** One alert as the Alerts page shows it, from any of the shapes that NotificationContext keeps. */
export const readAlert = (raw) => {
  const { kind, subject } = getKind(raw);
  const { source, recordedAt } = raw.location || {};
  return {
    id: String(raw.id),
    raw,
    kind,
    subject,
    ...getRide(raw),
    // Without an id, two people must not become one.
    personId: String(raw.user?.id || raw.user?._id || raw.id),
    person: { name: raw.user?.name || 'Someone', phone: raw.user?.phone, photo: raw.user?.avatarUrl },
    time: new Date(raw.timestamp || 0).getTime() || 0,
    // Leaving a danger zone is good news. It needs nobody.
    isActive: raw.status !== 'RESOLVED' && kind !== 'zoneOut',
    isNew: !raw.read,
    at: toPoint(raw.location),
    // An old place without a time must not pass for a live one.
    seenAt: recordedAt ? new Date(recordedAt).getTime() : source === 'LAST_KNOWN' ? null : new Date(raw.timestamp || 0).getTime(),
    tripId: raw.tripId ? String(raw.tripId) : null,
    trackingToken: raw.trackingToken,
  };
};
