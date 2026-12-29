import { Emergency } from '../models/Emergency.js';
import { LocationLog } from '../models/LocationLog.js';
import { getIO } from '../socket.js';
import { formatDhakaTime, getPushWords } from './alarmWords.js';
import { findWatchers, isStaff } from './alertAudience.js';
import { getReverseGeocodedAddress } from '../controllers/emergencyController.js';
import { sendEmergencyEmail } from './emailService.js';
import { getPushAddresses, pushToPerson } from './pushService.js';
import { formatPhoneNumber, makeEmergencyCall, sendEmergencySMS } from './twilioService.js';

const LIVE_MAX_AGE_MS = 2 * 60 * 1000;
const LAST_KNOWN_MAX_AGE_MS = 24 * 60 * 60 * 1000;
const RETRY_WINDOW_MS = 2 * 60 * 1000;
const GEOCODE_WAIT_MS = 3000;
// How long the commuter's phone waits to learn whether messages went out.
export const DELIVERY_WAIT_MS = 8000;

// Older app versions sent these fixed Dhaka points when GPS failed. They are never real.
const PLACEHOLDER_POINTS = [
  [23.7808875, 90.4068305],
  [23.773315, 90.424371],
  [23.7808, 90.4068],
];

export const parseCoords = (latitude, longitude) => {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return null;
  if (PLACEHOLDER_POINTS.some(([lat, lng]) => lat === latitude && lng === longitude)) return null;
  return { latitude, longitude };
};

/**
 * Picks the best real position for an SOS: the phone's current fix, then the newest one we
 * recorded. Never invents one. source is 'LIVE', 'LAST_KNOWN' or 'NONE'.
 */
export const findSosPosition = async ({ userId, trip, latitude, longitude, locationAt }) => {
  const now = Date.now();
  const sent = parseCoords(latitude, longitude);
  const sentAt = locationAt ? new Date(locationAt).getTime() : now;
  if (sent && !(now - sentAt > LIVE_MAX_AGE_MS)) {
    return { ...sent, source: 'LIVE', recordedAt: new Date(now) };
  }

  const candidates = sent ? [{ ...sent, recordedAt: new Date(sentAt) }] : [];
  try {
    const logs = await LocationLog.find({
      user: userId,
      purged: { $ne: true },
      recordedAt: { $gte: new Date(now - LAST_KNOWN_MAX_AGE_MS) },
    })
      .sort({ recordedAt: -1 })
      .limit(10);
    for (const log of logs) {
      const [lng, lat] = log.location?.coordinates || [];
      const coords = parseCoords(lat, lng);
      if (coords) {
        candidates.push({ ...coords, recordedAt: log.recordedAt || log.createdAt });
        break;
      }
    }
  } catch (error) {
    console.error('[SOS] Could not load the last known location:', error.message);
  }
  const start = parseCoords(trip?.startCoords?.lat, trip?.startCoords?.lng);
  if (start) candidates.push({ ...start, recordedAt: trip.createdAt || new Date(now) });

  candidates.sort((a, b) => new Date(b.recordedAt) - new Date(a.recordedAt));
  return candidates[0] ? { ...candidates[0], source: 'LAST_KNOWN' } : { source: 'NONE' };
};

// Adds an address. SMS, calls, email and the app all print it, so it also says when a
// position is old or missing.
export const describeSosPosition = async (position) => {
  if (position.source === 'NONE') return { ...position, address: 'Location unavailable' };

  const { latitude, longitude } = position;
  const plain = `${latitude.toFixed(4)}° N, ${longitude.toFixed(4)}° E`;
  let timer;
  const place = await Promise.race([
    getReverseGeocodedAddress(latitude, longitude).catch(() => plain),
    new Promise((resolve) => {
      timer = setTimeout(() => resolve(plain), GEOCODE_WAIT_MS);
    }),
  ]);
  clearTimeout(timer);

  return {
    ...position,
    address:
      position.source === 'LIVE'
        ? place
        : `Last known location (${formatDhakaTime(position.recordedAt)}): ${place}`,
  };
};

/**
 * Counts messages that a provider really accepted, so the phone can say what happened.
 * Each promise must resolve to true only when its message went out.
 */
export const createDeliveryTracker = (guardianCount) => {
  const sent = { sms: 0, call: 0, email: 0, push: 0 };
  const tasks = [];
  return {
    add(channel, promise) {
      tasks.push(
        Promise.resolve(promise)
          .then((ok) => {
            if (ok === true) sent[channel] += 1;
          })
          .catch((error) => console.error(`[SOS] ${channel} failed:`, error.message))
      );
    },
    async result(waitMs = DELIVERY_WAIT_MS) {
      let timer;
      const pending = await Promise.race([
        Promise.all(tasks).then(() => false),
        new Promise((resolve) => {
          timer = setTimeout(() => resolve(true), waitMs);
        }),
      ]);
      clearTimeout(timer);
      return { guardians: guardianCount, ...sent, pending };
    },
  };
};

const cleanEmail = (email) => (typeof email === 'string' ? email.trim().toLowerCase() : '');

// Phones and emails of the commuter's own guardians only. What the guardian's account says now comes before what was
// saved when they were chosen.
export const getGuardianContacts = (user) => {
  const guardians = Array.isArray(user?.guardians) ? user.guardians : [];
  const phones = guardians
    .map((g) => g.user?.phone || g.phone)
    .filter((phone) => typeof phone === 'string' && phone.replace(/\D/g, '').length >= 8);
  const emails = guardians.map((g) => cleanEmail(g.user?.email || g.email)).filter(Boolean);
  const userIds = guardians.map((g) => String(g.user?._id || g.user || '')).filter(Boolean);
  return {
    count: guardians.length,
    // The same number can be written in two ways.
    phones: [...new Map(phones.map((phone) => [formatPhoneNumber(phone), phone])).values()],
    emails: [...new Set(emails)],
    isGuardian: (account) =>
      userIds.includes(String(account._id)) || emails.includes(cleanEmail(account.email)),
  };
};

/**
 * Raises an SOS for someone who is not on a trip. In the app, the commuter's own guardians and
 * operators and admins see it. SMS and calls go only to the commuter's own guardians; email
 * and push also go to operators and admins.
 * `user` must be loaded with .populate('guardians.user').
 */
export const raiseStandaloneSos = async ({ user, position, isDuress = false }) => {
  const location = await describeSosPosition(position);

  // A phone that lost the reply sends again: update that alert instead of opening a second
  // one, which a single PIN would then leave open.
  let emergency = await Emergency.findOne({
    user: user._id,
    status: 'ACTIVE',
    trip: { $exists: false },
    triggeredAt: { $gte: new Date(Date.now() - RETRY_WINDOW_MS) },
  }).sort({ createdAt: -1 });
  if (emergency) {
    if (location.source !== 'NONE') emergency.location = location;
    await emergency.save();
  } else {
    emergency = await Emergency.create({
      user: user._id,
      location,
      status: 'ACTIVE',
      triggeredAt: new Date(),
      ...(isDuress ? { alertType: 'SILENT_DURESS', severity: 'CRITICAL' } : {}),
    });
  }

  const contacts = getGuardianContacts(user);
  const tracker = createDeliveryTracker(contacts.count);
  const alertType = isDuress ? 'SILENT_DURESS' : 'PANIC';
  const activationTime = emergency.triggeredAt;

  for (const phone of contacts.phones) {
    const message = { userName: user.name, userPhone: user.phone, alertType, activationTime, location };
    tracker.add('sms', sendEmergencySMS({ ...message, toPhoneNumber: phone }));
    tracker.add('call', makeEmergencyCall({ ...message, guardianPhone: phone }));
  }

  // From here on SMS and calls are already on their way, so a failed lookup must not turn
  // the whole SOS into an error.
  let recipients = [];
  try {
    recipients = await findWatchers(user._id);
    const io = getIO();
    recipients.forEach((recipient) => {
      io.to(`user_${recipient._id}`).emit('EMERGENCY_ALERT', {
        emergencyId: emergency._id,
        type: 'EMERGENCY',
        alertType,
        title: isDuress ? '🚨 SILENT DURESS ALERT' : '🚨 Emergency Alert',
        message: isDuress
          ? `${user.name} entered a silent duress PIN. Contact police immediately.`
          : `${user.name} has triggered an emergency.`,
        user: { id: user._id, name: user.name, email: user.email, phone: user.phone, avatarUrl: user.avatarUrl },
        location,
        timestamp: activationTime,
      });
    });
  } catch (error) {
    console.error('[SOS] In-app alert failed:', error.message);
  }

  const staff = recipients.filter(isStaff);
  const email = {
    commuter: user,
    location,
    alertType,
    activationTime,
  };
  if (contacts.emails.length) {
    tracker.add('email', sendEmergencyEmail({ ...email, toEmail: contacts.emails }));
  }
  const staffEmails = staff
    .map((s) => cleanEmail(s.email))
    .filter((address) => address && !contacts.emails.includes(address));
  if (staffEmails.length) {
    sendEmergencyEmail({ ...email, toEmail: staffEmails }).catch((error) =>
      console.error('[SOS] Staff email failed:', error.message)
    );
  }

  recipients
    .filter((r) => getPushAddresses(r).length && (contacts.isGuardian(r) || staff.includes(r)))
    .forEach((r) => {
      const push = pushToPerson(r, {
        ...getPushWords(alertType, user.name, location.address),
        icon: '/logo.png',
        url: '/notifications',
        data: { url: '/notifications' },
        tag: `emergency-alert-${emergency._id}`,
        renotify: true,
      });
      if (contacts.isGuardian(r)) tracker.add('push', push);
      else push.catch((error) => console.error('[SOS] Staff push failed:', error.message));
    });

  return { emergency, location, delivery: await tracker.result() };
};
