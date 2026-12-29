const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const EARTH_RADIUS_M = 6371000;
const toRadians = (degrees) => (degrees * Math.PI) / 180;

/** Metres between two [lat, lng] points. */
export const metresBetween = ([lat1, lng1], [lat2, lng2]) => {
  const a =
    Math.sin(toRadians(lat2 - lat1) / 2) ** 2 +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(toRadians(lng2 - lng1) / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(a));
};

export const formatDistance = (metres) =>
  metres < 1000 ? `${Math.max(10, Math.round(metres / 10) * 10)} m` : `${(metres / 1000).toFixed(1)} km`;

const startOfDay = (time) => new Date(time).setHours(0, 0, 0, 0);
const daysAgo = (time, now) => Math.round((startOfDay(now) - startOfDay(time)) / (24 * HOUR));

/** "today", "yesterday", "on Sunday" or "on 3 May". */
export const formatDay = (time, now = Date.now()) => {
  const days = daysAgo(time, now);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  const options = days < 7 ? { weekday: 'long' } : { day: 'numeric', month: 'short' };
  return `on ${new Intl.DateTimeFormat('en-GB', options).format(new Date(time))}`;
};

/** "just now", "20 min ago", "2 h ago", then the day. */
export const formatAgo = (time, now = Date.now()) => {
  const passed = now - new Date(time).getTime();
  if (passed < MINUTE) return 'just now';
  if (passed < HOUR) return `${Math.floor(passed / MINUTE)} min ago`;
  if (daysAgo(time, now) === 0) return `${Math.floor(passed / HOUR)} h ago`;
  return formatDay(time, now);
};

/** "8:51 pm" */
export const formatClock = (time) =>
  new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' }).format(new Date(time)).toLowerCase();

/** "Ma", "Ma and Rafi", "Ma, Rafi and Nila" */
export const joinNames = (names) => new Intl.ListFormat('en-GB', { type: 'conjunction' }).format(names);

/** 45 → "45 min", 289 → "4 h 49 min". */
export const formatMinutes = (minutes) => {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [hours > 0 && `${hours} h`, (rest > 0 || hours === 0) && `${rest} min`].filter(Boolean).join(' ');
};
