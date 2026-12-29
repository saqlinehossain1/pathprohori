import { Emergency } from '../models/Emergency.js';
import Notification from '../models/Notification.js';
import { Trip } from '../models/Trip.js';
import { restoreTripAfterEmergency } from './duressViewService.js';

// One PIN is the answer to every open alarm of a person, also when a second one was sent by mistake.

const openAlarms = (userId) => Emergency.find({ user: userId, status: 'ACTIVE' }).sort({ createdAt: -1 });
const ridesInAlarm = (userId) => Trip.find({ user: userId, status: { $in: ['EMERGENCY', 'DURESS'] } });

/** After the real PIN: closes every alarm and warning of this person. Rides in alarm run on. */
export const endAllAlarms = async (userId) => {
  const [alarms, rides] = await Promise.all([openAlarms(userId), ridesInAlarm(userId)]);
  const resolvedAt = new Date();
  // Only the alarms that were open when the PIN was typed.
  if (alarms.length) {
    await Emergency.updateMany({ _id: { $in: alarms.map(({ _id }) => _id) } }, { $set: { status: 'RESOLVED', resolvedAt } });
  }
  for (const ride of rides) {
    restoreTripAfterEmergency(ride);
    await ride.save();
  }
  await Notification.updateMany({ senderId: userId, resolvedAt: { $exists: false } }, { $set: { resolvedAt, isRead: true } });
  return { alarms, rides, resolvedAt };
};

/** After the silent PIN: every alarm stays open and says so to the people watching. The phone shows calm rides. */
export const turnAlarmsSilent = async (userId) => {
  const [alarms, rides] = await Promise.all([openAlarms(userId), ridesInAlarm(userId)]);
  for (const alarm of alarms) {
    alarm.set({ alertType: 'SILENT_DURESS', severity: 'CRITICAL' });
    await alarm.save();
  }
  for (const ride of rides) {
    ride.set({ status: 'DURESS', duressView: ride.duressView || 'ACTIVE', duressTriggeredAt: new Date() });
    await ride.save();
  }
  return { alarms, rides };
};
