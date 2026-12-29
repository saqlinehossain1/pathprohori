import { ago } from '../../utils/ago';

// Their phone sends news every 30 seconds.
const QUIET_AFTER_MS = 3 * 60 * 1000;
const LOW_BATTERY = 15;
const TITLES = /^(md|mst|mr|mrs|ms|dr|মোঃ|মো|মোছাঃ|ডা)[.:]?$/i;

export const firstName = (name) => {
  const words = (name || '').trim().split(/\s+/);
  return words.find((word) => !TITLES.test(word)) || words[0] || 'They';
};

const howLong = (since, now) => {
  const minutes = Math.floor((now - since) / 60000);
  if (minutes < 60) return `${minutes} minutes`;
  const hours = Math.floor(minutes / 60);
  return hours === 1 ? '1 hour' : `${hours} hours`;
};

/** What the page says first: the look, the sentence, and the line under it. */
export const describeRide = ({ ride, wasAlarm, isCutOff, now }) => {
  const first = firstName(ride.commuter.name);
  const isQuiet = now - ride.newsAt > QUIET_AFTER_MS;
  const seen = ride.seenAt ? `Location from ${ago(ride.seenAt, now)}` : '';
  const words = (look, title, detail, showsAge = false) => ({ look, title, detail, first, isQuiet, seen: showsAge ? '' : seen });

  if (ride.mode === 'EMERGENCY' && ride.trip.isBatteryAlarm) {
    return words('warning', `${first}'s phone is almost empty`, 'It may switch off, and the location will stop. Call them now.');
  }
  if (ride.mode === 'EMERGENCY') return words('alarm', `${first} needs help`, 'Their alarm is on. Call 999 first.');
  if (ride.mode === 'UNSAFE') return words('warning', `${first} may not be safe`, 'Their ride is marked unsafe. Call them now.');
  if (isCutOff) return words('warning', 'No connection', `This page cannot get news about ${first} now. It keeps trying.`);
  if (isQuiet) {
    return words('warning', `No news for ${howLong(ride.newsAt, now)}`, `${first}'s phone may be off or without signal.${ride.seenAt ? ' You see the last place we know.' : ''}`);
  }
  if (wasAlarm) return words('calm', 'The alarm is over', `${first}'s ride is still on.`);
  return words('calm', `${first} is on the way`, seen || 'Their phone has not sent a location yet.', true);
};

export const lowBattery = (ride, isQuiet) => (ride.battery !== null && ride.battery <= LOW_BATTERY && !isQuiet && !ride.trip.isBatteryAlarm ? ride.battery : null);
