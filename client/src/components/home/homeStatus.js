import { AlertTriangle, BatteryLow, Clock, LocateOff, MapPin, Navigation, ShieldAlert, Siren, WifiOff } from 'lucide-react';
import { NEARBY_METRES } from '../../hooks/useNearby';
import { formatAgo } from '../../utils/format';

const MINUTE = 60 * 1000;
const count = (number, one, many) => `${number} ${number === 1 ? one : many}`;

/** Warnings cover many events: feeling unsafe, nearing a danger, entering or leaving a zone. */
export const isWarning = ({ type }) => type === 'WARNING';

const REASONS = { ROUTE_DEVIATION: 'left the planned route', UNEXPECTED_STOP: 'stopped unexpectedly' };

/** { title, detail } for a row. The server's own title says what a warning is about. */
export const describeAlert = (alert, now) => {
  const name = alert.user?.name || 'Someone';
  const time = formatAgo(alert.timestamp, now);
  if (!isWarning(alert)) return { title: `${name} ${REASONS[alert.type] || 'sent an SOS'}`, detail: time };
  const reason = (alert.title || 'Safety warning').replace(/^[^\p{L}\p{N}]+/u, '');
  return { title: name, detail: `${reason}, ${time}` };
};

export const getArrivalTime = (trip) =>
  new Date(trip.createdAt).getTime() + (Number(trip.estimatedTimeMinutes) || 30) * MINUTE;

/** The server sends every signal alert to everyone, so check that this one is about this ride. */
export const isSignalLost = (trip, isOffline, alert) =>
  Boolean(trip) && (trip.status === 'SIGNAL_LOST' || isOffline || String(alert?.tripId) === String(trip._id));

/** Which Home to show. The most urgent wins. */
export const getHomeMode = ({ user, trip, isSignalLost, isTripLoading, tripError, isResponder, isQuietAlarm }) => {
  // A voice alarm shows only its small bar.
  if (trip?.status === 'EMERGENCY' && !isQuietAlarm) return 'sos';
  if (user.safetyStatus === 'UNSAFE' && !isResponder) return 'unsafe';
  if (trip) return isSignalLost ? 'lost' : 'ride';
  if (isTripLoading) return 'loading';
  if (tripError) return 'failed';
  return isResponder ? 'responder' : 'idle';
};

/** How the ride is going by the clock. */
export const getRideTime = (trip, now) => {
  const start = new Date(trip.createdAt).getTime();
  const due = getArrivalTime(trip);
  const minutes = Math.round((due - now) / MINUTE);
  return { start, due, minutes, isLate: minutes < 1, part: Math.min(1, Math.max(0, (now - start) / (due - start))) };
};

const nearbyStatus = ({ area, locationStatus, dangers, dangerStatus }) => {
  if (locationStatus === 'off') {
    return { icon: LocateOff, title: 'Location is off', detail: 'We cannot show dangers near you' };
  }
  if (dangerStatus === 'failed') {
    return { icon: WifiOff, title: 'Could not load dangers', detail: 'Check your connection' };
  }
  if (locationStatus === 'waiting' || dangerStatus === 'loading') return { isLoading: true };
  const place = `${area ? `${area}, within` : 'Within'} ${NEARBY_METRES} m`;
  return dangers.length
    ? { icon: AlertTriangle, tone: 'hazard', title: `${count(dangers.length, 'danger', 'dangers')} near you`, detail: place }
    : { icon: MapPin, title: 'No dangers reported', detail: place };
};

const responderStatus = ({ alerts, alertStatus, now }) => {
  if (alertStatus === 'loading') return { isLoading: true };
  if (alertStatus === 'failed') return { icon: WifiOff, title: 'Could not load alerts', detail: 'Check your connection' };
  return alerts.length
    ? { icon: Siren, tone: 'sos', title: count(alerts.length, 'open alert', 'open alerts'), detail: `Newest ${formatAgo(alerts[0].timestamp, now)}` }
    : { icon: Siren, title: 'No open alerts' };
};

// The most pressing thing about a running ride. Each has a note in HomePanel.
const rideStatus = ({ trip, lastSignal, nearby, battery, now }) => {
  const detail = lastSignal ? `Last signal ${formatAgo(lastSignal, now)}` : null;
  if (nearby.locationStatus === 'off') return { icon: LocateOff, tone: 'hazard', title: 'Location is off', detail: 'Nobody can see where you are' };
  if (battery !== null) return { icon: BatteryLow, tone: 'hazard', title: `Battery at ${battery}%`, detail };
  if (getRideTime(trip, now).isLate) return { icon: Clock, tone: 'hazard', title: 'Later than planned', detail };
  return { icon: Navigation, title: 'Your ride is on', detail };
};

/** Props for StatusHead. */
export const getStatus = (mode, { user, trip, lastSignal, nearby, alerts, alertStatus, battery = null, now }) => {
  switch (mode) {
    case 'loading':
      return { isLoading: true };
    case 'failed':
      return { icon: WifiOff, title: 'Could not check your ride', detail: 'Check your connection' };
    case 'sos':
      return { icon: Siren, tone: 'sos', title: 'SOS is on', detail: trip.destination ? `Ride to ${trip.destination}` : null };
    case 'unsafe':
      return { icon: ShieldAlert, tone: 'sos', title: 'You are marked unsafe', detail: user.safetyStatusLocation?.address };
    case 'lost':
      return {
        icon: WifiOff,
        tone: 'hazard',
        title: 'Signal lost',
        detail: lastSignal ? `Last signal ${formatAgo(lastSignal, now)}` : null,
      };
    case 'ride':
      return rideStatus({ trip, lastSignal, nearby, battery, now });
    case 'responder':
      return responderStatus({ alerts, alertStatus, now });
    default:
      return nearbyStatus(nearby);
  }
};
