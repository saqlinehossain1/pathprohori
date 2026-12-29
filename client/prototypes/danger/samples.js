// Sample data only. Every field here has a real source in the app: the danger reports and the phone's location.
import { CircleAlert, CloudRain, Construction, Footprints, Hand, MoonStar, TrafficCone, UserX } from 'lucide-react';

export const VERSIONS = { a: 'A: Map and card', b: 'B: Road ahead', c: 'C: Full map' };
export const STATES = {
  list: 'Dangers near you', open: 'One opened', many: 'Long names', off: 'Location off', filter: 'Filter hides all', none: 'Nothing reported',
  failed: 'Could not load', loading: 'Loading', report: 'Report: what', form: 'Report: details', sent: 'Report sent',
};
export const HERE = 'Farmgate, Tejgaon';
export const YOU = [23.7583, 90.3893];

// The server stores a title and a severity. A kind fills in both, so reporting takes two taps.
export const KINDS = [
  { name: 'Harassment', icon: Hand, level: 'high' },
  { name: 'Robbery', icon: UserX, level: 'high' },
  { name: 'Being followed', icon: Footprints, level: 'high' },
  { name: 'Dark street', icon: MoonStar, level: 'medium' },
  { name: 'Flooded road', icon: CloudRain, level: 'medium' },
  { name: 'Broken road', icon: Construction, level: 'medium' },
  { name: 'Road blocked', icon: TrafficCone, level: 'low' },
  { name: 'Something else', icon: CircleAlert, level: 'medium' },
];
export const iconFor = (kind) => KINDS.find((k) => k.name === kind)?.icon || CircleAlert;

const HOUR = 60;
export const DANGERS = [
  { id: 1, title: 'Flooded road', kind: 'Flooded road', level: 'medium', place: 'Green Road', at: [23.7538, 90.3868], minutes: 12, yes: 9, no: 0, left: 6, comments: 3, photo: true, checked: true, text: 'Knee-deep water near the hospital. CNGs are turning back.' },
  { id: 2, title: 'Phone snatched from a rickshaw', kind: 'Robbery', level: 'high', place: 'পান্থপথ সিগন্যাল', at: [23.7509, 90.3893], minutes: 38, yes: 6, no: 1, left: 22, comments: 5, checked: true, text: 'Two men on a motorbike. They came from behind.' },
  { id: 3, title: 'Street lights are out', kind: 'Dark street', level: 'medium', place: 'Tejkunipara', at: [23.7638, 90.3945], minutes: 3 * HOUR, yes: 4, no: 0, left: 20, comments: 0, mine: true, text: '' },
  { id: 4, title: 'Road closed for repair', kind: 'Road blocked', level: 'low', place: 'Indira Road', at: [23.7597, 90.3836], minutes: 5 * HOUR, yes: 2, no: 2, left: 40, comments: 1, text: 'One lane is open.' },
  { id: 5, title: 'Men stopping women at the footbridge', kind: 'Harassment', level: 'high', place: 'Karwan Bazar', at: [23.7455, 90.3945], minutes: 55, yes: 11, no: 0, left: 23, comments: 8, checked: true, text: 'Use the other side of the road after dark.' },
];
export const LONG = [
  { ...DANGERS[1], id: 6, title: 'রাত দশটার পর ফুটওভার ব্রিজের নিচে কয়েকজন দাঁড়িয়ে থাকে আর মেয়েদের পিছু নেয়', place: 'বীর উত্তম কাজী নজরুল ইসলাম এভিনিউ, কারওয়ান বাজার মেট্রো স্টেশন', yes: 128, comments: 46 },
  ...DANGERS.slice(0, 1), ...DANGERS.slice(2),
  { ...DANGERS[3], id: 7, title: 'Broken manhole cover', kind: 'Broken road', place: 'Mirpur Road', at: [23.7421, 90.3821], minutes: 26 * HOUR, yes: 0, no: 0 },
];
