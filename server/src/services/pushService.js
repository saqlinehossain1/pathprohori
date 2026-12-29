import webpush from 'web-push';
import dotenv from 'dotenv';
import { User } from '../models/User.js';

dotenv.config();

const vapidPublicKey = process.env.VAPID_PUBLIC_KEY;
const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY;
const vapidSubject = process.env.VAPID_SUBJECT || 'mailto:admin@pathprohori.com';

let isConfigured = false;

if (vapidPublicKey && vapidPrivateKey) {
  try {
    webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);
    isConfigured = true;
    console.log('✅ Web Push VAPID details configured successfully.');
  } catch (err) {
    console.warn('⚠️ Web Push initialization warning:', err.message);
  }
}

const MAX_PHONES = 10;

/** Every phone or browser of this person. An account from before several were kept has one in the old field. */
export const getPushAddresses = (person) => {
  const all = [...(person?.pushSubscriptions || []), person?.pushSubscription].filter((one) => one?.endpoint);
  return [...new Map(all.map((one) => [one.endpoint, one])).values()];
};

/** Takes an address away from everyone who has it. */
const forgetPushAddress = async (endpoint) => {
  await User.updateMany({ 'pushSubscription.endpoint': endpoint }, { $unset: { pushSubscription: 1 } });
  await User.updateMany({ 'pushSubscriptions.endpoint': endpoint }, { $pull: { pushSubscriptions: { endpoint } } });
};

/** Adds this phone and keeps the person's other ones. Whoever used this phone before no longer gets alerts on it. */
export const savePushAddress = async (userId, { endpoint, keys }) => {
  await forgetPushAddress(endpoint);
  await User.updateOne(
    { _id: userId },
    { $push: { pushSubscriptions: { $each: [{ endpoint, keys: { p256dh: keys?.p256dh, auth: keys?.auth } }], $slice: -MAX_PHONES } } }
  );
};

/** Takes one phone away from a person (`only`), or every phone but one (`except`). */
export const forgetPhone = async (userId, { only, except }) => {
  const endpoint = only || { $ne: except || '' };
  await User.updateOne({ _id: userId, 'pushSubscription.endpoint': endpoint }, { $unset: { pushSubscription: 1 } });
  await User.updateOne({ _id: userId }, { $pull: { pushSubscriptions: { endpoint } } });
};

/** Sends to every phone of a person. True when at least one push service took it. */
export const pushToPerson = async (person, payload) => {
  const sent = await Promise.all(getPushAddresses(person).map((address) => sendPushNotification(address, payload)));
  return sent.includes(true);
};

/**
 * Sends a Web Push browser notification to a given subscription.
 *
 * @param {Object} subscription - Web push subscription object { endpoint, keys: { auth, p256dh } }
 * @param {Object} payload - Notification payload { title, body, icon, data }
 * @returns {Promise<boolean>}
 */
export const sendPushNotification = async (subscription, payload = {}) => {
  if (!subscription || !subscription.endpoint) {
    return false;
  }

  if (!isConfigured && process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
    try {
      webpush.setVapidDetails(
        process.env.VAPID_SUBJECT || 'mailto:admin@pathprohori.com',
        process.env.VAPID_PUBLIC_KEY,
        process.env.VAPID_PRIVATE_KEY
      );
      isConfigured = true;
    } catch (e) {}
  }

  try {
    const targetUrl = payload.url || (payload.data && payload.data.url) || '/notifications';
    const payloadString = typeof payload === 'string' ? payload : JSON.stringify({
      title: payload.title || 'Path Prohori',
      body: payload.body || 'নতুন সতর্কতা আছে। New alert, tap to see it.',
      icon: payload.icon || '/logo.png',
      badge: payload.badge || '/logo.png',
      tag: payload.tag || `emergency-alert-${Date.now()}`,
      renotify: true,
      requireInteraction: true,
      vibrate: [300, 100, 300, 100, 300],
      url: targetUrl,
      data: { url: targetUrl, ...(payload.data || {}) },
    });

    await webpush.sendNotification(subscription, payloadString);
    console.log('🔔 Web Push Notification sent to endpoint:', subscription.endpoint.slice(0, 30) + '...');
    return true;
  } catch (error) {
    if (error.statusCode === 410 || error.statusCode === 404) {
      console.warn('⚠️ [Web Push] This address no longer works, so it is removed.');
      await forgetPushAddress(subscription.endpoint).catch((err) => console.warn('[Web Push] Not removed:', err.message));
    } else {
      console.warn('⚠️ [Web Push Error]:', error.message);
    }
    return false;
  }
};

export default {
  sendPushNotification,
};
