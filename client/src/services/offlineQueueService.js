import tripApi from '../api/tripApi';
import { getAllQueuedPoints, removeQueuedPoints } from '../utils/offlineLocationQueueDb';

// A long time without signal is sent in parts.
const CHUNK_SIZE = 500;
// The server does not know this ride, it belongs to another account, or the points are broken. Trying again never helps.
const NEVER = [400, 403, 404];

let isFlushing = false;
let isReady = false;

/** Sends the saved points of one ride. Returns false when there is no point in trying the next ride now. */
const sendRide = async (tripId, points) => {
  const ordered = [...points].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
  for (let start = 0; start < ordered.length; start += CHUNK_SIZE) {
    const chunk = ordered.slice(start, start + CHUNK_SIZE);
    try {
      await tripApi.sendCoordinateBatch(
        tripId,
        chunk.map(({ lat, lng, timestamp, trackingMode }) => ({ lat, lng, timestamp, trackingMode }))
      );
    } catch (error) {
      const status = error.response?.status;
      // No network, or signed out: keep everything for later.
      if (!status || status === 401) return false;
      // Another problem of this ride must not hold up the others.
      if (!NEVER.includes(status)) return true;
    }
    await removeQueuedPoints(chunk.map(({ id }) => id));
  }
  return true;
};

/** Sends the locations that were saved without signal, ride by ride. A point is deleted only after the answer. */
export const flushOfflineQueue = async () => {
  if (isFlushing) return;
  isFlushing = true;
  try {
    const rides = new Map();
    for (const point of await getAllQueuedPoints()) {
      rides.set(point.tripId, [...(rides.get(point.tripId) || []), point]);
    }
    for (const [tripId, points] of rides) if (!(await sendRide(tripId, points))) return;
  } finally {
    isFlushing = false;
  }
};

/** Sends when the network is back, and once now for an app that was closed without signal. */
export const initOfflineQueueAutoFlush = () => {
  if (isReady) return;
  isReady = true;
  window.addEventListener('online', flushOfflineQueue);
  if (navigator.onLine) flushOfflineQueue();
};
