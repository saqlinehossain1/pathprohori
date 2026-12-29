import { SafetyZone } from '../models/SafetyZone.js';
import { Incident } from '../models/Incident.js';
import { Trip } from '../models/Trip.js';
import { User } from '../models/User.js';
import Notification from '../models/Notification.js';

const EARTH_RADIUS_METERS = 6371000;
const toRadians = (value) => (value * Math.PI) / 180;
const distanceMeters = (first, second) => {
  const dLat = toRadians(second.lat - first.lat);
  const dLng = toRadians(second.lng - first.lng);
  const a = Math.sin(dLat / 2) ** 2
    + Math.cos(toRadians(first.lat)) * Math.cos(toRadians(second.lat)) * Math.sin(dLng / 2) ** 2;
  return EARTH_RADIUS_METERS * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const HAZARD_DISTANCE_METERS = 100;
// No zone is larger than this (SafetyZone model).
const LARGEST_ZONE_METERS = 50000;
const ZONE_PAUSE_MS = 15 * 60 * 1000;
// After someone marks themselves safe, a danger nearby does not take it back at once.
const MANUAL_SAFE_MS = 60 * 1000;

const within = (coords, meters) => ({
  $geoWithin: { $centerSphere: [[coords.lng, coords.lat], meters / EARTH_RADIUS_METERS] },
});
const isNow = (now) => ({ $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }] });
const plain = (states) => (states || []).map((state) => (typeof state.toObject === 'function' ? state.toObject() : { ...state }));

/** Guardians, operators and admins, with a way to warn them. Looked up only when there is something to say. */
const findPeople = async (trip) => {
  const [user, staff] = await Promise.all([
    User.findById(trip.user)
      .select('name phone guardians safetyStatus safetyStatusChangedAt')
      .populate('guardians.user', 'name email phone'),
    User.find({ role: { $in: ['operator', 'admin'] }, _id: { $ne: trip.user } }).select('_id'),
  ]);
  const ids = [...(user?.guardians || []).map((guardian) => guardian.user?._id), ...staff.map(({ _id }) => _id)].filter(Boolean);
  return { user, recipients: [...new Map(ids.map((id) => [String(id), id])).values()] };
};

/** Checks one new position of a ride against safety zones and confirmed dangers. */
export const evaluateTripZones = async (trip, coords, io) => {
  if (!coords || !Number.isFinite(coords.lat) || !Number.isFinite(coords.lng)) return;
  const now = new Date();
  let people;
  const getPeople = () => (people ||= findPeople(trip));
  const change = {};
  const markUnsafe = () =>
    Object.assign(change, {
      safetyStatus: 'UNSAFE',
      safetyStatusChangedAt: now,
      safetyStatusChangedBy: trip.user,
      safetyStatusLocation: coords,
    });

  // 1. Safety zones: near enough to be inside, or left just now.
  const zoneStates = plain(trip.zoneStates);
  const zones = await SafetyZone.find({
    enabled: true,
    verificationStatus: 'VERIFIED',
    activeFrom: { $lte: now },
    $and: [
      isNow(now),
      {
        $or: [
          { center: within(coords, LARGEST_ZONE_METERS) },
          { _id: { $in: zoneStates.filter(({ inside }) => inside).map(({ zone }) => zone) } },
        ],
      },
    ],
  });

  for (const zone of zones) {
    const [longitude, latitude] = zone.center.coordinates;
    const inside = distanceMeters(coords, { lat: latitude, lng: longitude }) <= zone.radiusMeters;
    const known = zoneStates.find((item) => String(item.zone) === String(zone._id));
    if (Boolean(known?.inside) === inside) continue;
    const state = known || { zone: zone._id };
    if (!known) zoneStates.push(state);
    state.inside = inside;
    change.zoneStates = zoneStates;
    if (state.lastAlertAt && now - new Date(state.lastAlertAt) <= ZONE_PAUSE_MS) continue;

    if (inside) markUnsafe();
    // The first entry starts no pause, so that people also hear when the zone was left.
    if (known) state.lastAlertAt = now;
    const { user, recipients } = await getPeople();
    const alertType = inside ? 'ZONE_ENTRY' : 'ZONE_EXIT';
    const payload = {
      type: 'WARNING',
      notificationType: alertType,
      title: inside ? `Safety zone entered: ${zone.name}` : `Safety zone exited: ${zone.name}`,
      commuterName: user?.name || 'Traveler',
      commuterPhone: user?.phone,
      senderName: user?.name || 'Traveler',
      senderId: trip.user,
      tripId: trip._id,
      destination: trip.destination,
      location: { latitude: coords.lat, longitude: coords.lng },
      zone: { id: zone._id, name: zone.name, severity: zone.severity, zoneType: zone.zoneType },
      safetyStatus: change.safetyStatus || trip.safetyStatus,
      audience: 'GUARDIANS_AND_OPERATORS',
      timestamp: now,
    };
    const saved = await Promise.all(
      recipients.map((recipientId) =>
        Notification.create({
          recipientId,
          senderId: trip.user,
          tripId: trip._id,
          type: 'WARNING',
          notificationType: alertType,
          title: payload.title,
          commuterName: payload.commuterName,
          senderName: payload.senderName,
          destination: trip.destination,
          location: payload.location,
        })
      )
    );
    saved.forEach(({ _id, recipientId }) => io?.to(`user_${recipientId}`).emit('SAFETY_WARNING', { ...payload, notificationId: _id }));
  }

  // 2. Dangers within 100 metres. Only those that 10 people confirmed: one report alone warns nobody.
  try {
    const hazards = await Incident.find({
      location: within(coords, HAZARD_DISTANCE_METERS),
      severity: { $in: ['High Alert', 'High Severity', 'Critical', 'Emergency'] },
      $and: [{ $or: [{ isVerified: true }, { 'upvotes.9': { $exists: true } }] }, isNow(now)],
    });

    const hazardStates = plain(trip.hazardStates);
    const isHere = ({ hazard }) => hazards.some(({ _id }) => String(_id) === String(hazard));
    for (const state of hazardStates) {
      if (state.inside === isHere(state)) continue;
      state.inside = isHere(state);
      change.hazardStates = hazardStates;
    }
    for (const { _id } of hazards) {
      if (hazardStates.some(({ hazard }) => String(hazard) === String(_id))) continue;
      hazardStates.push({ hazard: _id, inside: true });
      change.hazardStates = hazardStates;
    }

    const [hazard] = hazards;
    if (hazard) {
      const { user, recipients } = await getPeople();
      const saidSafe = user?.safetyStatus === 'SAFE' && now - new Date(user.safetyStatusChangedAt || 0) < MANUAL_SAFE_MS;
      const isUnsafe = (change.safetyStatus || trip.safetyStatus) === 'UNSAFE' && user?.safetyStatus === 'UNSAFE';
      if (!saidSafe && !isUnsafe) {
        const [longitude, latitude] = hazard.location.coordinates;
        const distance = Math.round(distanceMeters(coords, { lat: latitude, lng: longitude }));
        markUnsafe();
        await User.updateOne(
          { _id: trip.user },
          {
            $set: {
              safetyStatus: 'UNSAFE',
              safetyStatusChangedAt: now,
              safetyStatusLocation: {
                latitude: coords.lat,
                longitude: coords.lng,
                address: `Within ${distance}m of verified hazard: ${hazard.title}`,
              },
            },
          }
        );

        const name = user?.name || 'Commuter';
        const title = `⚠️ Proximity Warning: Near Hazard (${hazard.title})`;
        const message = `${name} is within ${distance}m of verified high alert hazard "${hazard.title}" at ${hazard.locationName}. Status automatically set to UNSAFE.`;
        const saved = await Promise.all(
          recipients.map((recipientId) =>
            Notification.create({
              recipientId,
              senderId: trip.user,
              tripId: trip._id,
              type: 'WARNING',
              notificationType: 'HAZARD_PROXIMITY',
              title,
              message,
              commuterName: name,
              senderName: name,
              destination: trip.destination,
              location: { latitude: coords.lat, longitude: coords.lng, address: hazard.locationName || 'Hazard Proximity Area' },
            })
          )
        );

        hazardStates.find(({ hazard: id }) => String(id) === String(hazard._id)).lastAlertAt = now;
        change.hazardStates = hazardStates;

        if (io) {
          const alertPayload = {
            type: 'WARNING',
            notificationType: 'HAZARD_PROXIMITY',
            title,
            message,
            commuterName: name,
            senderId: trip.user,
            userId: trip.user,
            tripId: trip._id,
            location: { latitude: coords.lat, longitude: coords.lng, address: hazard.locationName },
            hazard: { id: hazard._id, title: hazard.title, severity: hazard.severity, distance },
            safetyStatus: 'UNSAFE',
            timestamp: now,
          };
          saved.forEach(({ _id, recipientId }) =>
            io.to(`user_${recipientId}`).emit('SAFETY_WARNING', { ...alertPayload, commuterPhone: user?.phone, notificationId: _id })
          );
          io.to(`user_${trip.user}`).emit('HAZARD_PROXIMITY_DETECTED', alertPayload);
          io.to(`user_${trip.user}`).emit('USER_SAFETY_STATUS_CHANGED', {
            userId: trip.user,
            safetyStatus: 'UNSAFE',
            tripId: trip._id,
            message,
          });
        }
      }
    }
  } catch (hazardErr) {
    console.error('[geofenceService] Hazard proximity evaluation error:', hazardErr.message);
  }

  if (!Object.keys(change).length) return;
  // Only these fields, so an alarm that came in meanwhile is not touched.
  await Trip.updateOne({ _id: trip._id }, { $set: change });
  trip.set(change);
  Object.keys(change).forEach((path) => trip.unmarkModified(path));
};
