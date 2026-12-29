// When this phone last reached the server for a ride. The ride object in memory can be older than that,
// and offline it cannot be fetched again.
let last = null;

export const recordSignal = (tripId) => {
  last = { tripId: String(tripId), time: Date.now() };
};

export const getLastSignal = (trip) => {
  const known = trip.lastHeartbeatAt ? new Date(trip.lastHeartbeatAt).getTime() : 0;
  const here = last?.tripId === String(trip._id) ? last.time : 0;
  return Math.max(known, here) || null;
};
