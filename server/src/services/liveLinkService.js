import crypto from 'crypto';

// The link that people without an account open to follow a ride. It works for as long as the ride goes on: every
// sign from the phone gives it 4 more hours. A phone that stays silent lets it end, but not while an alarm is open.
const LIVE_LINK_MS = 4 * 60 * 60 * 1000;
const ALARM = ['EMERGENCY', 'DURESS'];

/** The phone was heard, so the link lives on. The caller saves the ride. */
export const extendLiveLink = (trip) => {
  trip.trackingExpiresAt = new Date(Date.now() + LIVE_LINK_MS);
};

/** Opens the ride's live page. The caller saves the ride. */
export const openLivePage = (trip) => {
  if (!trip.trackingToken) trip.trackingToken = crypto.randomBytes(20).toString('hex');
  trip.trackingActive = true;
  extendLiveLink(trip);
};

export const isLinkOver = (trip) =>
  !ALARM.includes(trip.status) && Boolean(trip.trackingExpiresAt) && new Date(trip.trackingExpiresAt) < new Date();

export const isLinkOpen = (trip) => Boolean(trip.trackingActive) && trip.status !== 'COMPLETED' && !isLinkOver(trip);
