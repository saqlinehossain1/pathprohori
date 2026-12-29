import cron from 'node-cron';
import { LocationLog } from '../models/LocationLog.js';
import { Trip } from '../models/Trip.js';
import { Incident } from '../models/Incident.js';
import Notification from '../models/Notification.js';
import { Emergency } from '../models/Emergency.js';
import { deleteCloudinaryImage } from '../config/cloudinary.js';
import { deleteEvidenceFiles } from './evidenceService.js';

// Auto-Purge Expired Incidents & Delete Associated Cloudinary Images
export const purgeExpiredIncidents = async () => {
  try {
    const now = new Date();
    const expiredIncidents = await Incident.find({
      expiresAt: { $lte: now },
    });

    if (expiredIncidents.length > 0) {
      console.log(`[Incident Expiration Purge] Found ${expiredIncidents.length} expired report(s) to auto-delete...`);

      for (const incident of expiredIncidents) {
        if (incident.imageUrl) {
          await deleteCloudinaryImage(incident.imageUrl);
        }

        if (Array.isArray(incident.comments)) {
          for (const comment of incident.comments) {
            if (comment.imageUrl) {
              await deleteCloudinaryImage(comment.imageUrl);
            }
          }
        }

        await Incident.findByIdAndDelete(incident._id);
        console.log(`[Incident Expiration Purge] Purged incident ${incident._id} and associated Cloudinary assets.`);
      }
    }
  } catch (error) {
    console.error('[Incident Expiration Purge Error]', error.message);
  }
};

// Auto-Purge Journey Logs (Trips + LocationLogs + Cloudinary assets) older than 48 hours
export const purgeExpiredTrips = async () => {
  try {
    const now = new Date();
    const fortyEightHoursAgo = new Date(now.getTime() - 48 * 60 * 60 * 1000);

    // A ride with an open alarm is still needed by the people who help.
    const openAlarmTrips = await Emergency.distinct('trip', { status: 'ACTIVE' });
    const expiredTrips = await Trip.find({
      _id: { $nin: openAlarmTrips.filter(Boolean) },
      status: { $nin: ['EMERGENCY', 'DURESS'] },
      $or: [
        { expiresAt: { $lte: now } },
        { createdAt: { $lt: fortyEightHoursAgo } },
      ],
    });

    if (expiredTrips.length === 0) {
      console.log('[Privacy Data Eraser] No journey logs older than 48 hours found.');
      return { deletedTrips: 0, deletedLogs: 0 };
    }

    const tripIds = expiredTrips.map((t) => t._id);
    // A closed alarm is kept for 7 days and shows the same files. They are deleted with it.
    const kept = new Set((await Emergency.distinct('trip', { trip: { $in: tripIds } })).map(String));

    for (const trip of expiredTrips) {
      if (trip.photoUrl) {
        await deleteCloudinaryImage(trip.photoUrl).catch(() => {});
      }
      if (!kept.has(String(trip._id))) await deleteEvidenceFiles(trip.evidence);
    }

    const logResult = await LocationLog.deleteMany({ trip: { $in: tripIds } });
    const tripResult = await Trip.deleteMany({ _id: { $in: tripIds } });

    console.log(
      `[Privacy Data Eraser] Purged ${tripResult.deletedCount} journey(s) and ${logResult.deletedCount} location log(s) older than 48 hours.`
    );

    return {
      deletedTrips: tripResult.deletedCount || 0,
      deletedLogs: logResult.deletedCount || 0,
    };
  } catch (error) {
    console.error('[Privacy Data Eraser Error]', error.message);
    return { deletedTrips: 0, deletedLogs: 0, error: error.message };
  }
};

// Auto-Purge Expired Notifications (7d / 48h after resolve) & Resolved Emergencies (7d)
export const purgeExpiredNotificationsAndEmergencies = async () => {
  try {
    const now = new Date();
    const fortyEightHoursAgo = new Date(now.getTime() - 48 * 60 * 60 * 1000);
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    // 1. Purge expired or stale Notification documents
    const notifResult = await Notification.deleteMany({
      $or: [
        { expiresAt: { $lte: now } },
        { resolvedAt: { $lte: fortyEightHoursAgo } },
        { createdAt: { $lt: sevenDaysAgo } },
      ],
    });

    // 2. Purge resolved Emergency records older than 7 days (cleaning Cloudinary evidence first)
    const expiredEmergencies = await Emergency.find({
      status: 'RESOLVED',
      $or: [
        { expiresAt: { $lte: now } },
        { resolvedAt: { $lt: sevenDaysAgo } },
        { resolvedAt: { $exists: false }, createdAt: { $lt: sevenDaysAgo } },
      ],
    });

    for (const emg of expiredEmergencies) {
      await deleteEvidenceFiles(emg.evidence);
    }

    let deletedEmergencies = 0;
    if (expiredEmergencies.length > 0) {
      const emgIds = expiredEmergencies.map((e) => e._id);
      const emgResult = await Emergency.deleteMany({ _id: { $in: emgIds } });
      deletedEmergencies = emgResult.deletedCount || 0;
    }

    if (notifResult.deletedCount > 0 || deletedEmergencies > 0) {
      console.log(
        `[Notification Retention Purge] Purged ${notifResult.deletedCount} notification(s) and ${deletedEmergencies} resolved emergency record(s).`
      );
    }

    return {
      deletedNotifications: notifResult.deletedCount || 0,
      deletedEmergencies,
    };
  } catch (error) {
    console.error('[Notification Retention Purge Error]', error.message);
    return { deletedNotifications: 0, deletedEmergencies: 0, error: error.message };
  }
};

export const startPrivacyCron = () => {
  // 1. Run Expired Incident, 48-Hour Journey, and Notification Retention Purges on startup
  purgeExpiredIncidents();
  purgeExpiredTrips();
  purgeExpiredNotificationsAndEmergencies();

  // 2. Schedule Expired Incident Purge every 5 minutes
  cron.schedule('*/5 * * * *', async () => {
    await purgeExpiredIncidents();
  });

  // 3. Schedule 48-Hour Journey Log & Notification Retention Purge every 15 minutes
  cron.schedule('*/15 * * * *', async () => {
    await purgeExpiredTrips();
    await purgeExpiredNotificationsAndEmergencies();
  });

  console.log('[Cron Job] Privacy Data Eraser (48h Trip Purge), Notification Retention & Incident Purge initialized.');
};
