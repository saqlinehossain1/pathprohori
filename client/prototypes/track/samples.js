// Preview only: one made-up ride, with only what the server really sends to a shared link.
export const VERSIONS = { a: 'A: Map and sheet', b: 'B: The answer first', c: 'C: Their road' };
export const STATES = {
  live: 'On the way', unsafe: 'Feels unsafe', alarm: 'Alarm on', stale: 'No news for a while', battery: 'Low battery', nowhere: 'No location yet', over: 'Alarm is over',
  long: 'Long names, no phone', arrived: 'Arrived', expired: 'Link has ended', wrong: 'Wrong link', failed: 'Did not load', loading: 'Loading',
};
const FACE = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#ffd9c2"/><circle cx="32" cy="26" r="12" fill="#7a3b2e"/><path d="M10 64c2-16 12-22 22-22s20 6 22 22z" fill="#1d4fd8"/></svg>')}`;
const TRAIL = [[23.7583, 90.3893], [23.7553, 90.3905], [23.7508, 90.3935], [23.7462, 90.3945], [23.7383, 90.3958]];
const AHEAD = [[23.7383, 90.3958], [23.733, 90.4005], [23.729, 90.4085], [23.733, 90.4172]];

export const getRide = (state) => {
  const isLong = state === 'long';
  const minutes = { stale: 19, alarm: 0, over: 3 }[state] ?? 1;
  return {
    name: isLong ? 'মোহাম্মদ আব্দুল্লাহ আল মামুন চৌধুরী' : 'Nadia Islam',
    first: isLong ? 'মোহাম্মদ' : 'Nadia',
    phone: isLong ? '' : '01700000000',
    photo: isLong ? '' : FACE,
    mode: { unsafe: 'unsafe', alarm: 'alarm', stale: 'stale', over: 'over' }[state] || 'live',
    minutes,
    battery: state === 'battery' ? 9 : 64,
    place: state === 'nowhere' ? '' : isLong ? 'Bangabandhu Sheikh Mujib Medical University Outpatient Building, Shahbagh' : 'Shahbagh, Dhaka',
    at: state === 'nowhere' ? null : TRAIL.at(-1),
    trail: state === 'nowhere' ? [] : TRAIL,
    ahead: AHEAD,
    from: 'Farmgate',
    to: isLong ? 'Bashundhara Residential Area, Block D, Road 11' : 'Motijheel',
    started: Date.now() - 24 * 60000,
    ended: Date.now() - 12 * 60000,
    vehicle: isLong ? 'Uber / Pathao Car, white' : 'CNG Auto, green',
    plate: isLong ? 'DHAKA METRO-GA 11-2345' : 'ঢাকা মেট্রো-থ ১৪-২৭৩৬',
    driver: isLong ? '' : 'Short beard, blue shirt',
  };
};
