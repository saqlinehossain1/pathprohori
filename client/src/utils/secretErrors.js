import { CONNECTION_MESSAGES, getFailureKind } from './requestError';

/** "in 30 seconds" or "in 2 minutes", from the wait the server gives after too many wrong tries. */
const waitText = (seconds) => {
  if (!seconds) return 'in a moment';
  const [count, unit] = seconds < 60 ? [seconds, 'second'] : [Math.ceil(seconds / 60), 'minute'];
  return `in ${count} ${unit}${count === 1 ? '' : 's'}`;
};

export const tooManyTries = (error) =>
  error?.response?.status === 429 ? `Too many wrong tries. Try again ${waitText(error.response.data?.retryAfter)}.` : '';

export const isPinMissing = (error) => error?.response?.data?.code === 'NO_PIN';

/** Why the PIN did not end the alarm. The same words whichever PIN was close. */
export const explainAlarmPin = (error) => {
  if (!error?.response) return 'No connection. The alarm is still on. Try again.';
  if (error.response.status === 400) return 'Wrong PIN. The alarm is still on.';
  if (error.response.status === 401) return 'Your sign-in has ended, and the alarm is still on. Load the page again and sign in, then type your PIN.';
  const wait = tooManyTries(error);
  return wait ? `${wait} The alarm is still on.` : 'Could not check the PIN. The alarm is still on. Try again.';
};

/** Why the PIN did not finish the ride. */
export const explainRidePin = (error) => {
  if (error?.response?.status === 400) return 'Wrong PIN. Try again.';
  return tooManyTries(error) || CONNECTION_MESSAGES[getFailureKind(error)] || 'Could not check the PIN. Try again.';
};

/** Why a new PIN or phrase was not saved. */
export const explainSecret = (error) =>
  CONNECTION_MESSAGES[getFailureKind(error)] ||
  tooManyTries(error) ||
  (error.response.status === 403 ? 'This is not your account password.' : error.response.data?.message || 'This was not saved. Try again.');
