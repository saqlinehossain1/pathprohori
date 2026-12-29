import { User } from '../models/User.js';

// Each kind of secret has its own count, saved with the person, so a restart or a second phone does not clear it.
const FIELDS = {
  pin: ['pinTries', 'pinBlockedUntil'],
  password: ['passwordTries', 'passwordBlockedUntil'],
};
const FREE_TRIES = 5;
const FIRST_WAIT_S = 30;
const LONGEST_WAIT_S = 15 * 60;
const waitAfter = (tries) => (tries < FREE_TRIES ? 0 : Math.min(LONGEST_WAIT_S, FIRST_WAIT_S * 2 ** (tries - FREE_TRIES)));

/**
 * Counts a try before the secret is checked, so guesses sent at the same moment are all counted.
 * Returns 0 if the try may go on, or the seconds to wait.
 */
export const startTry = async (userId, kind) => {
  const [triesField, blockedField] = FIELDS[kind];
  for (let round = 0; round < 10; round += 1) {
    const user = await User.findById(userId).select(`+${triesField} +${blockedField}`);
    const wait = Math.ceil(((user?.[blockedField]?.getTime() || 0) - Date.now()) / 1000);
    if (wait > 0) return wait;

    const before = user?.[triesField] || 0;
    const tries = before + 1;
    // Saved only if nobody else counted a try in the meantime. Otherwise look again.
    const { matchedCount } = await User.updateOne(
      { _id: userId, [triesField]: before || { $in: [null, 0] } },
      { $set: { [triesField]: tries, [blockedField]: new Date(Date.now() + waitAfter(tries) * 1000) } }
    );
    if (matchedCount) return 0;
  }
  return 1;
};

/** The secret was right: the count starts again. */
export const clearTries = (userId, kind) =>
  User.updateOne({ _id: userId }, { $unset: Object.fromEntries(FIELDS[kind].map((field) => [field, 1])) });

export const TOO_MANY_TRIES_MESSAGE = 'Too many wrong tries. Wait a moment, then try again.';
