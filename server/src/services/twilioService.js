import twilio from 'twilio';
import dotenv from 'dotenv';
import { describeRide, formatDhakaTime, getAlarmWords, isForced, mapLink } from './alarmWords.js';

dotenv.config();

/**
 * Validates whether an API key/token is non-empty, not a placeholder, and sufficiently long.
 */
const isValidKey = (key) =>
  typeof key === 'string' &&
  key.trim().length > 10 &&
  !key.includes('YOUR_TWILIO') &&
  !key.includes('your_twilio');

/**
 * Creates or retrieves the cached Twilio Client instance.
 * Configured dynamically from environment variables:
 * - TWILIO_ACCOUNT_SID
 * - TWILIO_AUTH_TOKEN
 * - TWILIO_PHONE_NUMBER
 */
const getTwilioClient = () => {
  dotenv.config();
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const apiKeySid = process.env.TWILIO_API_KEY_SID || process.env.TWILIO_API_KEY;
  const apiSecret = process.env.TWILIO_API_SECRET;
  const fromPhone = process.env.TWILIO_PHONE_NUMBER || '+17372212163';

  let client = null;

  try {
    if (isValidKey(accountSid) && isValidKey(authToken)) {
      client = twilio(accountSid, authToken);
    } else if (isValidKey(apiKeySid) && isValidKey(apiSecret) && isValidKey(accountSid)) {
      client = twilio(apiKeySid, apiSecret, { accountSid });
    }
  } catch (err) {
    console.warn('⚠️ [Twilio] Initialization Warning:', err.message);
  }

  return { client, fromPhone };
};

/**
 * Formats a phone number to standard international E.164 format.
 * (e.g. "01712345678" -> "+8801712345678")
 */
export const formatPhoneNumber = (phone) => {
  if (!phone || typeof phone !== 'string') return '';
  const cleaned = phone.replace(/[\s\-()]/g, '');
  if (cleaned.startsWith('+')) return cleaned;
  if (cleaned.startsWith('880')) return `+${cleaned}`;
  if (cleaned.startsWith('01')) return `+88${cleaned}`;
  return cleaned.startsWith('+') ? cleaned : `+88${cleaned}`;
};

/** The live page has the map. Without one, the map link of the place itself is sent. */
export const buildEmergencySMSBody = ({ userName, userPhone, alertType, activationTime, location = {}, trip, trackingUrl }) => {
  const { title, happened, todo } = getAlarmWords(alertType, userName);
  const phone = userPhone && !isForced(alertType) ? ` ${userPhone}` : '';
  const map = mapLink(location);
  return [
    [`${title.bn}!`, happened?.bn, todo.bn].filter(Boolean).join(' ') + phone,
    [`${title.en}.`, happened?.en, todo.en].filter(Boolean).join(' '),
    [location.address, formatDhakaTime(activationTime, false)].filter(Boolean).join(', '),
    describeRide(trip),
    trackingUrl ? `Live: ${trackingUrl}` : map && `Map: ${map}`,
    !isForced(alertType) && 'সাড়া না পেলে 999',
  ]
    .filter(Boolean)
    .join('\n');
};

/** Resolves to true only when Twilio accepted the message. */
export const sendEmergencySMS = async ({ toPhoneNumber, ...alarm }) => {
  if (!toPhoneNumber) return false;
  const messageBody = buildEmergencySMSBody(alarm);
  const targetNumber = formatPhoneNumber(toPhoneNumber);
  const { client, fromPhone } = getTwilioClient();

  sendEmergencyWhatsApp(targetNumber, messageBody).catch((error) => console.warn('[WhatsApp] Not sent:', error.message));

  if (client) {
    try {
      const message = await client.messages.create({
        body: messageBody,
        from: fromPhone,
        to: targetNumber,
      });
      console.log(`[SMS] Sent: ${message.sid}`);
      return true;
    } catch (err) {
      console.warn('[SMS] Not sent:', err.code || '', err.message);
    }
  }

  if (!client) console.warn('[SMS] Not sent: Twilio is not set up.');
  // Nothing was sent, so callers must not count it as delivered.
  return false;
};

/** Sends the same words on WhatsApp too, but only from a number of our own. */
const sendEmergencyWhatsApp = async (targetNumber, messageBody) => {
  const from = process.env.TWILIO_WHATSAPP_NUMBER;
  const { client } = getTwilioClient();
  if (!from || !client) return;
  await client.messages.create({ body: messageBody, from: `whatsapp:${from}`, to: `whatsapp:${targetNumber}` });
};

// Inside the call's XML these signs would break the message.
const plain = (value) => String(value || '').replace(/[<>&'"]/g, '');

/** English only: Twilio's standard voice cannot read Bangla. */
export const buildEmergencyVoiceTwiML = ({ userName, alertType, location = {} }) => {
  // A name in Bangla letters would be skipped, so the call says "someone you watch over".
  const name = /[a-z]/i.test(userName || '') ? userName : '';
  const { title, happened, todo } = getAlarmWords(alertType, name);
  const place = location.source === 'NONE' ? 'Their location is not available.' : location.address && `Near ${location.address}.`;
  const words = plain(['This is an alarm from Path Prohori.', `${title.en}.`, happened?.en, todo.en, place].filter(Boolean).join(' '));
  return `<Response><Pause length="1"/><Say voice="alice" language="en-US">${words}</Say><Pause length="2"/><Say voice="alice" language="en-US">Again: ${words}</Say></Response>`;
};

/** Resolves to true only when Twilio started the call. */
export const makeEmergencyCall = async ({ guardianPhone, ...alarm }) => {
  if (!guardianPhone) return false;
  const { client, fromPhone } = getTwilioClient();
  if (!client) {
    console.warn('[Call] Not started: Twilio is not set up.');
    return false;
  }
  try {
    const call = await client.calls.create({ twiml: buildEmergencyVoiceTwiML(alarm), to: formatPhoneNumber(guardianPhone), from: fromPhone });
    console.log(`[Call] Started: ${call.sid}`);
    return true;
  } catch (err) {
    console.warn('[Call] Not started:', err.code || '', err.message);
    return false;
  }
};
