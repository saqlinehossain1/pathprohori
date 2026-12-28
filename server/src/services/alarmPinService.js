import { User } from '../models/User.js';

// Works only until the person saves a PIN of their own.
const DEFAULT_NORMAL_PIN = '1234';
const DEFAULT_DURESS_PIN = '9999';

// Says nothing about which PINs exist: whoever is holding the phone can read this.
export const INCORRECT_PIN_MESSAGE = 'Incorrect PIN. Please try again.';

/**
 * Classifies an entered PIN as 'NORMAL', 'DURESS' or null (wrong or missing).
 * `user` must be loaded with .select('+normalPin +fakePin').
 */
export const checkAlarmPin = async (user, enteredPin) => {
  const pin = String(enteredPin ?? '').trim();
  if (!user || !/^\d{4}$/.test(pin)) return null;

  // Always run both hash checks, so a duress PIN does not take visibly longer.
  const [matchesNormal, matchesFake] = await Promise.all([
    user.matchNormalPin(pin),
    user.matchFakePin(pin),
  ]);

  if (matchesNormal) return 'NORMAL';
  if (matchesFake) return 'DURESS';
  // The Profile page stores its duress PIN in this older field.
  if (pin === String(user.duressPin || DEFAULT_DURESS_PIN).trim()) return 'DURESS';
  if (!user.normalPin && pin === String(user.safetyPin || DEFAULT_NORMAL_PIN).trim()) return 'NORMAL';
  return null;
};

/**
 * True if saving these PINs would make the duress PIN the same as the normal one,
 * which would turn a duress entry into a real cancellation.
 * `user` must be loaded with .select('+normalPin +fakePin') and not yet modified.
 */
export const pinsWouldClash = async (user, { normalPin, fakePin, duressPin }) => {
  const isNormal = async (pin) => {
    if (normalPin) return pin === normalPin;
    if (user.normalPin) return user.matchNormalPin(pin);
    return pin === String(user.safetyPin || DEFAULT_NORMAL_PIN).trim();
  };

  if (fakePin && (await isNormal(fakePin))) return true;

  const currentDuress = String(user.duressPin || DEFAULT_DURESS_PIN).trim();
  // Profile sends duressPin with every save, so only check it when it changes.
  if (duressPin && duressPin !== currentDuress && (await isNormal(duressPin))) return true;

  if (normalPin) {
    if (!fakePin && (await user.matchFakePin(normalPin))) return true;
    const nextDuress = duressPin || currentDuress;
    if (nextDuress !== DEFAULT_DURESS_PIN && nextDuress === normalPin) return true;
  }
  return false;
};

export const loadUserWithPins = (userId) => User.findById(userId).select('+normalPin +fakePin');
