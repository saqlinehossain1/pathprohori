// Preview only: sample answers in place of the real API. Changes last until the page reloads.
import API from '../../src/api/axiosConfig';
import { socket } from '../../src/services/socket';
import { state } from './fakes';

const ago = (minutes) => new Date(Date.now() - minutes * 60000).toISOString();
const isOperator = state === 'operator';

const person = (id, name, role = 'commuter') => ({ _id: id, name, role, avatarUrl: '' });
const said = (id, author, text, minutes, more = {}) => ({ _id: id, author, authorName: author?.name, text, createdAt: ago(minutes), isEdited: false, ...more });
const talk = () => [
  ...(state === 'long' ? [said('c9', person('u9', 'মোহাম্মদ আব্দুল্লাহ আল মামুন চৌধুরী বীর বিক্রম'), 'আমি প্রতিদিন রাতে এই পথে যাই। গতকালও দেখেছি কয়েকজন দাঁড়িয়ে ছিল।\nhttps://example.com/averyveryveryveryveryverylongaddresswithoutanyspaces/andmore/andmore', 1, { likes: Array.from({ length: 1284 }, (_, i) => `u${i}`), dislikes: [], replies: Array.from({ length: 9 }, (_, i) => said(`l${i}`, person('u4', 'Rafi'), `Reply ${i}`, 9 - i)) }), ...Array.from({ length: 30 }, (_, i) => said(`m${i}`, null, `Comment ${i}`, 60 + i, { authorName: '' }))] : []),
  said('c1', person('u3', 'Sadia Rahman', 'guardian'), 'They were there again at nine. Take the road by the park.', 12, { likes: ['u1', 'u2', 'u4'], dislikes: [], imageUrl: '/brand/mark.webp', replies: [said('r1', person('u1', 'Tanvir Ahmed'), 'Thank you. I told the police box.', 8), said('r2', person('me', 'Nadia Islam'), 'I went that way. It is lit.', 3)] }),
  said('c2', person('me', 'Nadia Islam'), 'I saw two of them near the stairs.', 40, { likes: [], dislikes: [], replies: [], isEdited: true }),
];
const danger = (id, title, [lat, lng], minutes, votes, more = {}) => ({
  _id: id, title, category: title, description: 'Sample report. Nobody sent this.', location: { type: 'Point', coordinates: [lng, lat] },
  locationName: 'Farmgate', severity: 'Med Severity', createdAt: ago(minutes), expiresAt: ago(-600), upvotes: Array.from({ length: votes }, (_, i) => `u${i}`),
  downvotes: [], comments: [], isVerified: false, reportedBy: { _id: 'u1', name: 'Tanvir Ahmed' }, ...more,
});
const incidents = state === 'new' ? [] : [
  danger('i1', 'Snatching', [23.7551, 90.3921], 130, 11),
  danger('i2', 'Street lights out', [23.7611, 90.3872], 20, 4),
  danger('i3', 'Road blocked', [23.7545, 90.3851], 1500, 0),
  danger('i4', 'Men stopping women at the footbridge', [23.7455, 90.3945], 55, 11, { severity: 'High Alert', isVerified: true, imageUrl: '/brand/mark.webp', comments: talk() }),
  danger('i5', 'Flooded road', [23.7321, 90.3821], 12, 1, { severity: 'Low Severity', reportedBy: { _id: 'me', name: 'Nadia Islam' }, upvotes: ['me'] }),
  danger('i6', 'Pothole', [23.8223, 90.3654], 300, 2),
  ...(state === 'long' ? [
    danger('i7', 'রাত দশটার পর ফুটওভার ব্রিজের নিচে কয়েকজন দাঁড়িয়ে থাকে আর মেয়েদের পিছু নেয়', [23.7588, 90.3895], 1, 1284, { severity: 'High Alert', locationName: 'বীর উত্তম কাজী নজরুল ইসলাম এভিনিউ, কারওয়ান বাজার মেট্রো স্টেশন', description: 'https://example.com/averyveryveryveryveryverylongaddresswithoutanyspaces/andmore/andmore' }),
    ...Array.from({ length: 60 }, (_, i) => danger(`m${i}`, `Sample ${i}`, [23.7 - i / 100, 90.39], i * 90, i)),
  ] : []),
];
const findDanger = (id) => { const found = incidents.find((item) => item._id === id); if (!found) throw [404, 'Incident not found']; return found; };
const findSaid = (id, c) => { const found = findDanger(id).comments.find((item) => item._id === c); if (!found) throw [404, 'Comment not found']; return found; };
const changing = () => { if (state === 'fail') throw [503, 'Sample failure']; };

// A drawing, not a real person. 'off' has no photo and 'late' has one that does not load.
const FACE = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='48' height='72' viewBox='0 0 48 72'%3E%3Cpath fill='%23f3c9a5' d='M0 0h48v72H0z'/%3E%3Ccircle cx='24' cy='20' r='9' fill='%236b3f2a'/%3E%3Cpath d='M6 48c2-14 34-14 36 0z' fill='%23314a8c'/%3E%3C/svg%3E";
const user = {
  avatarUrl: { off: '', new: '', late: '/missing.png' }[state] ?? FACE,
  _id: 'me', name: 'Nadia Islam', email: 'nadia@example.com', phone: '01700000000', role: isOperator ? 'operator' : 'commuter', emergencyPhrase: { new: '', half: '', long: 'নীল ছাতা' }[state] ?? 'sample phrase', hasNormalPin: !['new', 'half', 'sosnopin'].includes(state),
  safetyStatus: state === 'unsafe' ? 'UNSAFE' : 'SAFE', safetyStatusLocation: { address: 'Farmgate, Dhaka' },
  guardians: ['new', 'asks'].includes(state) ? [] : [{ _id: 'g1', name: 'Ma', phone: '01700000001' }, { _id: 'g2', name: 'Rafi', phone: state === 'lost' ? '' : '01700000002', avatarUrl: FACE }, ...(state === 'long' ? [{ _id: 'g3', name: 'Md. Abdullah Al Mahmud Chowdhury Rahman', phone: '01700000003' }] : [])],
};

const makeTrip = (more) => ({
  _id: 't1', status: 'ACTIVE', safetyStatus: 'SAFE', vehicleType: 'CNG Auto', numberPlate: 'ঢাকা মেট্রো-থ ১৪-২৭৩৬', destination: 'ধানমন্ডি ২৭', estimatedTimeMinutes: 25,
  createdAt: ago(11), lastHeartbeatAt: ago(0.3), startCoords: { lat: 23.7583, lng: 90.3893 }, destinationCoords: { lat: 23.7555, lng: 90.3752 },
  plannedRoute: [[23.7583, 90.3893], [23.7561, 90.3853], [23.7543, 90.3797], [23.7555, 90.3752]].map(([lat, lng]) => ({ lat, lng })), ...more,
});
const RIDES = {
  ride: {}, late: { createdAt: ago(50) }, lost: { status: 'SIGNAL_LOST', lastHeartbeatAt: ago(4) },
  battery: {}, cut: {}, sos: { status: 'EMERGENCY' }, sosnopin: { status: 'EMERGENCY' }, bare: { destination: '', numberPlate: '', destinationCoords: null, plannedRoute: [], vehicleType: '' },
  long: { destination: 'Bangabandhu Sheikh Mujib Medical University Outpatient Building, Shahbagh Avenue, Dhaka', numberPlate: 'DHAKA-METRO-THA-14-2736-REPLACEMENT', estimatedTimeMinutes: 300, vehicleType: 'Uber / Pathao Car' },
  route: { safetyCheck: { active: true, reason: 'ROUTE_DEVIATION', expiresAt: ago(-0.5) } },
  check: { safetyCheck: { active: true, reason: 'UNEXPECTED_STOP', expiresAt: ago(-1.5) } },
};
let trip = RIDES[state] ? makeTrip(RIDES[state]) : null;

const history = ['new', 'fail'].includes(state) ? [] : [
  { _id: 'h1', vehicleType: 'CNG Auto', numberPlate: 'ঢাকা মেট্রো-থ ১৪-২৭৩৬', startingLocation: 'Farmgate', expiresAt: ago(-1440), destination: 'ধানমন্ডি ২৭', createdAt: ago(1460), completedAt: ago(1440), destinationCoords: { lat: 23.75, lng: 90.37 } },
  { _id: 'h2', vehicleType: 'Bus / Local Shuttle', startingLocation: 'Dhanmondi 27', expiresAt: ago(-20), destination: 'Motijheel', createdAt: ago(2045), completedAt: ago(2000), destinationCoords: { lat: 23.733, lng: 90.417 } },
];
const alert = (id, type, name, minutes, [latitude, longitude]) => ({ id, emergencyId: id, type, user: { id: `u-${id}`, name }, location: { latitude, longitude }, timestamp: ago(minutes), status: 'ACTIVE', message: 'Sample alert', title: name });

// Alerts for a guardian, in the two shapes the server sends: /emergency and /notifications.
const oid = (n) => `64f0000000000000000000${String(n).padStart(2, '0')}`;
const RUMANA = { id: 'u8', name: 'Rumana Akter', phone: '01700000009', avatarUrl: FACE };
const MAMUN = { id: 'u7', name: 'মোহাম্মদ আব্দুল্লাহ আল মামুন চৌধুরী', phone: '01700000007', avatarUrl: '' };
const alarm = (n, who, minutes, type, saying, [latitude, longitude] = [], more = {}) => ({
  id: oid(n), emergencyId: oid(n), tripId: `t${n}`, trackingToken: 'sample', type, severity: 'HIGH', title: 'Sample', message: `${who.name} ${saying}.`, user: who,
  location: latitude ? { latitude, longitude, source: 'LIVE', recordedAt: ago(minutes), address: 'Sample' } : { source: 'NONE' }, timestamp: ago(minutes), status: 'ACTIVE', read: false, ...more,
});
const CAR = 'Car (DHA-11-2345) -> Bashundhara';
const over = (minutes) => ({ status: 'RESOLVED', read: true, resolvedAt: ago(minutes) });
const PHONES = { u5: '01700000005', u8: RUMANA.phone };
const warning = (n, name, senderId, minutes, title, [latitude, longitude] = [], more = {}) => ({
  _id: oid(n), senderId, commuterName: name, type: 'WARNING', title, destination: 'Uttara', location: latitude ? { latitude, longitude } : { address: 'Location unavailable' }, createdAt: ago(minutes), isRead: false, commuterPhone: PHONES[senderId], ...more,
});
const gone = (minutes) => ({ resolvedAt: ago(minutes), isRead: true });
const alarmsOver = [alarm(31, RUMANA, 4320, 'PANIC', `confirmed safe (resolved). ${CAR}`, [23.7508, 90.3935], over(4300)), alarm(32, MAMUN, 3000, 'ROUTE_DEVIATION', `confirmed safe (resolved). CNG Auto`, [23.7778, 90.4056], over(2990))];
const warningsOver = [warning(41, 'Sadia Rahman', 'u6', 190, 'Safety zone exited: Mohakhali bus stand', [23.7778, 90.4056]), warning(42, 'Sadia Rahman', 'u6', 200, 'Safety zone entered: Mohakhali bus stand', [23.7778, 90.4056], gone(180)), warning(43, 'Rumana Akter', 'u8', 1560, '⚠️ Proximity Warning: Near Hazard (Street lights out)', [23.7583, 90.3893], gone(1500))];
const ALERTS = {
  alerts: [[alarm(1, RUMANA, 2, 'PANIC', `activated CRITICAL PANIC mode. ${CAR}`, [23.7583, 90.3893]), ...alarmsOver], [warning(11, 'Tanvir Ahmed', 'u5', 14, '⚠️ Commuter Feeling Unsafe: Tanvir Ahmed', [23.7535, 90.3735]), warning(12, 'Rumana Akter', 'u8', 6, 'Safety zone entered: Farmgate foot bridge', [23.7583, 90.3893]), ...warningsOver]],
  forced: [[alarm(1, RUMANA, 2, 'SILENT_DURESS', `entered a silent duress PIN. Contact police immediately. ${CAR}`, [23.7583, 90.3893], { severity: 'CRITICAL' }), ...alarmsOver], warningsOver],
  calm: [alarmsOver, warningsOver],
  many: [
    [alarm(2, MAMUN, 1, 'PANIC', 'activated CRITICAL PANIC mode. Uber / Pathao Car (DHAKA METRO-GA 11-2345) -> Bangabandhu Sheikh Mujib Medical University Outpatient Building, Shahbagh', [23.7508, 90.3935]), alarm(1, RUMANA, 3, 'PANIC', 'activated CRITICAL PANIC mode'), alarm(3, { id: 'u3', name: 'Nusrat' }, 25, 'UNEXPECTED_STOP', 'has been stationary unexpectedly. Bus', [23.7778, 90.4056]), ...alarmsOver],
    [warning(11, 'Tanvir Ahmed', 'u5', 14, '⚠️ Commuter Feeling Unsafe: Tanvir Ahmed'), ...[1, 2, 3, 4, 5].map((n) => warning(20 + n, MAMUN.name, 'u7', n * 9, `Safety zone entered: Mohakhali bus stand gate number ${n}`, [23.7508, 90.3935])), ...warningsOver, ...Array.from({ length: 20 }, (_, i) => warning(50 + i, 'Sadia Rahman', 'u6', 5000 + i * 400, 'Traveler marked journey unsafe', [23.77, 90.4], gone(4000)))],
  ],
};
const [alarms, warnings] = ALERTS[state === 'endfail' ? 'alerts' : state] || [[], []];

// What the server confirmed, by situation.
const DELIVERY = {
  late: { guardians: 2, sms: 2, call: 0, email: 1, push: 0 }, battery: { guardians: 2, sms: 0, call: 0, email: 0, push: 0 }, long: { guardians: 0 },
}[state] || { guardians: 2, sms: 2, call: 2, email: 2, push: 0 };

let wrongPins = 0;
let samplePin = '1234';
const checkPin = (pin) => {
  if (!user.hasNormalPin) throw [409, 'Set your alarm PIN first.', { code: 'NO_PIN' }];
  if (wrongPins >= 5) throw [429, 'Too many wrong tries.', { retryAfter: 90 }];
  if (pin !== samplePin) { wrongPins += 1; throw [400, 'Incorrect PIN. Please try again.']; }
};

// A shared link: ?p=/track/x&s=shared-<situation>. window.previewShared changes the answer while the page is open.
const SHARED_TRAIL = [[23.7583, 90.3893], [23.7553, 90.3905], [23.7508, 90.3935], [23.7462, 90.3945], [23.7383, 90.3958]];
window.previewShared = state.startsWith('shared-') ? state.slice(7) : 'live';
const shared = () => {
  const now = window.previewShared;
  if (now === 'failed') throw [503, 'Sample failure'];
  if (now === 'wrong') throw [404, 'Sample'];
  if (now === 'loading') return new Promise(() => {});
  const reason = { arrived: 'TRIP_COMPLETED', expired: 'EXPIRED', closed: 'DEACTIVATED' }[now];
  if (reason) return { valid: false, reason, trip: { _id: 't1', destination: 'Motijheel', completedAt: now === 'arrived' ? ago(12) : undefined } };
  const isLong = now === 'long';
  const age = { stale: 19, nophone: 200, unsafe: 1 }[now] ?? 0.5;
  const mode = { alarm: 'EMERGENCY', oldalarm: 'EMERGENCY', batteryalarm: 'EMERGENCY', unsafe: 'UNSAFE' }[now] || 'NORMAL';
  const old = now === 'oldalarm' ? 25 : age;
  return {
    valid: true, serverTime: ago(now === 'clock' ? 90 : 0),
    trip: {
      _id: 't1', status: mode === 'EMERGENCY' ? 'EMERGENCY' : 'ACTIVE', trackingMode: mode, isBatteryAlarm: now === 'batteryalarm', lastHeartbeatAt: ago(old + (now === 'clock' ? 90 : 0)),
      vehicleType: isLong ? 'Uber / Pathao Car' : 'CNG Auto', vehicleColor: isLong ? 'white' : 'green', numberPlate: isLong ? 'DHAKA-METRO-GA-11-2345-REPLACEMENT' : 'ঢাকা মেট্রো-থ ১৪-২৭৩৬',
      startingLocation: 'Farmgate', destination: isLong ? 'Bashundhara Residential Area, Block D, Road 11, House 402, Dhaka' : 'Motijheel', driverDescription: isLong ? '' : 'Short beard, blue shirt',
      journeyNotes: isLong ? 'Going to see a friend at the hospital, back before ten.' : '', photoUrl: isLong ? FACE : '', createdAt: ago(24),
      startCoords: { lat: 23.7583, lng: 90.3893 }, destinationCoords: { lat: 23.733, lng: 90.4172 },
    },
    commuter: { name: isLong ? 'মোহাম্মদ আব্দুল্লাহ আল মামুন চৌধুরী' : now === 'unsafe' ? 'Md. Tanvir Ahmed' : 'Nadia Islam', phone: isLong ? '' : '01700000000', avatarUrl: isLong ? '' : FACE },
    breadcrumbs: now === 'nowhere' ? [] : SHARED_TRAIL.map(([lat, lng], i) => ({ lat, lng, batteryLevel: { battery: 9, batteryalarm: 5 }[now] ?? (isLong ? undefined : 64), recordedAt: ago(old + (now === 'clock' ? 90 : 0) + (4 - i) * 3) })),
  };
};

// Guardian requests: s=asked (someone asks you), s=asks (you asked), and ?p=/guardian/x&s=link-<situation>.
const requests = {
  sent: { asks: [{ _id: 'me_u3', name: 'Sadia Rahman', avatarUrl: '', status: 'waiting' }], new: [], saidno: [{ _id: 'me_u5', name: 'Tanvir Ahmed', avatarUrl: FACE, status: 'refused' }, { _id: 'a1', name: 'Baba', phone: '01700000008', status: 'waiting', isLink: true }] }[state] || [],
  received: state === 'asked' ? [{ _id: 'u8_me', name: 'Rumana Akter', avatarUrl: FACE }, { _id: 'u9_me', name: 'মোহাম্মদ আব্দুল্লাহ আল মামুন চৌধুরী', avatarUrl: '' }] : [],
  watching: ['asked', 'alerts', 'calm'].includes(state) ? [{ _id: 'u5', name: 'Tanvir Ahmed', avatarUrl: '' }] : [],
};
let linkStatus = state.startsWith('link-') ? state.slice(5) : 'waiting';
const linkPage = () => { if (linkStatus === 'wrong') throw [404, 'Sample']; if (linkStatus === 'failed') throw [503, 'Sample failure']; return { status: linkStatus, commuter: { name: 'Nadia Islam', avatarUrl: FACE }, name: 'Ma', phoneEnd: '001' }; };

const ROUTES = [
  ['get', /^\/guardians\/link\//, linkPage],
  ['post', /^\/guardians\/link\//, ({ accept }) => { linkStatus = accept ? 'accepted' : linkStatus === 'accepted' ? 'stopped' : 'refused'; return linkPage(); }],
  ['get', /^\/guardians$/, () => requests],
  ['post', /^\/guardians\/requests$/, (body) => {
    window.previewAsk = body;
    if (state === 'off') throw [409, 'Sadia Rahman said no. You can ask again tomorrow.'];
    const made = body.userId ? { _id: `me_${body.userId}`, name: 'Sadia Rahman', avatarUrl: '', status: 'waiting' } : { _id: 'b2', name: body.name, phone: body.phone, status: 'waiting', isLink: true };
    requests.sent.push(made);
    return { ...requests, ...(!body.userId && { linkId: 'b2' }) };
  }],
  ['post', /^\/guardians\/requests\/(\w+)\/answer$/, ({ accept }, [, id]) => { const [one] = requests.received.splice(requests.received.findIndex((x) => x._id === id), 1); if (accept) requests.watching.push({ ...one, _id: id.split('_')[0] }); return requests; }],
  ['delete', /^\/guardians\/requests\/(\w+)$/, (body, [, id]) => { requests.sent = requests.sent.filter((x) => x._id !== id); return requests; }],
  ['delete', /^\/guardians\/watching\/(\w+)$/, (body, [, id]) => { requests.watching = requests.watching.filter((x) => x._id !== id); return requests; }],
  ['get', /^\/trips\/track\/\w+$/, shared],
  ['post', /^\/auth\/(login|register)$/, () => ({ ...user, token: 'sample' })],
  ['get', /^\/auth\/me$/, () => user],
  ['put', /^\/auth\/profile$/, (body) => {
    if (state === 'savefail') throw [503, 'Sample failure'];
    const { normalPin, fakePin, currentPassword, ...rest } = body;
    if (normalPin || fakePin || rest.emergencyPhrase) {
      if (currentPassword === 'often wrong') throw [429, 'Too many wrong tries.', { retryAfter: 30 }];
      if (currentPassword !== 'sample password') throw [403, 'This is not your account password.'];
    }
    if (normalPin === '9999' || fakePin === '9999') throw [400, 'Choose a different PIN.'];
    window.previewProfile = body;
    if (normalPin) samplePin = normalPin;
    return Object.assign(user, rest, normalPin && { hasNormalPin: true });
  }],
  ['post', /^\/auth\/safety-status$/, (body) => {
    if (state === 'fail') throw [503, 'Sample failure'];
    return Object.assign(user, { safetyStatus: body.safetyStatus });
  }],
  ['post', /^\/auth\/password$/, (body) => {
    if (body.currentPassword === 'ended') throw [401, 'Sign in again.', { code: 'SIGNED_OUT' }];
    if (body.currentPassword !== 'sample password') throw [403, 'This is not your account password.'];
    return { success: true, token: 'sample2' };
  }],
  ['post', /^\/auth\/unsubscribe-push$/, () => ({ success: true })],
  ['get', /^\/auth\/search-users/, (body, match, url) => {
    window.previewSearch = decodeURIComponent(url.split('q=')[1]);
    if (state === 'savefail') throw [503, 'Sample failure'];
    return [{ _id: 'u3', name: 'Sadia Rahman', hasPhone: true }, { _id: 'u4', name: 'Sadia Karim', hasPhone: false }].filter((one, i) => (i ? window.previewSearch === 'sadia@example.com' : /1700000003$/.test(window.previewSearch.replace(/\D/g, ''))));
  }],
  ['get', /^\/trips\/active$/, () => trip],
  ['get', /^\/trips\/history$/, () => { if (state === 'fail') throw [500, 'Sample failure']; return history; }],
  ['post', /^\/trips$/, (body) => { if (!user.hasNormalPin) throw [409, 'Set your alarm PIN first.', { code: 'NO_PIN' }]; if (state === 'fail') throw [503, 'Sample failure']; return (trip = makeTrip({ plannedRoute: [], numberPlate: '', ...body, createdAt: ago(0), lastHeartbeatAt: ago(0) })); }],
  ['put', /^\/trips\/\w+\/complete$/, () => { trip = null; return { status: 'COMPLETED' }; }],
  ['post', /^\/trips\/\w+\/deactivate-alarm$/, (body) => {
    checkPin(body.pin || body.pinCode);
    trip = body.finishJourney ? null : trip && { ...trip, status: 'ACTIVE' };
    return { success: true, status: trip ? 'ACTIVE' : 'COMPLETED' };
  }],
  ['post', /^\/trips\/\w+\/heartbeat$/, () => {
    if (state === 'lost') throw [503, 'No signal'];
    return { success: true, status: 'ACTIVE' };
  }],
  ['post', /^\/trips\/\w+\/trigger-panic$/, () => {
    if (state === 'cut') throw [503, 'Sample failure'];
    return { success: true, delivery: DELIVERY, trip: (trip = { ...trip, status: 'EMERGENCY' }), emergencyId: 'sample', locationSource: 'LIVE' };
  }],
  ['get', /evidence/, () => ({ evidence: { photos: [{ url: FACE }, { url: FACE }], audioClips: [{ url: 'data:audio/wav;base64,' }] } })],
  ['post', /^\/emergency\/trigger$/, () => ({ success: true, emergency: { id: 'sample' }, locationSource: 'live' })],
  ['put', /^\/emergency\/resolve$/, (body) => { checkPin(body.pin); return { success: true }; }],
  ['get', /^\/emergency$/, () => (isOperator ? [alert('e1', 'EMERGENCY', 'Rumana Akter', 2, [23.7583, 90.3893]), alert('e2', 'WARNING', 'Tanvir Ahmed', 9, [23.7535, 90.3835])] : (() => { if (state === 'noalerts') throw [500, 'Sample failure']; return alarms; })())],
  ['put', /^\/emergency\/(\w+)\/resolve$/, (body, [, id]) => { if (state === 'endfail') throw [503, 'Sample failure']; return Object.assign(alarms.find((item) => item.id === id), over(0)); }],
  ['patch', /^\/notifications\/(\w+)\/resolve$/, (body, [, id]) => { const found = warnings.find((item) => item._id === id); if (!found) throw [404, 'Notification not found.']; return Object.assign(found, gone(0)); }],
  ['patch', /^\/notifications\/read$/, ({ ids }) => { window.previewRead = [...(window.previewRead || []), ...ids]; return { success: true }; }],
  ['get', /^\/(notifications|emergency\/notifications)$/, () => warnings],
  ['get', /^\/incidents$/, () => { if (state === 'nofeed') throw [500, 'Sample failure']; return incidents; }],
  ['post', /^\/incidents$/, (body) => {
    changing();
    window.previewReport = body;
    const made = danger('new1', body.title, [body.latitude, body.longitude], 0, 0, { severity: body.severity, description: body.description, locationName: body.locationName, imageUrl: body.imageUrl, reportedBy: { _id: 'me', name: user.name } });
    incidents.unshift(made);
    return made;
  }],
  ['post', /^\/incidents\/(\w+)\/vote$/, (body, [, id]) => {
    changing();
    const item = findDanger(id);
    const [mine, other] = body.voteType === 'up' ? ['upvotes', 'downvotes'] : ['downvotes', 'upvotes'];
    const had = item[mine].includes('me');
    item[mine] = item[mine].filter((v) => v !== 'me').concat(had ? [] : 'me');
    item[other] = item[other].filter((v) => v !== 'me');
    return item;
  }],
  ['get', /^\/incidents\/(\w+)$/, (body, [, id]) => { if (state === 'nofeed') throw [500, 'Sample failure']; return findDanger(id); }],
  ['post', /^\/incidents\/(\w+)\/comments$/, (body, [, id]) => { changing(); const item = findDanger(id); item.comments = [said(`n${Date.now()}`, person('me', user.name), body.text, 0, { imageUrl: body.imageUrl, likes: [], dislikes: [], replies: [] }), ...item.comments]; return { ...item }; }],
  ['put', /^\/incidents\/(\w+)\/comments\/(\w+)$/, (body, [, id, c]) => { changing(); Object.assign(findSaid(id, c), body, { isEdited: true }); return { ...findDanger(id) }; }],
  ['delete', /^\/incidents\/(\w+)\/comments\/(\w+)$/, (body, [, id, c]) => { changing(); findSaid(id, c); const item = findDanger(id); item.comments = item.comments.filter((x) => x._id !== c); return { ...item }; }],
  ['post', /^\/incidents\/(\w+)\/comments\/(\w+)\/vote$/, (body, [, id, c]) => {
    changing();
    const item = findSaid(id, c);
    const [mine, other] = body.voteType === 'like' ? ['likes', 'dislikes'] : ['dislikes', 'likes'];
    const had = item[mine].includes('me');
    item[mine] = item[mine].filter((v) => v !== 'me').concat(had ? [] : 'me');
    item[other] = item[other].filter((v) => v !== 'me');
    return { ...findDanger(id) };
  }],
  ['post', /^\/incidents\/(\w+)\/comments\/(\w+)\/reply$/, (body, [, id, c]) => { changing(); findSaid(id, c).replies.push(said(`n${Date.now()}`, person('me', user.name), body.text, 0)); return { ...findDanger(id) }; }],
  ['put', /^\/incidents\/(\w+)\/comments\/(\w+)\/replies\/(\w+)$/, (body, [, id, c, r]) => { changing(); Object.assign(findSaid(id, c).replies.find((x) => x._id === r), body, { isEdited: true }); return { ...findDanger(id) }; }],
  ['delete', /^\/incidents\/(\w+)\/comments\/(\w+)\/replies\/(\w+)$/, (body, [, id, c, r]) => { changing(); const item = findSaid(id, c); item.replies = item.replies.filter((x) => x._id !== r); return { ...findDanger(id) }; }],
  ['put', /^\/incidents\/(\w+)$/, (body, [, id]) => { changing(); return Object.assign(findDanger(id), body); }],
  ['delete', /^\/incidents\/(\w+)$/, (body, [, id]) => { changing(); incidents.splice(incidents.indexOf(findDanger(id)), 1); return {}; }],
  ['post', /^\/upload$/, () => ({ url: FACE })],
  ['get', /^\/incidents\/(\w+)$/, (body, [, id]) => incidents.find((item) => item._id === id)],
  ['post', /^\/chat$/, async (body) => {
    window.previewChat = body;
    if (state === 'fail') throw [503, 'The API key needs attention'];
    if (state === 'lost') throw [0, 'No answer'];
    if (state === 'late') await new Promise((done) => setTimeout(done, 9500));
    if (state === 'long') return { reply: '**১.** শান্তভাবে জিজ্ঞেস করুন কেন অন্য রাস্তা।\n২. উত্তর ঠিক মনে না হলে ভিড়ের জায়গায় থামাতে বলুন।\n৩. ভয় লাগলে SOS চাপুন, আর বিপদ হলে 999-এ কল করুন।\n'.repeat(4), suggestedActions: ['DANGER_FEED', 'LOG_RIDE'] };
    const isBad = /follow|anxious/.test(body.message);
    return { reply: isBad ? 'Go into the nearest open shop or a crowd now, and stay there.' : 'Take Mirpur Road. It is wide, lit and busy until late.', suggestedActions: isBad ? ['CALL_999', 'DANGER_FEED', 'LOG_RIDE'] : ['DANGER_FEED', 'LOG_RIDE'] };
  }],
  ['post', /safety/, () => { if (state === 'route') throw [503, 'Sample failure']; return { success: true }; }],
  [null, /^\/(geocode|auth\/subscribe-push)/, () => { throw [404, 'Not in the preview']; }],
  [null, /./, () => ({ success: true })],
];

// What the last requests were, for checking that a screen really sends something.
window.previewRequests = [];

API.defaults.adapter = async (config) => {
  const body = typeof config.data === 'string' ? JSON.parse(config.data) : config.data || {};
  window.previewRequests.push(`${config.method} ${config.url}`);
  await new Promise((done) => setTimeout(done, 250));
  const path = config.url.split('?')[0];
  const [, pattern, answer] = ROUTES.find(([method, test]) => (!method || method === config.method) && test.test(path));
  try {
    return { data: structuredClone((await answer(body, path.match(pattern), config.url)) ?? null), status: 200, statusText: 'OK', headers: {}, config };
  } catch (problem) {
    const [status, message, more] = Array.isArray(problem) ? problem : [500, String(problem)];
    throw Object.assign(new Error(message), { config, response: status === 0 ? undefined : { status, data: { message, ...more }, headers: {}, config } });
  }
};

// The app believes it is connected, and nothing is ever sent.
Object.defineProperty(socket, 'connected', { get: () => true, set() {} });
socket.emit = () => socket;

// A guardian's phone: the alert arrives the way the server sends it.
const deliver = (event, data) => socket.listeners(event).forEach((listener) => listener(data));
window.previewDeliver = deliver;
if (state === 'guardvoice') {
  // An alarm without a ride, sent twice, then turned off.
  const send = (location) => deliver('EMERGENCY_ALERT', { emergencyId: 'e8', type: 'EMERGENCY', alertType: 'PANIC', title: 'Sample', message: 'Sample', user: { id: 'u8', name: 'Rumana Akter', phone: '01700000009', avatarUrl: FACE }, location, timestamp: ago(0) });
  setTimeout(() => send({ source: 'NONE' }), 1200);
  window.previewSendAgain = () => send({ latitude: 23.7583, longitude: 90.3893, source: 'LIVE', recordedAt: ago(0) });
  window.previewEnd = () => deliver('EMERGENCY_RESOLVED', { emergencyIds: ['e8'], emergencyId: 'e8', userId: 'u8' });
} else if (state.startsWith('guard')) {
  const at = state === 'guardold' ? 14 : 0;
  setTimeout(() => {
    deliver('EMERGENCY_ALERT_BROADCAST', {
      emergencyId: 'e9', tripId: 't9', commuterId: 'u9', commuterName: state === 'guardlong' ? 'Md. Abdullah Al Mahmud Chowdhury Rahman' : 'Rumana Akter', commuterPhone: '01700000009', avatarUrl: state === 'guardlong' ? '' : FACE,
      vehicleType: 'CNG Auto', numberPlate: 'DHAKA METRO THA 14-2736', destination: state === 'guardlong' ? 'Bangabandhu Sheikh Mujib Medical University Outpatient Building, Shahbagh' : 'ধানমন্ডি ২৭', trackingToken: 'sample',
      location: state === 'guardno' ? { source: 'NONE' } : { latitude: 23.7583, longitude: 90.3893, source: at ? 'LAST_KNOWN' : 'LIVE', recordedAt: ago(at) },
      status: state === 'guardforced' ? 'DURESS' : 'EMERGENCY', timestamp: ago(at ? 13 : 2),
    });
    if (state === 'guardover') setTimeout(() => deliver('EMERGENCY_RESOLVED', { tripId: 't9', emergencyIds: ['e9'], userId: 'u9' }), 1500);
  }, 1200);
}
