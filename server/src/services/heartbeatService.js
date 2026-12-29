import { emitToCircle, emitToWatchers, findWatchers } from './alertAudience.js';
import { pushToPerson } from './pushService.js';
import { describeSosPosition, findSosPosition } from './sosService.js';
import Notification from '../models/Notification.js';
import { Trip } from '../models/Trip.js';

const CHECK_EVERY_MS = 15 * 1000;
export const SIGNAL_LOSS_TIMEOUT_MS = 2 * 60 * 1000;
// A weak network comes and goes. Every loss is saved, but phones ring at most this often for one ride.
const PUSH_PAUSE_MS = 15 * 60 * 1000;

/** Saves a warning for each guardian, operator and admin, shows it in an open app and pushes it to their phones. */
const warnAboutSignal = async (trip, io) => {
  const { user } = trip;
  const recent = await Notification.exists({
    tripId: trip._id,
    notificationType: 'SIGNAL_LOST',
    createdAt: { $gte: new Date(Date.now() - PUSH_PAUSE_MS) },
  });
  const [watchers, location] = await Promise.all([
    findWatchers(user._id),
    findSosPosition({ userId: user._id, trip }).then(describeSosPosition),
  ]);
  const warning = {
    type: 'WARNING',
    notificationType: 'SIGNAL_LOST',
    title: `Signal lost: ${user.name}`,
    message: `The phone of ${user.name} has sent nothing for 2 minutes. The network may be weak, or the phone may be locked or off.`,
    commuterName: user.name,
    senderName: user.name,
    senderId: user._id,
    tripId: trip._id,
    destination: trip.destination,
    location,
  };
  await Promise.allSettled(
    watchers.map(async (watcher) => {
      // A warning that could not be saved is still pushed.
      const saved = await Notification.create({ ...warning, recipientId: watcher._id }).catch((error) =>
        console.error('[Signal Loss] Not saved:', error.message)
      );
      io?.to(`user_${watcher._id}`).emit('SAFETY_WARNING', {
        ...warning,
        commuterPhone: user.phone,
        notificationId: saved?._id,
        timestamp: new Date(),
      });
      if (recent) return;
      await pushToPerson(watcher, {
        title: `${user.name}-এর সিগন্যাল নেই · Signal lost`,
        body: `২ মিনিট ধরে ফোন থেকে কিছু আসেনি। নেটওয়ার্ক দুর্বল হতে পারে, বা ফোন বন্ধ। শেষ জায়গা: ${location.address}`,
        url: '/notifications',
        tag: `signal-lost-${trip._id}`,
      });
    })
  );
};

/** Finds rides whose phone went silent, and tells the people who watch over them. */
export const checkSignals = async (io) => {
  const cutoff = new Date(Date.now() - SIGNAL_LOSS_TIMEOUT_MS);
  const silent = { status: 'ACTIVE', lastHeartbeatAt: { $lt: cutoff } };
  const trips = await Trip.find(silent).populate('user', 'name phone');

  for (const trip of trips) {
    try {
      // The phone may have come back since the search, so ask again while changing it.
      const { matchedCount } = await Trip.updateOne({ _id: trip._id, ...silent }, { $set: { status: 'SIGNAL_LOST' } });
      if (!matchedCount || !trip.user) continue;
      console.warn(`[SIGNAL LOSS ALERT] Trip ${trip._id} sent nothing for 2 minutes.`);
      emitToCircle(io, trip.user._id, 'SIGNAL_LOSS_ALERT', {
        tripId: trip._id,
        userId: trip.user._id,
        lastHeartbeatAt: trip.lastHeartbeatAt,
        alertTime: new Date(),
      });
      await warnAboutSignal(trip, io);
    } catch (error) {
      console.error(`[Signal Loss] Trip ${trip._id}:`, error.message);
    }
  }
};

/** The phone is back: the ride runs on, and the open warning about its signal ends. The caller saves the ride. */
export const signalIsBack = async (trip, io) => {
  if (trip.status !== 'SIGNAL_LOST') return;
  // Changed only if it still is a lost signal. An alarm that came in meanwhile stays.
  const { matchedCount } = await Trip.updateOne({ _id: trip._id, status: 'SIGNAL_LOST' }, { $set: { status: 'ACTIVE' } });
  const now = matchedCount ? { status: 'ACTIVE' } : await Trip.findById(trip._id).select('status duressView');
  if (!now) return;
  trip.set({ status: now.status, duressView: now.duressView });
  ['status', 'duressView'].forEach((path) => trip.unmarkModified(path));
  if (!matchedCount) return;
  try {
    const open = { tripId: trip._id, notificationType: 'SIGNAL_LOST', resolvedAt: { $exists: false } };
    const warnings = await Notification.find(open).select('_id');
    if (!warnings.length) return;
    const resolvedAt = new Date();
    await Notification.updateMany(open, { $set: { resolvedAt, isRead: true } });
    // Only these warnings by id. Another alarm of the same person stays open.
    emitToWatchers(io, trip.user, 'EMERGENCY_RESOLVED', { emergencyIds: warnings.map(({ _id }) => _id), resolvedAt });
  } catch (error) {
    console.error('[Signal Loss] The warning was not closed:', error.message);
  }
};

export const startHeartbeatMonitor = (io) =>
  setInterval(() => checkSignals(io).catch((error) => console.error('[Heartbeat Monitor Error]', error.message)), CHECK_EVERY_MS);
