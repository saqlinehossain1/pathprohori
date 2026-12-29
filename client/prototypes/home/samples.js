// Sample data only. Every field here has a real source in the app: trips, incidents, guardians, emergencies.
export const VERSIONS = { a: 'A: Map and sheet', b: 'B: Answer first', c: 'C: Full map' };
export const STATES = {
  idle: 'No ride', new: 'New account', ride: 'On a ride', lost: 'Signal lost', unsafe: 'Unsafe',
  operator: 'Operator', loading: 'Loading', off: 'Location off',
};
export const YOU = [23.7583, 90.3893];
export const END = [23.7555, 90.3752];
export const ROUTE = [YOU, [23.7561, 90.3853], [23.7543, 90.3797], END];
export const DANGERS = [
  { title: 'Street lights out', detail: '350 m away, 20 min ago, confirmed by 4', at: [23.7611, 90.3872] },
  { title: 'Snatching', detail: '520 m away, 2 h ago, confirmed by 11', at: [23.7551, 90.3921] },
  { title: 'Road blocked', detail: '710 m away, yesterday, not confirmed yet', at: [23.7545, 90.3851] },
];
export const RECENT = [
  { title: 'ধানমন্ডি ২৭', detail: 'Took about 20 min yesterday' },
  { title: 'Motijheel', detail: 'Took about 45 min on Sunday' },
];
export const ALERTS = [
  { title: 'Nadia Islam sent an SOS', detail: 'Farmgate, 2 min ago', at: [23.7583, 90.3893] },
  { title: 'Tanvir Ahmed lost signal', detail: 'Last seen in কলাবাগান, 9 min ago', at: [23.7535, 90.3835] },
];
