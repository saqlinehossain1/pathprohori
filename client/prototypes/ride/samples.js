// Sample data only. Every field here has a real source in the app: the ride form, trips, guardians, safety checks.
export const VERSIONS = { a: 'A: Map and card', b: 'B: One question at a time', c: 'C: Full map' };
export const STATES = {
  empty: 'Start', ready: 'Ready to go', more: 'More details', off: 'Location off',
  ride: 'On a ride', late: 'Late', lost: 'Signal lost', battery: 'Low battery', stop: 'Safety check: stopped', route: 'Safety check: off route', done: 'Arrived',
};
export const HERE = 'Farmgate, Tejgaon';
export const YOU = [23.7583, 90.3893];
export const END = [23.7555, 90.3752];
export const ROUTE = [YOU, [23.7561, 90.3853], [23.7543, 90.3797], END];
export const RECENT = [
  { title: 'ধানমন্ডি ২৭', detail: 'About 20 min yesterday', minutes: 20 },
  { title: 'Motijheel', detail: 'About 45 min yesterday', minutes: 45 },
];
export const PLACES = ['ধানমন্ডি ২৭', 'Motijheel', 'Mirpur 10', 'Gulshan 2 Circle', 'Uttara Sector 7', 'Bashundhara City'];
// The server gives two minutes to answer a safety check.
export const CHECK_SECONDS = 120;
