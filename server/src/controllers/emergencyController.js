import mongoose from 'mongoose';
import { Emergency } from '../models/Emergency.js';
import { Trip } from '../models/Trip.js';
import { User } from '../models/User.js';
import Notification from '../models/Notification.js';
import { getIO } from '../socket.js';
import { findSosPosition, raiseStandaloneSos } from '../services/sosService.js';
import { enterPin } from '../services/alarmPinService.js';
import { emitToCircle, emitToWatchers, isWatcher, watchedEmergencies } from '../services/alertAudience.js';
import { toWatcherEvidence, uploadPhoto, uploadSound } from '../services/evidenceService.js';
import { endAllAlarms, turnAlarmsSilent } from '../services/alarmEndService.js';
import { restoreTripAfterEmergency } from '../services/duressViewService.js';

const translateLocation = (str) => {
    if (!str) return '';
    let result = str
        .replace(/বসুন্ধরা আবাসিক এলাকা/g, 'Bashundhara Residential Area')
        .replace(/বসুন্ধরা/g, 'Bashundhara R/A')
        .replace(/আবাসিক এলাকা/g, 'Residential Area')
        .replace(/ব্লক/g, 'Block')
        .replace(/রোড/g, 'Road')
        .replace(/সেক্টর/g, 'Sector')
        .replace(/ঢাকা/g, 'Dhaka')
        .replace(/কুড়িল/g, 'Kuril')
        .replace(/উত্তরা/g, 'Uttara')
        .replace(/ধানমন্ডি/g, 'Dhanmondi')
        .replace(/গুলশান/g, 'Gulshan')
        .replace(/বনানী/g, 'Banani')
        .replace(/মিরপুর/g, 'Mirpur')
        .replace(/মোহাম্মদপুর/g, 'Mohammadpur')
        .replace(/তেজগাঁও/g, 'Tejgaon')
        .replace(/মহাখালী/g, 'Mohakhali');

    // Strip any lingering Bengali unicode characters to prevent mixed text
    return result.replace(/[\u0980-\u09FF]+/g, '').trim();
};

export const getReverseGeocodedAddress = async (lat, lng) => {
    try {
        // 1. Primary: Nominatim with accept-language=en for pure English translations
        const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&accept-language=en`,
            {
                headers: {
                    'User-Agent': 'PathProhori/1.0 (contact@pathprohori.com)',
                },
                signal: AbortSignal.timeout(3000),
            }
        );

        if (response.ok) {
            const data = await response.json();
            const addr = data.address || {};
            const road = translateLocation(addr.road || data.name || '');
            const quarter = translateLocation(addr.quarter || addr.suburb || addr.neighbourhood || '');
            const area = translateLocation(addr.suburb || addr.residential || addr.district || '');
            const city = translateLocation(addr.city || addr.town || addr.county || '') || 'Dhaka';

            const rawParts = [road, quarter, area, city].filter(Boolean);

            const allTokens = rawParts
                .flatMap((part) => part.split(','))
                .map((t) => t.trim())
                .filter(Boolean);

            const uniqueTokens = [];
            const seen = new Set();

            for (const token of allTokens) {
                const normalized = token.toLowerCase();
                if (!seen.has(normalized)) {
                    seen.add(normalized);
                    uniqueTokens.push(token);
                }
            }

            const formattedAddress = uniqueTokens.join(', ');
            if (formattedAddress && formattedAddress.length > 3) {
                return formattedAddress;
            }
        }
    } catch (err) {
        console.warn('[Server Geocoding Warning]', err.message);
    }

    // Backup: BigDataCloud Reverse Geocode (100% English)
    try {
        const bdcRes = await fetch(
            `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`,
            { signal: AbortSignal.timeout(3000) }
        );
        if (bdcRes.ok) {
            const bdcData = await bdcRes.json();
            const locality = bdcData.locality || bdcData.city || '';
            const country = bdcData.countryName || 'Bangladesh';
            const informative = (bdcData.localityInfo?.informative || [])
                .map((i) => i.name)
                .filter((n) => n && n !== 'Asia' && n !== 'Indian subcontinent' && !n.includes('/') && n !== country);

            const specificArea = informative.length > 0 ? informative.slice(0, 2).join(', ') : locality;
            const fullName = [specificArea, bdcData.city || country].filter(Boolean).join(', ');
            if (fullName) {
                return fullName;
            }
        }
    } catch (_) { }

    return `${lat.toFixed(4)}° N, ${lng.toFixed(4)}° E`;
};

export const triggerEmergency = async (req, res, next) => {
    try {
        const { latitude, longitude, locationAt } = req.body;

        const user = await User.findById(req.user._id).populate(
            'guardians.user',
            'name email phone pushSubscription'
        );
        if (!user) {
            return res.status(404).json({ message: 'User not found.' });
        }

        // An SOS without GPS must still go out, so a missing location is not an error.
        const position = await findSosPosition({ userId: user._id, latitude, longitude, locationAt });
        const { emergency, location, delivery } = await raiseStandaloneSos({ user, position });

        return res.status(201).json({
            success: true,
            message: 'Emergency activated successfully.',
            emergency: {
                id: emergency._id,
                status: emergency.status,
                location: emergency.location,
                triggeredAt: emergency.triggeredAt,
            },
            locationSource: location.source,
            delivery,
        });
    } catch (error) {
        console.error('[Emergency Trigger Error]', error);
        next(error);
    }
};

// @desc    Resolve/Stop an active emergency
// @route   PUT /api/emergency/resolve
export const resolveEmergency = async (req, res, next) => {
    try {
        const { emergencyId, pin, pinCode } = req.body;
        const pinToVerify = String(pin || pinCode || '').trim();

        // A PIN is always required. Without this, any request would cancel a live alert.
        const { refusal, result: pinResult, settle } = await enterPin(req.user._id, pinToVerify);
        if (refusal) return res.status(refusal.status).json(refusal.body);

        // Both PINs send this same reply after the same time, so the screen cannot tell them apart.
        const sendResolvedReply = async (alarm) => {
            await settle();
            res.json({
                success: true,
                message: 'Emergency resolved successfully.',
                emergencyId: alarm?._id || emergencyId,
            });
        };

        const io = getIO();
        if (pinResult === 'DURESS') {
            // They stay ACTIVE, so guardians still see them after a reload.
            const { alarms } = await turnAlarmsSilent(req.user._id);
            const [latest] = alarms;
            if (!latest) {
                // The SOS itself never reached us, so this PIN is the only call for help.
                // Not awaited: the reply must be as quick as for the real PIN.
                User.findById(req.user._id)
                    .populate('guardians.user', 'name email phone pushSubscription')
                    .then(async (sender) =>
                        raiseStandaloneSos({
                            user: sender,
                            position: await findSosPosition({ userId: sender._id }),
                            isDuress: true,
                        })
                    )
                    .catch((error) => console.error('[Duress SOS Error]', error));
            }
            emitToWatchers(io, req.user._id, 'EMERGENCY_DURESS_ESCALATED', {
                emergencyId: latest?._id || emergencyId,
                emergencyIds: alarms.map(({ _id }) => _id),
                tripId: latest?.trip,
                userId: req.user._id,
                commuterId: req.user._id,
                message: `🚨 COVERT DURESS ALERT: ${req.user.name} entered silent duress PIN under potential coercion.`,
                escalatedAt: new Date().toISOString(),
            });
            return sendResolvedReply(latest);
        }

        const { alarms, rides, resolvedAt } = await endAllAlarms(req.user._id);
        const [latest] = alarms;
        emitToCircle(io, req.user._id, 'EMERGENCY_RESOLVED', {
            emergencyIds: alarms.map(({ _id }) => _id),
            emergencyId: latest?._id || emergencyId,
            tripId: latest?.trip,
            userId: req.user._id,
            resolvedAt: resolvedAt.toISOString(),
            message: `${req.user.name} has resolved/canceled the emergency.`,
        });
        for (const ride of rides) {
            emitToCircle(io, req.user._id, 'TRIP_STATUS_UPDATED', { tripId: ride._id, status: ride.status });
        }

        return sendResolvedReply(latest);
    } catch (error) {
        console.error('[Resolve Emergency Error]', error);
        next(error);
    }
};

const NOT_ALLOWED_MESSAGE = 'You are not allowed to do this for this person.';

// @desc Resolve a monitored emergency or warning from the guardian notification panel
// @route PUT /api/emergency/:id/resolve
export const resolveMonitoredEmergency = async (req, res, next) => {
    try {
        const { id } = req.params;
        let emergency = mongoose.isValidObjectId(id) ? await Emergency.findById(id) : null;

        // If not found in Emergency collection, check if it is a Notification record
        if (!emergency && mongoose.isValidObjectId(id)) {
            const notif = await Notification.findById(id);
            if (notif) {
                if (!(await isWatcher(req.user, notif.senderId))) {
                    return res.status(403).json({ message: NOT_ALLOWED_MESSAGE });
                }

                notif.resolvedAt = new Date();
                notif.isRead = true;
                await notif.save();

                const io = getIO();
                emitToCircle(io, notif.senderId, 'EMERGENCY_RESOLVED', {
                    emergencyIds: [notif._id],
                    emergencyId: notif._id,
                    tripId: notif.tripId,
                    userId: notif.senderId,
                    resolvedBy: req.user._id,
                    resolvedAt: notif.resolvedAt,
                    message: 'Alert marked resolved.',
                });

                return res.json({ success: true, notificationId: notif._id, status: 'RESOLVED' });
            }
        }

        if (!emergency) return res.status(404).json({ message: 'Emergency alert not found.' });

        if (!(await isWatcher(req.user, emergency.user))) {
            return res.status(403).json({ message: NOT_ALLOWED_MESSAGE });
        }

        emergency.status = 'RESOLVED';
        emergency.resolvedAt = new Date();
        await emergency.save();

        if (emergency.trip) {
            const trip = await Trip.findById(emergency.trip);
            if (trip && (trip.status === 'EMERGENCY' || trip.status === 'DURESS')) {
                restoreTripAfterEmergency(trip);
                await trip.save();
            }
        }

        // Also mark all related Notification records as resolved
        await Notification.updateMany(
            {
                $or: [
                    ...(emergency.trip ? [{ tripId: emergency.trip }] : []),
                    { senderId: emergency.user },
                ],
                resolvedAt: { $exists: false },
            },
            { $set: { resolvedAt: new Date(), isRead: true } }
        );

        const io = getIO();
        emitToCircle(io, emergency.user, 'EMERGENCY_RESOLVED', {
            emergencyIds: [emergency._id],
            emergencyId: emergency._id,
            tripId: emergency.trip,
            userId: emergency.user,
            resolvedBy: req.user._id,
            resolvedAt: emergency.resolvedAt,
            message: 'Emergency response user marked this alert resolved.',
        });

        if (emergency.trip) {
            emitToCircle(io, emergency.user, 'TRIP_STATUS_UPDATED', {
                tripId: emergency.trip,
                status: 'ACTIVE',
            });
        }

        return res.json({ success: true, emergencyId: emergency._id, status: emergency.status });
    } catch (error) {
        console.error('[Resolve Monitored Emergency Error]', error);
        next(error);
    }
};

// @desc    Get recent emergency alerts for guardians & response monitor
// @route   GET /api/emergency
export const getEmergencies = async (req, res, next) => {
    try {
        const currentUser = req.user;

        const emergencies = await Emergency.find(await watchedEmergencies(currentUser))
            .populate('user', 'name email phone avatarUrl')
            .populate('trip', 'trackingToken vehicleType numberPlate destination')
            .sort({ createdAt: -1 })
            .limit(50);

        // Filter out self-triggered emergencies
        const filtered = emergencies.filter(
            (e) => e.user && e.user._id.toString() !== currentUser._id.toString()
        );

        const formatted = filtered.map((e) => {
            const tripSummary = e.trip
                ? ` ${e.trip.vehicleType || 'Vehicle'}${e.trip.numberPlate ? ` (${e.trip.numberPlate})` : ''}${e.trip.destination ? ` -> ${e.trip.destination}` : ''}.`
                : '';

            return {
            id: e._id,
            emergencyId: e._id,
            trackingToken: e.trackingToken || e.trip?.trackingToken,
            tripId: e.trip?._id || e.trip,
            type: e.alertType,
            severity: e.severity,
            title: e.alertType === 'SILENT_DURESS'
                ? '🚨 SILENT DURESS ALERT'
                : e.alertType === 'ROUTE_DEVIATION'
                    ? '🚨 Route Deviation Detected'
                    : e.alertType === 'UNEXPECTED_STOP'
                        ? '🚨 Unexpected Stop Detected'
                        : e.alertType === 'BATTERY_CRITICAL'
                        ? '🚨 Phone Battery Almost Empty'
                        : '🚨 Emergency Alert',
            message: e.status === 'RESOLVED'
                ? e.alertType === 'SILENT_DURESS'
                    ? `Duress response for ${e.user?.name || 'Commuter'} marked resolved.${tripSummary}`
                    : `${e.user?.name || 'Commuter'} confirmed safe (resolved).${tripSummary}`
                : e.alertType === 'SILENT_DURESS'
                    ? `${e.user?.name || 'Commuter'} entered a silent duress PIN. Contact police immediately.${tripSummary}`
                    : e.alertType === 'ROUTE_DEVIATION'
                        ? `${e.user?.name || 'Commuter'} deviated from their planned route.${tripSummary}`
                        : e.alertType === 'UNEXPECTED_STOP'
                            ? `${e.user?.name || 'Commuter'} has been stationary unexpectedly.${tripSummary}`
                            : e.alertType === 'BATTERY_CRITICAL'
                            ? `The phone battery of ${e.user?.name || 'Commuter'} is almost empty.${tripSummary}`
                            : `${e.user?.name || 'Commuter'} activated CRITICAL PANIC mode.${tripSummary}`,
            user: {
                id: e.user?._id,
                name: e.user?.name || 'Commuter',
                email: e.user?.email,
                phone: e.user?.phone,
                avatarUrl: e.user?.avatarUrl,
            },
            location: e.location,
            timestamp: e.triggeredAt || e.createdAt,
            status: e.status,
            resolvedAt: e.resolvedAt,
            read: e.status === 'RESOLVED',
        };
        });

        return res.json(formatted);
    } catch (error) {
        console.error('[Get Emergencies Error]', error);
        next(error);
    }
};

// Finds an alarm by its own id or by the id of its ride.
const findAlarm = async (id) => {
    if (!mongoose.isValidObjectId(id)) return {};
    const emergency = await Emergency.findOne({ $or: [{ _id: id }, { trip: id }] }).sort({ createdAt: -1 });
    const trip = await Trip.findById(emergency?.trip || id);
    return { emergency, trip, ownerId: emergency?.user || trip?.user };
};

/** Finds the alarm, or answers the request itself when it is not there or not this person's to touch. */
const findAlarmFor = async (req, res, mayTouch) => {
    const alarm = await findAlarm(req.params.id);
    if (!alarm.ownerId) {
        res.status(404).json({ message: 'Emergency session or trip not found.' });
        return null;
    }
    if (!(await mayTouch(req.user, alarm.ownerId))) {
        res.status(403).json({ message: NOT_ALLOWED_MESSAGE });
        return null;
    }
    return alarm;
};

const isOwner = (user, ownerId) => String(user._id) === String(ownerId);

const saveEvidence = async ({ emergency, trip, ownerId }, list, file, captureStatus) => {
    for (const record of [emergency, trip].filter(Boolean)) {
        record.evidence[list].push(file);
        record.evidence.totalSizeBytes = (record.evidence.totalSizeBytes || 0) + file.sizeBytes;
        record.evidence.captureStatus = captureStatus;
        await record.save();
    }
    const { evidence } = emergency || trip;
    try {
        emitToWatchers(getIO(), ownerId, 'EVIDENCE_CAPTURED', {
            emergencyId: emergency?._id || trip._id,
            tripId: trip?._id || emergency?.trip,
            userId: ownerId,
            type: list === 'photos' ? 'PHOTO' : 'AUDIO',
            evidence: toWatcherEvidence(evidence),
        });
    } catch (error) {
        console.warn('[Socket Evidence Broadcast Warning]', error.message);
    }
    return evidence;
};

// The phone that records gets no link back: whoever holds it must not see what was recorded.

// @desc    Upload captured silent photo burst frame to emergency evidence locker
// @route   POST /api/emergency/:id/evidence/photo (or /api/trips/:id/evidence/photo)
export const uploadEmergencyPhoto = async (req, res, next) => {
    try {
        const { image, sequenceIndex } = req.body;
        if (!image) return res.status(400).json({ message: 'No photo data provided.' });

        const alarm = await findAlarmFor(req, res, isOwner);
        if (!alarm) return undefined;

        const photo = { ...(await uploadPhoto(image)), sequenceIndex: Number(sequenceIndex) || 0 };
        const evidence = await saveEvidence(alarm, 'photos', photo, 'CAPTURING');

        return res.status(201).json({
            success: true,
            message: 'Evidence photo saved to secure locker.',
            photo: { capturedAt: photo.capturedAt, sequenceIndex: photo.sequenceIndex },
            totalPhotos: evidence.photos.length,
        });
    } catch (error) {
        console.error('[Upload Emergency Photo Error]', error);
        return next(error);
    }
};

// @desc    Upload captured silent ambient audio clip to emergency evidence locker
// @route   POST /api/emergency/:id/evidence/audio (or /api/trips/:id/evidence/audio)
export const uploadEmergencyAudio = async (req, res, next) => {
    try {
        const { audio, durationSec } = req.body;
        if (!audio) return res.status(400).json({ message: 'No audio data provided.' });

        const alarm = await findAlarmFor(req, res, isOwner);
        if (!alarm) return undefined;

        // Cloudinary takes sound only as a video file.
        const data = String(audio).replace(
            /^data:audio\/[a-zA-Z0-9.-]+(;codecs=[^;]+)?;base64,/i,
            'data:video/webm;base64,'
        );
        const clip = { ...(await uploadSound(data)), durationSec: Number(durationSec) || 5 };
        const evidence = await saveEvidence(alarm, 'audioClips', clip, 'COMPLETED');

        return res.status(201).json({
            success: true,
            message: 'Evidence audio clip saved to secure locker.',
            audioClip: { capturedAt: clip.capturedAt, durationSec: clip.durationSec },
            totalAudioClips: evidence.audioClips.length,
        });
    } catch (error) {
        console.error('[Upload Emergency Audio Error]', error);
        return next(error);
    }
};

// @desc    Retrieve Evidence Locker for an emergency or trip
// @route   GET /api/emergency/:id/evidence (or /api/trips/:id/evidence)
export const getEmergencyEvidence = async (req, res, next) => {
    try {
        const alarm = await findAlarmFor(req, res, isWatcher);
        if (!alarm) return undefined;

        const { emergency, trip } = alarm;
        const hasFiles = (record) => record?.evidence?.photos?.length || record?.evidence?.audioClips?.length;
        const { evidence } = [emergency, trip].find(hasFiles) || emergency || trip;

        return res.json({
            success: true,
            emergencyId: emergency?._id || trip?._id,
            tripId: trip?._id || emergency?.trip,
            status: emergency?.status || trip?.status,
            evidence: toWatcherEvidence(evidence),
        });
    } catch (error) {
        console.error('[Get Emergency Evidence Error]', error);
        return next(error);
    }
};

// @desc    Update evidence capture status
// @route   PUT /api/emergency/:id/evidence/status (or /api/trips/:id/evidence/status)
export const updateEvidenceStatus = async (req, res, next) => {
    try {
        const alarm = await findAlarmFor(req, res, isOwner);
        if (!alarm) return undefined;

        for (const record of [alarm.emergency, alarm.trip].filter(Boolean)) {
            record.evidence.captureStatus = req.body.status || record.evidence.captureStatus;
            await record.save();
        }
        return res.json({ success: true });
    } catch (error) {
        console.error('[Update Evidence Status Error]', error);
        return next(error);
    }
};
