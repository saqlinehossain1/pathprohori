// Every account once started with this phrase, so many people know it. It counts as no phrase.
const DEFAULT_PHRASE = 'lavender moonlight';
const words = (phrase) => phrase.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);

/** Listening is set to English and drops every other letter, so a phrase in Bangla would never be heard. */
const canBeHeard = (phrase) => !/[^\x20-\x7e]/.test(phrase) && /[a-z]{2}/i.test(phrase);
const isDefault = (phrase) => words(phrase).join(' ') === DEFAULT_PHRASE;

/** The person's own phrase, or an empty string: then the voice alarm is off. */
export const ownPhrase = (user) => (user?.emergencyPhrase && !isDefault(user.emergencyPhrase) ? user.emergencyPhrase : '');

/** Why a new phrase would not work, or an empty string. */
export const getPhraseProblem = (phrase) => {
  if (phrase.trim() && !canBeHeard(phrase)) return 'Use English letters. The app cannot hear Bangla yet.';
  if (words(phrase).length < 2) return 'Use two words or more, so it does not start by accident.';
  if (isDefault(phrase)) return 'Too many people know this one. Choose your own.';
  return '';
};

const phraseCheck = (phrase) => {
  if (!phrase || isDefault(phrase)) return { title: 'No phrase of your own', detail: 'The voice alarm is off until you choose one', action: 'Choose your phrase' };
  if (!canBeHeard(phrase)) return { title: 'Your phrase cannot be heard', detail: 'It needs English letters', action: 'Change your phrase' };
  return { done: true, title: 'Voice phrase', detail: 'Your own, and hidden' };
};

const MIC = {
  allowed: { done: true, title: 'Microphone', detail: 'Allowed. Listens while the app is open' },
  off: { title: 'Voice listening is off', detail: 'Your phrase does not work now', action: 'Turn listening on' },
  ask: { title: 'Microphone not allowed yet', detail: 'Your phrase only works with it', action: 'Allow the microphone' },
  blocked: { title: 'Microphone blocked', detail: 'Your phrase does not work now', action: 'Unblock the microphone' },
  none: { title: 'This browser cannot listen', detail: 'Your phrase does not work here', action: 'See what to do' },
};
const PLACE = {
  allowed: { done: true, title: 'Location', detail: 'Allowed. Your alarm says where you are' },
  ask: { title: 'Location not allowed yet', detail: 'Your alarm cannot say where you are', action: 'Allow location' },
  blocked: { title: 'Location blocked', detail: 'Your alarm cannot say where you are', action: 'Unblock location' },
};

/** What an alarm needs from this person and this phone. panel: the form that changes it. */
export const getChecks = ({ user, mic, place }) => [
  { key: 'phrase', panel: 'phrase', ...phraseCheck(user.emergencyPhrase) },
  {
    key: 'pin',
    panel: 'pin',
    ...(user.hasNormalPin
      ? { done: true, title: 'Alarm PIN', detail: 'Your own. It turns your alarm off' }
      : { title: 'No PIN of your own', detail: 'You need one to start a ride', action: 'Set your PIN' }),
  },
  { key: 'mic', panel: 'mic', ...MIC[mic] },
  { key: 'location', panel: 'location', ...PLACE[place] },
];
