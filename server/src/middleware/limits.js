import { TOO_MANY_TRIES_MESSAGE } from '../services/tryLimit.js';

const MINUTE = 60 * 1000;

/** On Render every request comes through Cloudflare, which writes the real address here itself. */
const addressOf = (req) => (process.env.RENDER && req.headers['cf-connecting-ip']) || req.socket?.remoteAddress || 'unknown';
const byPerson = (req) => String(req.user?._id || addressOf(req));

/**
 * Allows `max` requests per `minutes` for each key. Counted in memory, so a restart starts again.
 * A whole neighbourhood can share one address on mobile data, so limits by address are high.
 */
export const limit = ({ max, minutes, keyOf = byPerson, message = 'Too many requests. Wait a moment, then try again.' }) => {
  const counts = new Map();
  return (req, res, next) => {
    const now = Date.now();
    if (counts.size > 5000) for (const [key, { ends }] of counts) if (ends <= now) counts.delete(key);
    const key = keyOf(req);
    let count = counts.get(key);
    if (!count || count.ends <= now) {
      count = { used: 0, ends: now + minutes * MINUTE };
      counts.set(key, count);
    }
    count.used += 1;
    if (count.used <= max) return next();
    const retryAfter = Math.ceil((count.ends - now) / 1000);
    res.set?.('Retry-After', String(retryAfter));
    return res.status(429).json({ message, retryAfter });
  };
};

const emailOf = (req) => (typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '');

export const signInLimits = [
  limit({ max: 10, minutes: 10, keyOf: (req) => `${addressOf(req)} ${emailOf(req)}`, message: TOO_MANY_TRIES_MESSAGE }),
  limit({ max: 200, minutes: 10, keyOf: addressOf, message: TOO_MANY_TRIES_MESSAGE }),
];
export const signUpLimit = limit({ max: 30, minutes: 60, keyOf: addressOf });
export const searchLimit = limit({ max: 20, minutes: 10 });
export const guardianRequestLimit = limit({ max: 10, minutes: 60 });
export const guardianLinkLimit = limit({ max: 60, minutes: 1, keyOf: addressOf });
export const uploadLimit = limit({ max: 30, minutes: 10 });
export const assistantLimit = limit({ max: 15, minutes: 1 });
export const placeLimit = limit({ max: 60, minutes: 1 });
// One press sends at most three requests. Nobody in danger reaches this, only a program does.
export const sosLimit = limit({ max: 60, minutes: 1, message: 'Your alarm was already sent many times. Call 999 if you are in danger.' });
