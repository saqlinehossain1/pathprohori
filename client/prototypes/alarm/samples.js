// Sample data only. Every field has a real source: the reply to trigger-panic, the alert that guardians receive, the trip.
export { END, HERE, ROUTE, YOU } from '../ride/samples';
export const VERSIONS = { a: 'A: Red screen', b: 'B: Over the map', c: 'C: Step by step' };
export const STATES = {
  count: 'Panic: 10 seconds', sending: 'Sending', sent: 'Sent', partial: 'Partly sent', none: 'Reached nobody', failed: 'Failed or offline',
  wrong: 'Wrong PIN', checking: 'Checking PIN', off: 'Alarm off', cancelled: 'Cancelled in time',
  alert: 'Guardian: alert', old: 'Guardian: old location', noloc: 'Guardian: no location', quiet: 'Guardian: may be forced', over: 'Guardian: over',
};
export const FACE = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 48 48'%3E%3Cpath fill='%23f3c9a5' d='M0 0h48v48H0z'/%3E%3Ccircle cx='24' cy='20' r='9' fill='%236b3f2a'/%3E%3Cpath d='M6 48c2-14 34-14 36 0z' fill='%23314a8c'/%3E%3C/svg%3E";
// The server counts what each provider accepted. It does not say which guardian.
const all = { sms: 2, call: 2, email: 2 };
export const DELIVERY = { sent: all, wrong: all, checking: all, partial: { sms: 2, call: 0, email: 1 }, none: { sms: 0, call: 0, email: 0 } };
export const PERSON = { name: 'Nadia Islam', first: 'Nadia', phone: '01700000000', vehicle: 'CNG', plate: 'DHAKA METRO THA 14-2736', to: 'ধানমন্ডি ২৭' };
