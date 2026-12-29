import { getPushWords } from './alarmWords.js';
import { emitToWatchers, findWatchers, isStaff } from './alertAudience.js';
import { sendEmergencyEmail } from './emailService.js';
import { pushToPerson } from './pushService.js';
import { getGuardianContacts } from './sosService.js';
import { makeEmergencyCall, sendEmergencySMS } from './twilioService.js';

/** Shows the alarm in the open apps of the people who watch over this commuter. */
export const showAlarm = (io, { trip, commuter, emergency, alertType, location }) =>
  io &&
  emitToWatchers(io, trip.user, 'EMERGENCY_ALERT_BROADCAST', {
    emergencyId: emergency?._id,
    tripId: trip._id,
    trackingToken: trip.trackingToken,
    commuterId: trip.user,
    commuterName: commuter.name,
    commuterPhone: commuter.phone,
    avatarUrl: commuter.avatarUrl,
    vehicleType: trip.vehicleType,
    numberPlate: trip.numberPlate,
    vehicleColor: trip.vehicleColor,
    destination: trip.destination,
    startCoords: trip.startCoords,
    destinationCoords: trip.destinationCoords,
    alertType,
    location,
    status: trip.status,
    timestamp: new Date(),
  });

/**
 * Sends an alarm that nobody pressed: an unanswered safety check or a dying battery.
 * Push goes to guardians, operators and admins. Email and SMS go to guardians, and with `toStaff` to operators and
 * admins too. `withCall` also phones everyone who gets the SMS.
 * The ride's live page must be open already (openLivePage), and `commuter` must be loaded with
 * .populate('guardians.user').
 */
export const broadcastAlarm = async ({ commuter, trip, alertType, location, activationTime, toStaff, withCall }) => {
  const path = `/track/${trip.trackingToken}`;
  const trackingUrl = `${process.env.CLIENT_URL || 'http://localhost:5173'}${path}`;
  const { name } = commuter;
  const message = { userName: name, userPhone: commuter.phone, alertType, activationTime, location, trip, trackingUrl };
  const contacts = getGuardianContacts(commuter);

  const sendTo = ({ phones, emails }) => [
    ...phones.flatMap((phone) => [
      sendEmergencySMS({ ...message, toPhoneNumber: phone }),
      withCall && makeEmergencyCall({ ...message, guardianPhone: phone }),
    ]),
    emails.length > 0 &&
      sendEmergencyEmail({ toEmail: emails, commuter, location, trip, trackingUrl, alertType, activationTime }),
  ];

  // Guardians come first, and nothing below may stop their messages.
  const tasks = sendTo(contacts);
  try {
    const watchers = await findWatchers(commuter._id);
    tasks.push(
      ...watchers.map((watcher) =>
        pushToPerson(watcher, {
          ...getPushWords(alertType, name, location.address),
          url: path,
          tag: `alarm-${trip._id}-${alertType}`,
        })
      )
    );
    if (toStaff) tasks.push(...sendTo(getStaffContacts(watchers.filter(isStaff), contacts)));
  } catch (error) {
    console.error('[Alarm] Operators and push were not reached:', error.message);
  }
  return Promise.allSettled(tasks);
};

const getStaffContacts = (staff, guardians) => {
  const { phones, emails } = getGuardianContacts({ guardians: staff.map(({ phone, email }) => ({ phone, email })) });
  return {
    phones: phones.filter((phone) => !guardians.phones.includes(phone)),
    emails: emails.filter((email) => !guardians.emails.includes(email)),
  };
};
