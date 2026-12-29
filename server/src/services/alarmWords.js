// Every word a guardian reads in an SMS, email or push, or hears in a call. Bangla first, then English.
// Say what really happened: most alarms here were not pressed by the person.
const CALL = { bn: 'এখনই কল করুন।', en: 'Call now.' };
// A call would ring beside whoever forced them.
const DO_NOT_CALL = { bn: 'তাঁকে কল করবেন না। 999-এ কল করুন।', en: 'Do not call them. Call 999.' };
const check = (name) => ({ bn: `${name}-এর খোঁজ নিন`, en: `Check on ${name}` });

const WORDS = {
  PANIC: (name) => ({
    title: { bn: `${name} বিপদে`, en: `${name} needs help` },
    todo: CALL,
  }),
  SILENT_DURESS: (name) => ({
    title: { bn: `${name} হয়তো বিপদে`, en: `${name} may be in danger` },
    happened: { bn: 'কেউ হয়তো জোর করে অ্যালার্ম বন্ধ করিয়েছে।', en: 'Someone may have made them turn the alarm off.' },
    todo: DO_NOT_CALL,
  }),
  ROUTE_DEVIATION: (name) => ({
    title: check(name),
    happened: {
      bn: `${name} ঠিক করা পথ ছেড়ে গেছেন, আর অ্যাপের প্রশ্নের উত্তর দেননি।`,
      en: `${name} left the planned route and did not answer the safety check.`,
    },
    todo: CALL,
  }),
  UNEXPECTED_STOP: (name) => ({
    title: check(name),
    happened: {
      bn: `${name} অনেকক্ষণ থেমে আছেন, আর অ্যাপের প্রশ্নের উত্তর দেননি।`,
      en: `${name} stopped for a long time and did not answer the safety check.`,
    },
    todo: CALL,
  }),
  BATTERY_CRITICAL: (name) => ({
    title: { bn: `${name}-এর ফোনের চার্জ প্রায় শেষ`, en: `${name}'s phone is almost empty` },
    happened: {
      bn: 'ফোন বন্ধ হলে লোকেশন আর আসবে না।',
      en: 'The location will stop when it switches off.',
    },
    todo: CALL,
  }),
};

export const isForced = (alertType) => alertType === 'SILENT_DURESS';

/** { title, happened, todo }, each { bn, en }. An unknown kind of alarm is told as the strongest one. */
export const getAlarmWords = (alertType, name) => (WORDS[alertType] || WORDS.PANIC)(name || 'Someone you watch over');

/** The server's own clock is not in Dhaka. */
export const formatDhakaTime = (date, withDay = true) =>
  new Date(date || Date.now()).toLocaleString('en-US', {
    timeZone: 'Asia/Dhaka',
    ...(withDay && { day: 'numeric', month: 'short' }),
    hour: 'numeric',
    minute: '2-digit',
  });

export const describeRide = (trip) =>
  trip
    ? [trip.vehicleType, trip.numberPlate].filter(Boolean).join(', ') + (trip.destination ? ` → ${trip.destination}` : '')
    : '';

export const mapLink = ({ latitude, longitude } = {}) =>
  Number.isFinite(latitude) && Number.isFinite(longitude) ? `https://maps.google.com/?q=${latitude.toFixed(5)},${longitude.toFixed(5)}` : '';

/** The two lines of an alarm's push. */
export const getPushWords = (alertType, name, address) => {
  const { title, happened, todo } = getAlarmWords(alertType, name);
  return {
    title: `${title.bn} · ${title.en}`,
    body: [happened?.bn, todo.bn, 'চাপলে ম্যাপ খুলবে।', address].filter(Boolean).join(' '),
  };
};
