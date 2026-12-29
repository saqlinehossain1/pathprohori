import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { clearTries, startTry, TOO_MANY_TRIES_MESSAGE } from './tryLimit.js';

// Older accounts were given these two without choosing them. They open nothing now.
const OLD_DEFAULTS = { safetyPin: '1234', duressPin: '9999' };
const PIN_FIELDS = '+normalPin +fakePin +safetyPin +duressPin';
// Compared when a person has no such PIN, so the answer takes equally long.
const NO_MATCH_HASH = bcrypt.hashSync('no PIN', 10);

const isHash = (value) => /^\$2[aby]\$/.test(value);
const matches = (pin, saved) => (isHash(saved) ? bcrypt.compare(pin, saved) : pin === saved);
const oldPin = (user, field) => (user[field] && user[field].trim() !== OLD_DEFAULTS[field] ? user[field].trim() : undefined);

/** The PIN that ends an alarm. An old saved value counts until movePins.js has moved it. */
const normalPinOf = (user) => user?.normalPin || (user && oldPin(user, 'safetyPin'));
/** One silent PIN, or two for a person who had set one in both old places. */
const silentPinsOf = (user) => [user.fakePin, oldPin(user, 'duressPin')].filter(Boolean);

export const loadUserWithPins = (userId) => User.findById(userId).select(PIN_FIELDS);
export const hasOwnPin = (user) => Boolean(normalPinOf(user));
export const NO_PIN_REPLY = { code: 'NO_PIN', message: 'Set your alarm PIN first.' };

const checkPin = async (user, pin) => {
  const silent = silentPinsOf(user);
  // All of them every time, so the silent PIN takes no longer than the real one.
  const [isNormal, ...isSilent] = await Promise.all(
    [normalPinOf(user), silent[0], ...silent.slice(1)].map((saved) => matches(pin, saved || NO_MATCH_HASH))
  );
  if (isNormal) return 'NORMAL';
  return isSilent.some(Boolean) ? 'DURESS' : null;
};

// Both PINs do different work, so an accepted PIN is answered after a fixed time.
export const pinReply = { ms: 1200 };

/**
 * Checks the PIN that a person typed to end an alarm or a ride.
 * Accepted: { result: 'NORMAL' | 'DURESS', user, settle }. Await settle() right before the reply.
 * Otherwise: { refusal: { status, body } }, which is the same whichever PIN was close.
 */
export const enterPin = async (userId, enteredPin) => {
  const settled = new Promise((done) => setTimeout(done, pinReply.ms));
  const refuse = (status, body) => ({ refusal: { status, body } });
  const pin = String(enteredPin ?? '').trim();
  const user = await loadUserWithPins(userId);

  if (!user || (!hasOwnPin(user) && !silentPinsOf(user).length)) return refuse(409, NO_PIN_REPLY);
  const wrong = { message: 'Incorrect PIN. Please try again.' };
  if (!/^\d{4}$/.test(pin)) return refuse(400, wrong);

  const retryAfter = await startTry(userId, 'pin');
  if (retryAfter) return refuse(429, { message: TOO_MANY_TRIES_MESSAGE, retryAfter });

  const result = await checkPin(user, pin);
  if (!result) return hasOwnPin(user) ? refuse(400, wrong) : refuse(409, NO_PIN_REPLY);
  await clearTries(userId, 'pin');
  return { result, user, settle: () => settled };
};

/**
 * Puts new PINs on the user, who must be loaded with loadUserWithPins and has given the account password.
 * Returns what is wrong, or an empty string. The model hashes them when it saves.
 */
export const setPins = async (user, { normalPin, fakePin }) => {
  for (const pin of [normalPin, fakePin]) if (pin && !(typeof pin === 'string' && /^\d{4}$/.test(pin))) return 'A PIN has 4 numbers.';

  // The same PIN twice would turn a call for help into a real "I am safe".
  const nextNormal = normalPin || normalPinOf(user);
  const nextSilent = fakePin ? [fakePin] : silentPinsOf(user);
  if (fakePin && !nextNormal) return 'Set your alarm PIN first.';
  if (normalPin && (await Promise.all(nextSilent.map((saved) => matches(normalPin, saved)))).some(Boolean)) return 'Choose a different PIN.';
  if (fakePin && (await matches(fakePin, nextNormal))) return 'Choose a different PIN.';

  if (normalPin) user.set({ normalPin, safetyPin: undefined });
  if (fakePin) user.set({ fakePin, duressPin: undefined });
  return '';
};

/**
 * What to save so that no PIN of this person is readable, or null if there is nothing to do.
 * Every PIN they chose keeps working. The old defaults are dropped.
 */
export const movedPins = async (user) => {
  const old = Object.keys(OLD_DEFAULTS).filter((field) => user[field] && !isHash(user[field]));
  if (!old.length) return null;
  const change = Object.fromEntries(old.map((field) => [field, undefined]));
  const [normal, silent] = [oldPin(user, 'safetyPin'), oldPin(user, 'duressPin')];
  if (old.includes('safetyPin') && normal && !user.normalPin) change.normalPin = await bcrypt.hash(normal, 10);
  if (old.includes('duressPin') && silent) change[user.fakePin ? 'duressPin' : 'fakePin'] = await bcrypt.hash(silent, 10);
  return change;
};
