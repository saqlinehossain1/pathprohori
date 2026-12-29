// Preview only: made-up people. Nothing is saved, and nothing listens.
export const VERSIONS = { a: 'A: What is left', b: 'B: My card', c: 'C: The way help goes' };
export const PAGES = { profile: 'Profile', voice: 'Voice settings' };
export const STATES = {
  missing: 'Two things left', ready: 'All set up', new: 'New person', blocked: 'Mic blocked', nomic: 'Browser cannot listen', long: 'Long names', operator: 'Operator',
};

const FACE = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#ffd9c2"/><circle cx="32" cy="26" r="12" fill="#7a3b2e"/><path d="M10 64c2-16 12-22 22-22s20 6 22 22z" fill="#1d4fd8"/></svg>')}`;
const MA = { id: 'g1', name: 'Ma', relation: 'Family', phone: '01700000001' };
const RAFI = { id: 'g2', name: 'Rafi Islam', relation: 'Friend', phone: '01700000002', photo: FACE };
const ME = { name: 'Nadia Islam', phone: '01700000000', email: 'nadia@example.com', photo: FACE };
export const FOUND = [
  { id: 'g3', name: 'Sadia Rahman', email: 'sadia@example.com', phone: '01700000003' },
  { id: 'g4', name: 'Sadia Karim', email: 'sadia.k@example.com', phone: '' },
];
const READY = { me: ME, guardians: [MA, RAFI], hasPhrase: true, hasPin: true, mic: 'allowed', location: 'allowed' };

export const getSetup = (state) => ({
  missing: { ...READY, hasPhrase: false, hasPin: false },
  new: { me: { ...ME, photo: '', phone: '' }, guardians: [], hasPhrase: false, hasPin: false, mic: 'ask', location: 'ask' },
  blocked: { ...READY, mic: 'blocked' },
  nomic: { ...READY, mic: 'none' },
  long: {
    ...READY, me: { ...ME, name: 'মোহাম্মদ আব্দুল্লাহ আল মামুন চৌধুরী', email: 'mohammad.abdullah.al.mamun.chowdhury@example.com' },
    guardians: [{ ...MA, name: 'Mosammat Rokeya Begum Chowdhury' }, { ...RAFI, name: 'আব্দুল্লাহ আল মামুন', phone: '' }, { id: 'g5', name: 'Wahiduzzaman Khandaker', relation: 'Emergency Contact', phone: '01700000005' }],
  },
}[state] || READY);

/** The five things an alarm needs. Each says what is true now, and the button that fixes it. */
export const getChecks = ({ guardians, hasPhrase, hasPin, mic, location }) => [
  { key: 'guardians', done: guardians.length > 0, title: guardians.length ? 'Guardians' : 'No guardian yet', detail: guardians.length ? `${guardians.length} of 3` : 'Nobody you know gets your alarm', action: 'Add a guardian', panel: 'add' },
  { key: 'phrase', done: hasPhrase, title: hasPhrase ? 'Voice phrase' : 'No phrase of your own', detail: hasPhrase ? 'Your own, and hidden' : 'Everyone starts with the same one', action: 'Choose your phrase', panel: 'phrase' },
  { key: 'pin', done: hasPin, title: hasPin ? 'Alarm PIN' : 'No alarm PIN yet', detail: hasPin ? 'Set. It turns your alarm off' : 'You turn your alarm off with it', action: 'Set your PIN', panel: 'pin' },
  {
    key: 'mic', done: mic === 'allowed', panel: 'mic', action: { ask: 'Allow the microphone', blocked: 'Unblock the microphone' }[mic] || 'See what to do',
    title: { allowed: 'Microphone', ask: 'Microphone not allowed yet', blocked: 'Microphone blocked', none: 'This browser cannot listen' }[mic],
    detail: { allowed: 'Allowed. Listens while the app is open', ask: 'Your phrase only works with it', blocked: 'Your phrase does not work now', none: 'Your phrase does not work here. SOS does' }[mic],
  },
  { key: 'location', done: location === 'allowed', panel: 'location', action: 'Allow location', title: location === 'allowed' ? 'Location' : 'Location not allowed yet', detail: location === 'allowed' ? 'Allowed. Your alarm says where you are' : 'Your alarm cannot say where you are' },
];
