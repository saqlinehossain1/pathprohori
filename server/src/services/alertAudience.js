import { User } from '../models/User.js';
import { publicTripStatus } from './duressViewService.js';
import { getPushAddresses } from './pushService.js';

// Who may hear about a commuter: the guardians that commuter chose, plus operators and
// admins. Every live event and push about a person goes through here, never to everyone.

const STAFF_ROLES = ['operator', 'admin'];
export const isStaff = ({ role }) => STAFF_ROLES.includes(role);
const LOCATION_CACHE_MS = 60 * 1000;

const exactly = (text) => new RegExp(`^${text.trim().replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&')}$`, 'i');

export const findWatchers = async (commuterId) => {
  const commuter = await User.findById(commuterId).select('guardians').lean();
  const guardians = commuter?.guardians || [];
  const ids = guardians.map((g) => g.user).filter(Boolean);
  // Some guardians were added by email before they had an account.
  const emails = guardians.map((g) => g.email).filter((email) => typeof email === 'string' && email.trim());
  return User.find({
    _id: { $ne: commuterId },
    $or: [
      { role: { $in: STAFF_ROLES } },
      ...(ids.length ? [{ _id: { $in: ids } }] : []),
      ...(emails.length ? [{ email: { $in: emails.map(exactly) } }] : []),
    ],
  }).select('name email phone role pushSubscription pushSubscriptions');
};

/** Finds the commuters who chose this person as a guardian. Choosing someone yourself gives you nothing about them. */
export const chose = (viewer) => ({ $or: [{ 'guardians.user': viewer._id }, { 'guardians.email': exactly(viewer.email) }] });

/** May this person see and close this commuter's alarms? Never the commuter, who needs the PIN for that. */
export const isWatcher = async (viewer, commuterId) => {
  if (String(viewer._id) === String(commuterId)) return false;
  if (isStaff(viewer)) return true;
  return Boolean(await User.exists({ _id: commuterId, ...chose(viewer) }));
};

/** Which emergencies this person may see, as a search filter. */
export const watchedEmergencies = async (viewer) => {
  if (isStaff(viewer)) return {};
  const commuters = await User.find(chose(viewer)).select('_id').lean();
  return { user: { $in: commuters.map(({ _id }) => _id) } };
};

/**
 * Phone numbers, by commuter id, of those whose alerts this person may hear about now.
 * Someone who is no longer a guardian keeps old warnings, but gets no number with them.
 */
export const findWatchedPhones = async (viewer, commuterIds) => {
  if (!commuterIds.length) return {};
  const commuters = await User.find({
    _id: { $in: commuterIds },
    ...(!isStaff(viewer) && chose(viewer)),
  }).select('phone').lean();
  return Object.fromEntries(commuters.map(({ _id, phone }) => [String(_id), phone]));
};

export const findPushWatchers = async (commuterId) =>
  (await findWatchers(commuterId)).filter((watcher) => getPushAddresses(watcher).length);

const roomOf = (userId) => `user_${userId}`;
const cachedRooms = new Map();

const findRooms = async (commuterId, useCache) => {
  const key = String(commuterId);
  const cached = cachedRooms.get(key);
  if (useCache && cached && Date.now() - cached.at < LOCATION_CACHE_MS) return cached.rooms;
  const rooms = (await findWatchers(commuterId)).map((watcher) => roomOf(watcher._id));
  cachedRooms.set(key, { rooms, at: Date.now() });
  return rooms;
};

/**
 * Sends a live event to the people who may hear about this commuter, never to the commuter.
 * It does not throw and need not be awaited.
 * useCache: for locations, which come every few seconds. Alarms always look the list up again.
 */
export const emitToWatchers = async (io, commuterId, event, payload, { useCache = false } = {}) => {
  try {
    const rooms = await findRooms(commuterId, useCache);
    // With no rooms, socket.io would send to every connected client.
    if (rooms.length) io.to(rooms).emit(event, payload);
  } catch (error) {
    console.error(`[Alert Audience] ${event} was not sent:`, error.message);
  }
};

/** To open live tracking pages. Anyone with the link can read this, so no names, numbers or alarm details. */
export const emitToTrackingPages = (io, tripId, event, { status, completedAt }) =>
  io.to(`track_${tripId}`).emit(event, { tripId, status: publicTripStatus({ status }), completedAt });

/** The same as emitToWatchers, and also to the commuter's own phone and to open live tracking pages of the trip. */
export const emitToCircle = (io, commuterId, event, payload) => {
  io.to(roomOf(commuterId)).emit(event, payload);
  if (payload.tripId) emitToTrackingPages(io, payload.tripId, event, payload);
  return emitToWatchers(io, commuterId, event, payload);
};
