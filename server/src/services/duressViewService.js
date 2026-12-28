import { Trip } from '../models/Trip.js';
import { Emergency } from '../models/Emergency.js';

// After a duress PIN the server keeps the trip in DURESS, but the commuter's own phone must
// show exactly what a real PIN would show. Anything sent back to the trip's owner goes
// through here; guardians and operators still get the real status.

// Trips the owner may see as running. A trip "finished" with a duress PIN is left out.
export const visibleActiveTripFilter = (userId) => ({
  user: userId,
  $or: [
    { status: { $in: ['ACTIVE', 'SIGNAL_LOST', 'EMERGENCY'] } },
    { status: 'DURESS', duressView: { $ne: 'COMPLETED' } },
  ],
});

export const visibleHistoryFilter = (userId) => ({
  user: userId,
  $or: [{ status: 'COMPLETED' }, { status: 'DURESS', duressView: 'COMPLETED' }],
});

export const ownerTripStatus = (trip) =>
  trip?.status === 'DURESS' ? trip.duressView || 'ACTIVE' : trip?.status;

export const toOwnerTrip = (trip) => {
  if (!trip) return trip;
  const view = typeof trip.toObject === 'function' ? trip.toObject() : { ...trip };
  if (view.status === 'DURESS') {
    view.status = ownerTripStatus(view);
    delete view.emergencySource;
    if (view.status === 'COMPLETED') {
      view.completedAt = view.completedAt || view.duressTriggeredAt;
      view.trackingActive = false;
      view.safetyStatus = 'SAFE';
    }
  }
  delete view.duressView;
  delete view.duressTriggeredAt;
  delete view.duressLastLocation;
  return view;
};

// True while a recent duress alert is still open. Anything done on the commuter's phone
// without the real PIN must not close it.
export const hasOpenDuressAlert = async (userId) => {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const [trip, emergency] = await Promise.all([
    Trip.exists({ user: userId, status: 'DURESS', duressTriggeredAt: { $gte: since } }),
    Emergency.exists({
      user: userId,
      status: 'ACTIVE',
      alertType: 'SILENT_DURESS',
      triggeredAt: { $gte: since },
    }),
  ]);
  return Boolean(trip || emergency);
};

// Sends to everyone except the commuter's own devices.
export const emitToOthers = (io, userId, event, payload) => {
  io.except(`user_${userId}`).emit(event, payload);
};

// Puts a trip back once its emergency is resolved. One the commuter believes is finished
// is closed instead of reappearing on their phone as a running trip.
export const restoreTripAfterEmergency = (trip) => {
  if (trip.status === 'DURESS' && trip.duressView === 'COMPLETED') {
    trip.status = 'COMPLETED';
    trip.completedAt = trip.completedAt || new Date();
    trip.trackingActive = false;
  } else {
    trip.status = 'ACTIVE';
  }
  trip.duressView = undefined;
  trip.emergencySource = undefined;
};
