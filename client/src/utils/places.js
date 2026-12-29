const RECENT_SHOWN = 2;
const MINUTE = 60 * 1000;

/** [lat, lng] from any shape the server or the phone uses, or null. */
export const toPoint = (coords) => {
  const lat = coords?.lat ?? coords?.latitude;
  const lng = coords?.lng ?? coords?.longitude;
  return Number.isFinite(lat) && Number.isFinite(lng) ? [lat, lng] : null;
};

/** The last different places the person went. The server deletes finished rides after 48 hours. */
export const getRecentPlaces = (trips) => {
  const places = new Map();
  for (const trip of trips) {
    const minutes = Math.round((new Date(trip.completedAt) - new Date(trip.createdAt)) / MINUTE);
    if (trip.destination && minutes > 0 && !places.has(trip.destination)) places.set(trip.destination, { ...trip, minutes });
  }
  return [...places.values()].slice(0, RECENT_SHOWN);
};
