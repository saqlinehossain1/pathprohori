// Preview only: made-up people and alerts, shaped like the ones the server really sends.
export const VERSIONS = { a: 'A: Now and earlier', b: 'B: By person', c: 'C: On the map' };
export const STATES = {
  list: 'Two need you', open: 'One opened', calm: 'Nothing active', forced: 'May be forced', many: 'Many, long names',
  none: 'No alerts ever', failed: 'Did not load', loading: 'Loading', operator: 'Operator',
};

const HOUR = 60;
const DAY = 24 * HOUR;
const FACE = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#ffd9c2"/><circle cx="32" cy="26" r="12" fill="#7a3b2e"/><path d="M10 64c2-16 12-22 22-22s20 6 22 22z" fill="#1d4fd8"/></svg>')}`;
const RUMANA = { id: 'u1', name: 'Rumana Akter', phone: '01700000001', photo: FACE };
const TANVIR = { id: 'u2', name: 'Tanvir Ahmed' };
const SADIA = { id: 'u3', name: 'Sadia Rahman', phone: '01700000003' };
const MAMUN = { id: 'u4', name: 'মোহাম্মদ আব্দুল্লাহ আল মামুন চৌধুরী', phone: '01700000004' };

/* level: alarm = SMS, call and email went out. warning = a message in the app only. note = for information. */
export const KINDS = {
  panic: { level: 'alarm', says: 'needs help', said: 'needed help' },
  forced: { level: 'alarm', says: 'may be in danger', said: 'may have been in danger' },
  route: { level: 'warning', says: 'left the planned route' },
  stop: { level: 'warning', says: 'has stopped for a long time', said: 'stopped for a long time' },
  unsafe: { level: 'warning', says: 'feels unsafe', said: 'felt unsafe' },
  near: { level: 'warning', says: 'is near a reported danger', said: 'was near a reported danger' },
  zoneIn: { level: 'warning', says: 'entered a danger zone' },
  zoneOut: { level: 'note', says: 'left a danger zone' },
};

const alert = (id, person, kind, minutes, place, more = {}) => ({ id, person, kind, minutes, place, isActive: false, isNew: false, ...more });
const EARLIER = [
  alert(3, SADIA, 'zoneOut', 3 * HOUR, 'Mohakhali bus stand', { isNew: true, detail: 'Mohakhali bus stand' }),
  alert(4, SADIA, 'zoneIn', 3 * HOUR + 20, 'Mohakhali bus stand', { detail: 'Mohakhali bus stand' }),
  alert(5, RUMANA, 'near', DAY + 2 * HOUR, 'Farmgate', { detail: 'Street lights out, 120 m away' }),
  alert(6, TANVIR, 'route', DAY + 5 * HOUR, 'Kuril flyover', { ride: 'CNG to Uttara' }),
  alert(7, RUMANA, 'panic', 3 * DAY, 'Karwan Bazar', { ride: 'White car to Bashundhara', plate: 'DHA-11-2345' }),
];
const ACTIVE = [
  alert(1, RUMANA, 'panic', 2, 'Farmgate, Tejgaon', { isActive: true, isNew: true, ride: 'White car to Bashundhara', plate: 'DHA-11-2345', at: [23.7583, 90.3893], hasLive: true }),
  alert(2, TANVIR, 'unsafe', 14, 'Dhanmondi 27', { isActive: true, isNew: true, at: [23.7535, 90.3735] }),
];
export const getAlerts = (state) => {
  if (['none', 'failed', 'loading'].includes(state)) return [];
  if (state === 'calm') return EARLIER;
  if (state === 'forced') return [{ ...ACTIVE[0], kind: 'forced' }, ...EARLIER];
  if (state === 'many') {
    return [
      alert(20, MAMUN, 'panic', 1, 'বীর উত্তম কাজী নজরুল ইসলাম এভিনিউ, কারওয়ান বাজার মেট্রো স্টেশন', { isActive: true, isNew: true, ride: 'Dark green minibus to Bashundhara Residential Area, Block C', plate: 'DHAKA METRO-GA 11-2345', at: [23.7508, 90.3935], hasLive: true }),
      { ...ACTIVE[0], id: 21, place: '', at: null },
      ...ACTIVE.slice(1), alert(22, SADIA, 'stop', 25, 'Mohakhali', { isActive: true, at: [23.7778, 90.4056] }), ...EARLIER,
      ...Array.from({ length: 24 }, (_, i) => alert(30 + i, [MAMUN, SADIA, TANVIR][i % 3], ['near', 'zoneIn', 'route'][i % 3], (4 + Math.floor(i / 4)) * DAY + i * 9, 'Mirpur 10')),
    ];
  }
  return [...ACTIVE, ...EARLIER];
};
