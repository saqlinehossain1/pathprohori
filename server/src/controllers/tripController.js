import { Trip } from '../models/Trip.js';
import { ownPicture } from '../services/pictureService.js';
import { LocationLog } from '../models/LocationLog.js';
import { User } from '../models/User.js';
import { Emergency } from '../models/Emergency.js';
import { getIO } from '../socket.js';
import { pushToPerson } from '../services/pushService.js';
import {
  sendEmergencySMS,
  makeEmergencyCall,
} from '../services/twilioService.js';
import { broadcastAlarm, showAlarm } from '../services/emergencyBroadcaster.js';
import { extendLiveLink, isLinkOpen, isLinkOver, openLivePage } from '../services/liveLinkService.js';
import { endAllAlarms, turnAlarmsSilent } from '../services/alarmEndService.js';
import { SIGNAL_LOSS_TIMEOUT_MS, signalIsBack } from '../services/heartbeatService.js';
import { getPushWords } from '../services/alarmWords.js';
import { sendEmergencyEmail } from '../services/emailService.js';
import { getReverseGeocodedAddress } from './emergencyController.js';
import Notification from '../models/Notification.js';
import { evaluateTripZones } from '../services/geofenceService.js';
import { cancelPendingSafetyCheck } from '../services/emergencyEscalationService.js';
import {
  createDeliveryTracker,
  describeSosPosition,
  findSosPosition,
  getGuardianContacts,
  raiseStandaloneSos,
} from '../services/sosService.js';
import { emitToCircle, emitToTrackingPages, emitToWatchers, findPushWatchers } from '../services/alertAudience.js';
import { fetchPlannedRoute } from '../services/routeMonitorService.js';
import { enterPin, hasOwnPin, loadUserWithPins, NO_PIN_REPLY } from '../services/alarmPinService.js';
import {
  ownerTripStatus,
  publicTrackingMode,
  publicTripStatus,
  restoreTripAfterEmergency,
  toOwnerTrip,
  visibleActiveTripFilter,
  visibleHistoryFilter,
} from '../services/duressViewService.js';

// Shared guardian-escalation pathway for anything that raises a trip to EMERGENCY
// priority - the 1-tap panic button, silent duress, and the dead-battery final blast
// all funnel through here.
const escalateToEmergency = async (trip, { source, io, batteryLevel, coords, isDuress } = {}) => {
  // A bigger emergency supersedes any pending safety check for this trip.
  cancelPendingSafetyCheck(trip, 'ESCALATED', `superseded by ${source || 'an emergency'} escalation`);

  const wasAlarm = ['EMERGENCY', 'DURESS'].includes(trip.status);
  trip.status = isDuress ? 'DURESS' : 'EMERGENCY';
  // A dying battery does not turn a person's own alarm into a battery alarm. A duress alarm is stored as a panic.
  if (source !== 'BATTERY_CRITICAL') trip.emergencySource = 'PANIC';
  else if (!wasAlarm) trip.emergencySource = source;
  if (batteryLevel !== undefined) trip.batteryLevel = batteryLevel;
  await trip.save();

  if (coords && typeof coords.lat === 'number' && typeof coords.lng === 'number') {
    await LocationLog.create({
      trip: trip._id,
      user: trip.user,
      location: {
        type: 'Point',
        coordinates: [coords.lng, coords.lat],
      },
      latitude: coords.lat,
      longitude: coords.lng,
      batteryLevel: batteryLevel ?? trip.batteryLevel,
      networkStrength: coords.networkStrength ?? trip.networkStrength ?? 100,
      trackingMode: 'EMERGENCY',
      timestamp: new Date(),
    });
  }

  if (io) {
    const update = {
      tripId: trip._id,
      status: trip.status,
      source: source || 'MANUAL_PANIC',
      isDuress: Boolean(isDuress),
      batteryLevel: trip.batteryLevel,
    };
    // The commuter's own phone must not learn about a duress escalation.
    if (isDuress) {
      emitToWatchers(io, trip.user, 'TRIP_STATUS_UPDATED', update);
      if (!wasAlarm) emitToTrackingPages(io, trip._id, 'TRIP_STATUS_UPDATED', update);
    } else emitToCircle(io, trip.user, 'TRIP_STATUS_UPDATED', update);
  }
};

const RIDE_KEPT_MS = 48 * 60 * 60 * 1000;

/** Closes rides that were never ended. One in alarm is not closed: it needs the PIN. */
const closeOldRides = async (userId) => {
  const now = new Date();
  const old = await Trip.find({ user: userId, status: { $in: ['ACTIVE', 'SIGNAL_LOST'] } }).select('_id');
  const ids = old.map(({ _id }) => _id);
  if (ids.length) {
    await Trip.updateMany(
      { _id: { $in: ids }, status: { $in: ['ACTIVE', 'SIGNAL_LOST'] } },
      {
        $set: {
          status: 'COMPLETED',
          completedAt: now,
          expiresAt: new Date(now.getTime() + RIDE_KEPT_MS),
          trackingActive: false,
          safetyCheck: { active: false },
        },
      }
    );
    await Notification.updateMany(
      { tripId: { $in: ids }, notificationType: 'SIGNAL_LOST', resolvedAt: { $exists: false } },
      { $set: { resolvedAt: now, isRead: true } }
    );
  }
  // After a duress PIN the phone shows such a ride as running, so it must close there in the same way.
  await Trip.updateMany(
    { user: userId, status: 'DURESS', duressView: { $ne: 'COMPLETED' } },
    { $set: { duressView: 'COMPLETED', completedAt: now } }
  );
};

/** Looks the road up after the ride has started. Without a road only the check for leaving it is missing. */
const addPlannedRoute = async (tripId, startCoords, destinationCoords) => {
  const plannedRoute = await fetchPlannedRoute(startCoords, destinationCoords);
  if (plannedRoute.length) await Trip.updateOne({ _id: tripId }, { $set: { plannedRoute } });
};

// @desc    Log a new journey (Commuter)
// @route   POST /api/trips
export const createTrip = async (req, res, next) => {
  try {
    const {
      vehicleType,
      numberPlate,
      vehicleColor,
      estimatedTimeMinutes,
      startingLocation,
      destination,
      driverDescription,
      journeyNotes,
      photoUrl,
      startCoords,
      destinationCoords,
    } = req.body;

    // Without a PIN nobody could end an alarm on this ride. An SOS never needs one.
    if (!hasOwnPin(await loadUserWithPins(req.user._id))) return res.status(409).json(NO_PIN_REPLY);

    if (await Trip.exists({ user: req.user._id, status: 'EMERGENCY' })) {
      return res.status(409).json({ code: 'ALARM_OPEN', message: 'Your alarm is still on. End it with your PIN, then start a ride.' });
    }
    await closeOldRides(req.user._id);

    const trip = new Trip({
      user: req.user._id,
      vehicleType,
      numberPlate,
      vehicleColor,
      estimatedTimeMinutes: estimatedTimeMinutes || 30,
      startingLocation: startingLocation || 'Current GPS Location',
      destination,
      driverDescription,
      journeyNotes,
      photoUrl: ownPicture(req.user._id, photoUrl),
      startCoords,
      destinationCoords,
      status: 'ACTIVE',
      lastHeartbeatAt: new Date(),
    });
    openLivePage(trip);
    await trip.save();

    if (startCoords?.lat && startCoords?.lng) {
      try {
        await evaluateTripZones(trip, { lat: startCoords.lat, lng: startCoords.lng }, req.app.get('io'));
      } catch (zoneErr) {
        console.warn('[createTrip] Initial zone/hazard evaluation failed:', zoneErr.message);
      }
    }

    res.status(201).json(trip);

    // After the reply: the ride never waits for the route service.
    if (startCoords?.lat && startCoords?.lng && destinationCoords?.lat && destinationCoords?.lng) {
      addPlannedRoute(trip._id, startCoords, destinationCoords).catch((error) =>
        console.warn('[createTrip] No planned route:', error.message)
      );
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Get user's current active trip
// @route   GET /api/trips/active
export const getActiveTrip = async (req, res, next) => {
  try {
    const activeTrip = await Trip.findOne(visibleActiveTripFilter(req.user._id)).sort({ createdAt: -1 });

    if (activeTrip) {
      const now = new Date();
      // Auto-complete stale trips older than 24 hours so users never get permanently stuck
      const isStale = (now.getTime() - new Date(activeTrip.createdAt).getTime()) > 24 * 60 * 60 * 1000;
      if (isStale && ownerTripStatus(activeTrip) !== 'EMERGENCY') {
        await closeOldRides(req.user._id);
        return res.json(null);
      }
    }

    res.json(toOwnerTrip(activeTrip));
  } catch (error) {
    next(error);
  }
};

// @desc    Set the traveler's manual safety status
// @route   PATCH /api/trips/:id/safety-status
export const updateSafetyStatus = async (req, res, next) => {
  try {
    const { safetyStatus, latitude, longitude } = req.body || {};
    if (!['SAFE', 'UNSAFE'].includes(safetyStatus)) {
      return res.status(400).json({ message: 'Safety status must be SAFE or UNSAFE.' });
    }

    const trip = await Trip.findOne({ _id: req.params.id, user: req.user._id });
    if (!trip) return res.status(404).json({ message: 'Active journey not found.' });
    if (trip.status === 'COMPLETED') {
      return res.status(400).json({ message: 'Completed journeys cannot change safety status.' });
    }
    if (ownerTripStatus(trip) === 'EMERGENCY') {
      return res.status(400).json({ message: 'Resolve the emergency state before changing safety status.' });
    }

    const hasCoordinates = typeof latitude === 'number' && typeof longitude === 'number';
    if (hasCoordinates && (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180)) {
      return res.status(400).json({ message: 'Invalid safety status coordinates.' });
    }

    const changed = trip.safetyStatus !== safetyStatus;
    trip.safetyStatus = safetyStatus;
    if (changed) {
      trip.safetyStatusChangedAt = new Date();
      trip.safetyStatusChangedBy = req.user._id;
    }
    if (hasCoordinates) trip.safetyStatusLocation = { lat: latitude, lng: longitude };
    await trip.save();

    if (changed && safetyStatus === 'UNSAFE') {
      const user = await User.findById(req.user._id).select('name phone guardians').populate('guardians.user', 'name email phone pushSubscription');
      const guardianRecipients = (user?.guardians || []).map((guardian) => guardian.user?._id).filter(Boolean);
      const operatorRecipients = await User.find({
        role: { $in: ['operator', 'admin'] },
        _id: { $ne: req.user._id },
      }).select('_id');
      const recipients = [...new Map(
        [...guardianRecipients, ...operatorRecipients.map((operator) => operator._id)]
          .map((recipientId) => [String(recipientId), recipientId])
      ).values()];
      const notificationPayload = {
        type: 'WARNING',
        title: 'Traveler marked journey unsafe',
        commuterName: user?.name || 'Traveler',
        senderName: user?.name || 'Traveler',
        tripId: trip._id,
        startingLocation: trip.startingLocation,
        destination: trip.destination,
        location: hasCoordinates ? { latitude, longitude } : undefined,
      };
      const saved = await Promise.all(recipients.map((recipientId) => Notification.create({
        ...notificationPayload,
        recipientId,
        senderId: req.user._id,
      })));

      const io = req.app.get('io');
      if (io) {
        const alert = {
          ...notificationPayload,
          notificationType: 'MANUAL_UNSAFE',
          senderId: req.user._id,
          commuterPhone: user?.phone,
          audience: 'GUARDIANS_AND_OPERATORS',
          safetyStatus,
          timestamp: new Date(),
        };
        saved.forEach(({ _id, recipientId }) =>
          io.to(`user_${recipientId}`).emit('SAFETY_WARNING', { ...alert, notificationId: _id })
        );
      }
    }

    res.json({ success: true, safetyStatus: trip.safetyStatus, changed, trip: toOwnerTrip(trip) });
  } catch (error) {
    next(error);
  }
};

// @desc    Receive telemetry heartbeat from commuter device
// @route   POST /api/trips/:id/heartbeat
export const sendHeartbeat = async (req, res, next) => {
  try {
    const { latitude, longitude, batteryLevel, networkStrength, isBackground } = req.body;

    const trip = await Trip.findById(req.params.id);
    if (!trip) {
      return res.status(404).json({ message: 'Trip not found' });
    }

    if (String(trip.user) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Not authorized to modify this journey' });
    }

    if (trip.status === 'COMPLETED') {
      return res.status(400).json({ message: 'Cannot update a completed trip' });
    }

    trip.lastHeartbeatAt = new Date();
    extendLiveLink(trip);
    await signalIsBack(trip, req.app.get('io'));

    if (batteryLevel !== undefined) trip.batteryLevel = batteryLevel;
    if (networkStrength !== undefined) trip.networkStrength = networkStrength;
    await trip.save();

    // Log location if passed
    const hasCoordinates = typeof latitude === 'number' && typeof longitude === 'number';
    if (hasCoordinates && latitude >= -90 && latitude <= 90 && longitude >= -180 && longitude <= 180) {
      await LocationLog.create({
        trip: trip._id,
        user: trip.user,
        location: {
          type: 'Point',
          coordinates: [longitude, latitude],
        },
        latitude,
        longitude,
        batteryLevel: batteryLevel ?? trip.batteryLevel,
        networkStrength: networkStrength ?? trip.networkStrength ?? 100,
        isBackground: Boolean(isBackground),
        trackingMode: req.body.trackingMode || (trip.safetyStatus === 'UNSAFE' ? 'UNSAFE' : 'NORMAL'),
        timestamp: new Date(),
      });

      await evaluateTripZones(trip, { lat: latitude, lng: longitude }, req.app.get('io'));

      // Real-time update to the public tracking room
      const io = req.app.get('io');
      if (io) {
        if (isLinkOpen(trip)) {
          io.to(`track_${trip._id}`).emit('TRACKING_LOCATION_UPDATE', {
            coords: { lat: latitude, lng: longitude },
            batteryLevel: batteryLevel ?? trip.batteryLevel,
            status: publicTripStatus(trip),
            safetyStatus: trip.safetyStatus,
            trackingMode: publicTrackingMode(trip),
            updatedAt: new Date(),
          });
        }

        // For guardians and operators watching an alert.
        emitToWatchers(io, trip.user, 'LOCATION_UPDATED', {
          tripId: trip._id,
          trackingToken: trip.trackingToken,
          latitude,
          longitude,
          batteryLevel: batteryLevel ?? trip.batteryLevel,
          networkStrength: networkStrength ?? trip.networkStrength,
          timestamp: new Date(),
        }, { useCache: true });
      }
    }

    res.json({
      success: true,
      message: 'Heartbeat acknowledged',
      lastHeartbeatAt: trip.lastHeartbeatAt,
      status: ownerTripStatus(trip),
      safetyStatus: trip.safetyStatus,
      trackingMode: trip.safetyStatus === 'UNSAFE' ? 'UNSAFE' : 'NORMAL',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Complete a trip safely (Commuter arrived)
// @route   PUT /api/trips/:id/complete
export const completeTrip = async (req, res, next) => {
  try {
    const trip = await Trip.findById(req.params.id);
    if (!trip) {
      return res.status(404).json({ message: 'Trip not found' });
    }

    if (String(trip.user) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Not authorized for this trip.' });
    }

    const sendCompletedReply = () => res.json({ message: 'Trip completed safely', trip: toOwnerTrip(trip) });
    if (ownerTripStatus(trip) === 'COMPLETED') return sendCompletedReply();

    // An open alarm needs the PIN. After a duress PIN the phone shows a calm trip, so asking for one would give it away.
    const hasOpenAlarm =
      trip.status === 'EMERGENCY' ||
      (trip.status !== 'DURESS' && (await Emergency.exists({ trip: trip._id, status: 'ACTIVE' })));
    if (hasOpenAlarm) {
      req.body = { ...req.body, finishJourney: true };
      return deactivateAlarm(req, res, next);
    }

    const now = new Date();
    const expiresAt = new Date(now.getTime() + RIDE_KEPT_MS);

    // Don't let a pending Route Deviation / Unexpected Stop safety check outlive the trip.
    cancelPendingSafetyCheck(trip, 'TRIP_COMPLETED', 'trip completed');

    // No PIN is asked for here, so after a duress PIN this only closes the trip on the
    // commuter's screen. Guardians keep the alert until a real PIN or a guardian ends it.
    if (trip.status === 'DURESS') {
      trip.duressView = 'COMPLETED';
      trip.completedAt = now;
      await trip.save();
      return sendCompletedReply();
    }

    // An alarm that came in this very moment wins: look again, and it asks for the PIN.
    const { matchedCount } = await Trip.updateOne(
      { _id: trip._id, status: { $in: ['ACTIVE', 'SIGNAL_LOST'] } },
      { $set: { status: 'COMPLETED' } }
    );
    if (!matchedCount) return completeTrip(req, res, next);

    trip.status = 'COMPLETED';
    trip.safetyStatus = 'SAFE';
    trip.safetyStatusChangedAt = now;
    trip.safetyStatusChangedBy = req.user?._id;
    trip.completedAt = now;
    trip.expiresAt = expiresAt;
    trip.trackingActive = false;
    await trip.save();

    await LocationLog.updateMany(
      { trip: trip._id },
      { isSafeTripCompleted: true }
    );

    // Only this trip's warnings. An SOS sent without a trip stays open.
    await Notification.updateMany(
      { tripId: trip._id, resolvedAt: { $exists: false } },
      { $set: { resolvedAt: now, isRead: true } }
    );

    const io = req.app.get('io');
    if (io) {
      emitToCircle(io, trip.user, 'TRIP_STATUS_UPDATED', {
        tripId: trip._id,
        status: 'COMPLETED',
        completedAt: trip.completedAt,
      });
    }

    return sendCompletedReply();
  } catch (error) {
    next(error);
  }
};

// @desc    One-Tap Instant Panic Button & Multi-Channel Emergency Dispatch
// @route   POST /api/trips/:id/trigger-panic
export const triggerPanic = async (req, res, next) => {
  try {
    const isDuress = req.body && req.body.isDuress;
    const trip = await Trip.findById(req.params.id);
    if (!trip) {
      return res.status(404).json({ message: 'Trip not found' });
    }

    if (String(trip.user) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Not authorized for this trip.' });
    }

    const position = await findSosPosition({
      userId: trip.user,
      trip,
      latitude: req.body?.latitude ?? req.body?.lat,
      longitude: req.body?.longitude ?? req.body?.lng,
      locationAt: req.body?.locationAt,
    });

    // A finished ride is not opened again. The alarm goes out as an SOS without a ride.
    if (ownerTripStatus(trip) === 'COMPLETED') {
      const sender = await User.findById(req.user._id).populate('guardians.user', 'name email phone pushSubscription');
      const { emergency, location, delivery } = await raiseStandaloneSos({ user: sender, position, isDuress: Boolean(isDuress) });
      return res.json({
        message: 'CRITICAL EMERGENCY ALARM TRIGGERED',
        trip: null,
        withoutRide: true,
        locationSource: location.source,
        delivery,
        emergencyId: emergency._id,
      });
    }

    await escalateToEmergency(trip, {
      source: 'PANIC',
      io: req.app.get('io'),
      isDuress,
      coords:
        position.source === 'LIVE' ? { lat: position.latitude, lng: position.longitude } : undefined,
    });

    openLivePage(trip);
    await trip.save();

    // Fetch user and linked guardians
    const user = trip.user ? await User.findById(trip.user).populate('guardians.user') : null;
    const commuterName = user?.name || 'Commuter';
    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    const trackingUrl = `${clientUrl}/track/${trip.trackingToken}`;

    const location = await describeSosPosition(position);
    const contacts = getGuardianContacts(user);
    const tracker = createDeliveryTracker(contacts.count);

    const emergencyTitle = isDuress
      ? `🚨 SILENT DURESS ALARM: ${commuterName}`
      : `🚨 CRITICAL EMERGENCY ALARM: ${commuterName}`;

    // 1. Create and confirm Emergency Record in Database
    const emergencyRecord = await Emergency.create({
      user: user?._id || trip.user,
      trip: trip._id,
      trackingToken: trip.trackingToken,
      location,
      status: 'ACTIVE',
      alertType: isDuress ? 'SILENT_DURESS' : 'PANIC',
      severity: isDuress ? 'CRITICAL' : 'HIGH',
      triggeredAt: new Date(),
    });

    // 2. Multi-Channel Channel A & B: Twilio SMS & Automated Voice Call (IVR)
    const alarm = { alertType: isDuress ? 'SILENT_DURESS' : 'PANIC', activationTime: emergencyRecord.triggeredAt, location, trip, trackingUrl };
    for (const phone of contacts.phones) {
      const message = { ...alarm, userName: user.name, userPhone: user.phone };
      tracker.add('sms', sendEmergencySMS({ ...message, toPhoneNumber: phone }));
      tracker.add('call', makeEmergencyCall({ ...message, guardianPhone: phone }));
    }

    // 3. Channel C: Automated Emergency Email to Linked Guardians, Operators & Admins
    const operatorAndAdminUsers = await User.find({
      role: { $in: ['operator', 'admin'] },
      _id: { $ne: user?._id },
    }).select('email name role');

    const staffEmails = operatorAndAdminUsers
      .map((u) => u.email)
      .filter((e) => typeof e === 'string' && e.trim().length > 3);

    // Guardians and staff get separate emails, so the count only covers guardians.
    const sendPanicEmail = (toEmail) => sendEmergencyEmail({ ...alarm, toEmail, commuter: user });

    if (contacts.emails.length > 0) tracker.add('email', sendPanicEmail(contacts.emails));
    const otherStaffEmails = staffEmails.filter(
      (email) => !contacts.emails.includes(email.trim().toLowerCase())
    );
    if (otherStaffEmails.length > 0) {
      sendPanicEmail(otherStaffEmails).catch((e) => console.error('Emergency Email error:', e));
    }

    // 4. Channel D: Web Push Notifications to Active Subscribers
    const targetPushUsers = await findPushWatchers(trip.user);

    for (const pushUser of targetPushUsers) {
      const push = pushToPerson(pushUser, {
        ...getPushWords(alarm.alertType, commuterName, location.address),
        icon: '/logo.png',
        url: `/track/${trip.trackingToken}`,
        data: { url: `/track/${trip.trackingToken}` },
        tag: `emergency-alert-${Date.now()}`,
        renotify: true,
      });
      if (contacts.isGuardian(pushUser)) tracker.add('push', push);
      else push.catch((e) => console.error('Push notification error:', e));
    }

    // 5. Channel E: Real-Time Socket.io Emergency Broadcast
    const io = req.app.get('io');
    if (io) {
      emitToWatchers(io, trip.user, 'EMERGENCY_ALERT_BROADCAST', {
        emergencyId: emergencyRecord._id,
        tripId: trip._id,
        trackingToken: trip.trackingToken,
        trackingUrl,
        commuterId: user?._id || trip.user,
        commuterName,
        commuterPhone: user?.phone,
        avatarUrl: user?.avatarUrl,
        vehicleType: trip.vehicleType,
        numberPlate: trip.numberPlate,
        vehicleColor: trip.vehicleColor,
        destination: trip.destination,
        startCoords: trip.startCoords,
        destinationCoords: trip.destinationCoords,
        location,
        status: trip.status,
        timestamp: new Date(),
      });

      emitToWatchers(io, trip.user, 'EMERGENCY_ALERT', {
        emergencyId: emergencyRecord._id,
        type: 'EMERGENCY',
        title: emergencyTitle,
        message: `${commuterName} activated ${isDuress ? 'SILENT DURESS' : 'CRITICAL PANIC'} mode in ${trip.vehicleType} (${trip.numberPlate || ''}). Destination: ${trip.destination}`,
        user: {
          id: user?._id || trip.user,
          name: commuterName,
          email: user?.email,
          phone: user?.phone,
          avatarUrl: user?.avatarUrl,
        },
        location,
        timestamp: new Date().toISOString(),
        status: 'ACTIVE',
        severity: isDuress ? 'CRITICAL' : 'HIGH',
        alertType: isDuress ? 'SILENT_DURESS' : 'PANIC',
      });
    }

    res.json({
      message: 'CRITICAL EMERGENCY ALARM TRIGGERED',
      trip: toOwnerTrip(trip),
      status: ownerTripStatus(trip),
      locationSource: location.source,
      delivery: await tracker.result(),
      emergencyId: emergencyRecord._id,
      trackingToken: trip.trackingToken,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Deactivate alarm (Dual-PIN safety check)
// @route   POST /api/trips/:id/deactivate-alarm
export const deactivateAlarm = async (req, res, next) => {
  try {
    const { enteredPin, pin, pinCode, finishJourney, latitude, longitude } = req.body;
    const pinToVerify = String(enteredPin || pin || pinCode || '').trim();

    const trip = await Trip.findById(req.params.id);
    if (!trip) {
      return res.status(404).json({ message: 'Trip not found' });
    }

    if (String(trip.user) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Not authorized for this trip.' });
    }

    const { refusal, result: pinResult, user, settle } = await enterPin(req.user._id, pinToVerify);
    if (refusal) return res.status(refusal.status).json(refusal.body);

    // Both PINs send this same reply after the same time, so the screen cannot tell them apart.
    const sendDisarmedReply = async () => {
      await settle();
      res.json({
        success: true,
        message: finishJourney ? 'Journey completed safely.' : 'Alarm deactivated and safe journey resumed.',
        status: ownerTripStatus(trip),
        trip: toOwnerTrip(trip),
      });
    };

    const io = req.app.get('io');

    if (pinResult === 'DURESS') {
      // A ride that was finished before stays finished on this phone.
      const isOver = finishJourney || ownerTripStatus(trip) === 'COMPLETED';
      trip.duressView = isOver ? 'COMPLETED' : 'ACTIVE';
      if (isOver) trip.completedAt = trip.completedAt || new Date();
      // Or the database would delete it with the alarm still open.
      trip.expiresAt = undefined;
      trip.duressTriggeredAt = new Date();
      if (typeof latitude === 'number' && typeof longitude === 'number') {
        trip.duressLastLocation = { lat: latitude, lng: longitude };
      }
      await escalateToEmergency(trip, {
        source: 'SILENT_DURESS_PIN',
        io,
        isDuress: true,
        coords: latitude && longitude ? { lat: latitude, lng: longitude } : undefined,
      });

      const { alarms: duressAlerts } = await turnAlarmsSilent(req.user._id);

      if (io) {
        emitToWatchers(io, user._id, 'EMERGENCY_DURESS_ESCALATED', {
          tripId: trip._id,
          emergencyIds: duressAlerts.map((e) => e._id),
          userId: user._id,
          message: 'Silent duress PIN entered. Contact police immediately.',
          location:
            typeof latitude === 'number' && typeof longitude === 'number'
              ? { latitude, longitude }
              : undefined,
        });
      }

      // Dispatch Silent Duress push notification with direct live tracking link
      try {
        const trackUrl = trip.trackingToken ? `/track/${trip.trackingToken}` : '/notifications';
        const targetPushUsers = await findPushWatchers(req.user._id);
        for (const pushUser of targetPushUsers) {
          pushToPerson(pushUser, {
            title: '🚨 SILENT DURESS ALERT',
            body: `${user.name} entered a silent duress PIN! Tap to open live tracking stream.`,
            icon: '/logo.png',
            url: trackUrl,
            data: { url: trackUrl },
            tag: `silent-duress-${trip._id}-${Date.now()}`,
            renotify: true,
          }).catch((e) => console.error('Push notification duress error:', e));
        }
      } catch (_) {}

      return sendDisarmedReply();
    }

    const wasInAlarm = trip.status === 'EMERGENCY' || trip.status === 'DURESS';
    const wasFinished = ownerTripStatus(trip) === 'COMPLETED';
    if (finishJourney && !wasFinished) {
      cancelPendingSafetyCheck(trip, 'TRIP_COMPLETED', 'journey finished via PIN');
      trip.status = 'COMPLETED';
      trip.completedAt = new Date();
      trip.expiresAt = new Date(trip.completedAt.getTime() + RIDE_KEPT_MS);
      trip.trackingActive = false;
      trip.safetyStatus = 'SAFE';
      trip.emergencySource = undefined;
      trip.duressView = undefined;
    } else if (wasInAlarm) restoreTripAfterEmergency(trip);
    await trip.save();

    const { alarms: activeEmergencies, rides: otherRides } = await endAllAlarms(req.user._id);
    const hadActiveAlarm = wasInAlarm || activeEmergencies.length > 0;

    if (hadActiveAlarm) {
      if (io) {
        emitToCircle(io, trip.user, 'EMERGENCY_RESOLVED', {
          tripId: trip._id,
          emergencyIds: activeEmergencies.map((e) => e._id),
          userId: req.user._id,
          resolvedAt: new Date().toISOString(),
          message: finishJourney
            ? `${user?.name || 'Commuter'} confirmed safe, false alarm resolved, and journey finished.`
            : `${user?.name || 'Commuter'} confirmed safe and disarmed alarm.`,
        });
      }

      // Dispatch resolution push notification to guardians ONLY when an alarm was active
      try {
        const targetPushUsers = await findPushWatchers(req.user._id);
        for (const pushUser of targetPushUsers) {
          pushToPerson(pushUser, {
            title: `${user.name} এখন নিরাপদ · ${user.name} is safe now`,
            body: finishJourney ? 'অ্যালার্ম বন্ধ করেছেন, আর পৌঁছে গেছেন।' : 'নিজেই অ্যালার্ম বন্ধ করেছেন।',
            icon: '/logo.png',
            url: `/notifications`,
            data: { url: `/notifications` },
            tag: `emergency-resolved-${Date.now()}`,
            renotify: true,
          }).catch((e) => console.error('Push notification resolve error:', e));
        }
      } catch (_) {}
    } else {
      // Normal journey finish (no panic mode was active)
      // Do NOT send any "FALSE ALARM RESOLVED" notification!
      if (finishJourney) {
        try {
          const targetPushUsers = await findPushWatchers(req.user._id);
          for (const pushUser of targetPushUsers) {
            pushToPerson(pushUser, {
              title: `${user.name} পৌঁছে গেছেন · ${user.name} has arrived`,
              body: 'রাইড শেষ, লাইভ ম্যাপ বন্ধ।',
              icon: '/logo.png',
              url: `/log-journey`,
              data: { url: `/log-journey` },
              tag: `journey-completed-${trip._id}`,
              renotify: false,
            }).catch((e) => console.error('Push notification completion error:', e));
          }
        } catch (_) {}
      }
    }

    for (const ride of io ? [trip, ...otherRides] : []) {
      emitToCircle(io, trip.user, 'TRIP_STATUS_UPDATED', {
        tripId: ride._id,
        status: ride.status,
        completedAt: ride.completedAt,
      });
    }

    return sendDisarmedReply();
  } catch (error) {
    next(error);
  }
};

// @desc    Cancel false alarm & resume active trip
// @route   PUT /api/trips/:id/cancel-panic
export const cancelPanic = deactivateAlarm;

// @desc    Get user's safe journey history
// @route   GET /api/trips/history
export const getUserTripHistory = async (req, res, next) => {
  try {
    const history = await Trip.find(visibleHistoryFilter(req.user._id))
      .sort({ completedAt: -1, createdAt: -1 })
      .limit(30);

    res.json(history.map(toOwnerTrip).sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt)));
  } catch (error) {
    next(error);
  }
};

// @desc    Get public tracking stream by self-destructing token
// @route   GET /api/trips/track/:token
export const getTripByTrackingToken = async (req, res, next) => {
  try {
    const { token } = req.params;
    if (!token) {
      return res.status(400).json({ valid: false, reason: 'INVALID_TOKEN', message: 'Tracking token is required.' });
    }

    const trip = await Trip.findOne({ trackingToken: token }).populate(
      'user',
      'name avatarUrl phone'
    );

    if (!trip) {
      return res.status(404).json({ valid: false, reason: 'NOT_FOUND', message: 'This emergency tracking link does not exist.' });
    }

    const now = new Date();
    const isExpired = isLinkOver(trip);
    const isCompleted = trip.status === 'COMPLETED';

    if (!trip.trackingActive || isExpired || isCompleted) {
      // A ride that once had a duress alarm may have been closed by someone else. Never call that "completed safely".
      const isArrived = isCompleted && !trip.duressTriggeredAt;
      return res.status(200).json({
        valid: false,
        reason: isArrived ? 'TRIP_COMPLETED' : isExpired ? 'EXPIRED' : 'DEACTIVATED',
        message: isArrived
          ? 'This journey has completed safely. Live tracking session is closed.'
          : isExpired
            ? 'This link ended: nothing was heard from the phone for 4 hours.'
            : 'This tracking link was closed.',
        trip: {
          _id: trip._id,
          destination: trip.destination,
          completedAt: isArrived ? trip.completedAt : undefined,
        },
      });
    }

    // The newest 150 points, oldest first.
    const logs = await LocationLog.find({ trip: trip._id })
      .sort({ recordedAt: -1 })
      .limit(150)
      .select('location batteryLevel recordedAt')
      .lean();

    const breadcrumbs = logs
      .reverse()
      .filter((log) => log.location?.coordinates?.length === 2)
      .map((log) => ({
        lat: log.location.coordinates[1],
        lng: log.location.coordinates[0],
        batteryLevel: log.batteryLevel,
        recordedAt: log.recordedAt,
      }));

    const lastCoord = breadcrumbs.length > 0
      ? breadcrumbs[breadcrumbs.length - 1]
      : null;

    return res.json({
      valid: true,
      trip: {
        _id: trip._id,
        status: publicTripStatus(trip),
        // Only a battery alarm is named, so a duress alarm still looks like any other.
        isBatteryAlarm: trip.status === 'EMERGENCY' && trip.emergencySource === 'BATTERY_CRITICAL',
        vehicleType: trip.vehicleType,
        numberPlate: trip.numberPlate,
        vehicleColor: trip.vehicleColor,
        startingLocation: trip.startingLocation,
        destination: trip.destination,
        driverDescription: trip.driverDescription,
        journeyNotes: trip.journeyNotes,
        photoUrl: trip.photoUrl,
        startCoords: trip.startCoords,
        destinationCoords: trip.destinationCoords,
        lastHeartbeatAt: trip.lastHeartbeatAt,
        trackingExpiresAt: trip.trackingExpiresAt,
        safetyStatus: trip.safetyStatus,
        trackingMode: publicTrackingMode(trip),
        createdAt: trip.createdAt,
      },
      commuter: {
        name: trip.user?.name || 'Commuter',
        phone: trip.user?.phone,
        avatarUrl: trip.user?.avatarUrl,
      },
      currentLocation: lastCoord,
      breadcrumbs,
      latestLocation: lastCoord,
      locationLogs: breadcrumbs,
      expiresAt: trip.trackingExpiresAt,
      isActive: trip.trackingActive,
      serverTime: now,
      expiresInSeconds: Math.max(0, Math.floor((new Date(trip.trackingExpiresAt).getTime() - now.getTime()) / 1000)),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Receive a batch of offline-queued GPS coordinate points
// @route   POST /api/trips/:id/coordinates/batch
export const handleCoordinateBatch = async (req, res, next) => {
  try {
    const { points } = req.body;

    if (!Array.isArray(points) || points.length === 0) {
      return res.status(400).json({ message: 'No coordinate points provided.' });
    }

    const trip = await Trip.findById(req.params.id);
    if (!trip) {
      return res.status(404).json({ message: 'Trip not found.' });
    }

    if (trip.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to submit coordinates for this trip.' });
    }

    const now = Date.now();
    const docsToInsert = points
      .filter((p) => Math.abs(p?.lat) <= 90 && Math.abs(p?.lng) <= 180 && typeof p.lat === 'number' && typeof p.lng === 'number')
      .map((p) => {
        // A phone clock that runs ahead must not make this point the newest one for good.
        const takenAt = new Date(p.timestamp).getTime();
        return {
          trip: trip._id,
          user: trip.user,
          location: { type: 'Point', coordinates: [p.lng, p.lat] },
          batteryLevel: typeof p.batteryLevel === 'number' ? p.batteryLevel : undefined,
          trackingMode: ['NORMAL', 'UNSAFE', 'EMERGENCY'].includes(p.trackingMode) ? p.trackingMode : 'NORMAL',
          recordedAt: new Date(takenAt ? Math.min(takenAt, now) : now),
        };
      });

    if (docsToInsert.length === 0) {
      return res.status(400).json({ message: 'All points in batch had invalid coordinates.' });
    }

    await LocationLog.insertMany(docsToInsert, { ordered: false });

    const sortedByTime = [...docsToInsert].sort((a, b) => b.recordedAt - a.recordedAt);
    const freshest = sortedByTime[0];

    if (freshest && freshest.recordedAt > trip.lastHeartbeatAt) {
      trip.lastHeartbeatAt = freshest.recordedAt;
      // Old saved points alone do not mean that the phone is back.
      if (now - freshest.recordedAt < SIGNAL_LOSS_TIMEOUT_MS) {
        extendLiveLink(trip);
        await signalIsBack(trip, req.app.get('io'));
      }
      await trip.save();
    }

    const io = req.app.get('io');
    if (io) {
      emitToWatchers(io, trip.user, 'LOCATION_BATCH_RECEIVED', {
        tripId: trip._id,
        count: docsToInsert.length,
        freshestPoint: {
          latitude: freshest.location.coordinates[1],
          longitude: freshest.location.coordinates[0],
          timestamp: freshest.recordedAt,
        },
      });
    }

    return res.status(200).json({
      success: true,
      message: `Successfully flushed ${docsToInsert.length} queued location points to server.`,
      count: docsToInsert.length,
      tripStatus: ownerTripStatus(trip),
    });
  } catch (error) {
    console.error('[Coordinate Batch Error]', error);
    next(error);
  }
};

// @desc    Dead-Battery Final Emergency Blast
// @route   POST /api/trips/:id/battery-emergency
export const reportDeadBattery = async (req, res, next) => {
  try {
    const { batteryLevel, latitude, longitude } = req.body;
    const trip = await Trip.findById(req.params.id);
    if (!trip) {
      return res.status(404).json({ message: 'Trip not found.' });
    }

    if (trip.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized for this trip.' });
    }
    // A battery alarm belongs to a ride that goes on. The SOS button works without a ride.
    if (ownerTripStatus(trip) === 'COMPLETED') return res.json({ success: true, message: 'The ride is over.', tripStatus: 'COMPLETED' });

    const io = req.app.get('io');
    const position = await findSosPosition({ userId: trip.user, trip, latitude, longitude });
    const hadAlarm = ['EMERGENCY', 'DURESS'].includes(trip.status);
    openLivePage(trip);
    await escalateToEmergency(trip, {
      source: 'BATTERY_CRITICAL',
      io,
      // The phone sends a fraction here (0.05), and a percentage everywhere else.
      batteryLevel: typeof batteryLevel === 'number' ? Math.round(batteryLevel <= 1 ? batteryLevel * 100 : batteryLevel) : 0,
      coords: position.source === 'LIVE' ? { lat: position.latitude, lng: position.longitude } : undefined,
      // After a duress PIN the alarm must stay hidden from the commuter's own phone.
      isDuress: trip.status === 'DURESS',
    });

    const commuter = await User.findById(trip.user)
      .select('name phone email avatarUrl guardians')
      .populate('guardians.user', 'name email phone');
    const location = await describeSosPosition(position);
    const alarm = { trip, commuter, alertType: 'BATTERY_CRITICAL', location };
    const activationTime = new Date();

    // A ride that is in alarm already keeps that one alarm. The people watching only hear that its phone is dying.
    let emergency;
    if (!hadAlarm) {
      emergency = await Emergency.create({
        user: trip.user,
        trip: trip._id,
        trackingToken: trip.trackingToken,
        location,
        status: 'ACTIVE',
        alertType: alarm.alertType,
        severity: 'HIGH',
        triggeredAt: activationTime,
      }).catch((error) => console.error('[Battery Emergency] Not saved, but still sent:', error.message));
      showAlarm(io, { ...alarm, emergency });
    }
    // Not awaited: this phone may switch off at any moment and waits for nothing.
    broadcastAlarm({ ...alarm, activationTime }).catch((error) =>
      console.error('[Battery Emergency] Not sent:', error.message)
    );

    return res.status(200).json({
      success: true,
      message: 'Dead-battery emergency alert broadcast to guardians.',
      tripStatus: ownerTripStatus(trip),
    });
  } catch (error) {
    console.error('[Battery Emergency Error]', error);
    next(error);
  }
};

// @desc    Route Deviation / Unexpected Stop safety check: commuter confirms "I'm Safe"
//          before the automatic guardian-escalation timeout fires
// @route   POST /api/trips/:id/safety-check/respond
export const respondToSafetyCheck = async (req, res, next) => {
  try {
    const trip = await Trip.findById(req.params.id);
    if (!trip) {
      return res.status(404).json({ message: 'Trip not found.' });
    }
    if (trip.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized for this trip.' });
    }
    if (!trip.safetyCheck?.active) {
      return res.status(400).json({ message: 'No pending safety check for this trip.' });
    }

    const { reason } = trip.safetyCheck;
    cancelPendingSafetyCheck(trip, 'CONFIRMED_SAFE', "commuter confirmed I'm Safe");
    // Give deviation/stop monitoring a clean slate so it can catch a second, unrelated
    // incident later in the same trip instead of instantly re-flagging the same spot.
    trip.deviationTracking = { outOfBoundsSince: null };
    trip.stopTracking = { anchorLat: undefined, anchorLng: undefined, stationarySince: undefined };
    await trip.save();

    console.log(
      `[Route Monitor] COMMUTER RESPONDED - trip ${trip._id} confirmed "I'm Safe" (reason: ${reason}). ` +
      'Safety check resolved, resuming normal monitoring.'
    );

    const io = req.app.get('io');
    if (io) {
      const payload = { tripId: trip._id, reason, outcome: 'CONFIRMED_SAFE', resolvedAt: new Date() };
      io.to(`user_${trip.user}`).emit('SAFETY_CHECK_RESOLVED', payload);
      io.to(`user:${trip.user}`).emit('SAFETY_CHECK_RESOLVED', payload);
    }

    res.json({ success: true, message: "Thanks for confirming you're safe.", trip: toOwnerTrip(trip) });
  } catch (error) {
    console.error('[Respond Safety Check Error]', error);
    next(error);
  }
};

// @desc    Update battery telemetry
// @route   PUT /api/trips/:id/battery
export const updateBatteryTelemetry = async (req, res, next) => {
  try {
    const { batteryLevel, isCharging } = req.body;

    if (typeof batteryLevel !== 'number' || batteryLevel < 0 || batteryLevel > 100) {
      return res.status(400).json({ message: 'batteryLevel must be a number between 0 and 100.' });
    }

    const trip = await Trip.findById(req.params.id);
    if (!trip) {
      return res.status(404).json({ message: 'Trip not found.' });
    }

    if (trip.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized for this trip.' });
    }

    trip.batteryLevel = batteryLevel;
    trip.isCharging = Boolean(isCharging);
    await trip.save();

    const io = req.app.get('io');
    if (io) {
      emitToWatchers(io, trip.user, 'BATTERY_UPDATED', {
        tripId: trip._id,
        batteryLevel,
        isCharging: trip.isCharging,
        timestamp: new Date(),
      });
    }

    return res.status(200).json({
      success: true,
      batteryLevel: trip.batteryLevel,
      isCharging: trip.isCharging,
    });
  } catch (error) {
    next(error);
  }
};

export const addCoordinateBatch = handleCoordinateBatch;
export const handleBatteryCriticalEmergency = reportDeadBattery;
export const getPublicTrackingData = getTripByTrackingToken;

export default {
  createTrip,
  getActiveTrip,
  updateSafetyStatus,
  sendHeartbeat,
  completeTrip,
  triggerPanic,
  cancelPanic,
  deactivateAlarm,
  getUserTripHistory,
  getTripByTrackingToken,
  getPublicTrackingData,
  handleCoordinateBatch,
  addCoordinateBatch,
  reportDeadBattery,
  handleBatteryCriticalEmergency,
  respondToSafetyCheck,
  updateBatteryTelemetry,
};
