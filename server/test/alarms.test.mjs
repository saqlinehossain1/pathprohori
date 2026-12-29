// Who gets what for each kind of alarm. The real code runs up to the point where a message would leave the server.
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import twilio from 'twilio';
import webpush from 'web-push';
import { add, call, Emergency, events, io, LocationLog, Notification, reset, Trip, User } from './fakes.mjs';

Object.assign(process.env, {
  TWILIO_ACCOUNT_SID: `AC${'0'.repeat(32)}`,
  TWILIO_AUTH_TOKEN: 'made-up-token',
  RESEND_API_KEY: 'made-up',
  RESEND_FROM: 'test@example.com',
  CLIENT_URL: 'https://app.test',
});

const sent = { sms: [], call: [], email: [], push: [] };
let goneAddress;
twilio.RequestClient.prototype.request = async ({ uri, data }) => {
  if (!data.To.startsWith('whatsapp:')) sent[uri.includes('Calls') ? 'call' : 'sms'].push({ to: data.To, text: data.Body || data.Twiml });
  return { statusCode: 201, body: { sid: 'made-up' } };
};
webpush.sendNotification = async ({ endpoint }, payload) => {
  if (endpoint === goneAddress) throw Object.assign(new Error('gone'), { statusCode: 410 });
  sent.push.push({ to: endpoint, ...JSON.parse(payload) });
};
globalThis.fetch = async (url, options) => {
  if (!String(url).startsWith('https://api.resend.com')) throw new Error('No network in tests.');
  const { to, subject, text } = JSON.parse(options.body);
  sent.email.push({ to, subject, text });
  return { ok: true, json: async () => ({ id: 'made-up' }) };
};

const { checkSignals } = await import('../src/services/heartbeatService.js');
const { checkRides } = await import('../src/services/routeMonitorService.js');
const { handleCoordinateBatch, reportDeadBattery, respondToSafetyCheck, sendHeartbeat, triggerPanic } = await import('../src/controllers/tripController.js');
const { getEmergencies, triggerEmergency } = await import('../src/controllers/emergencyController.js');
const { subscribePush } = await import('../src/controllers/authController.js');

const NEW_PHONE = '+8801711111111';
const STAFF_PHONE = '+8801722222222';
const FAR = '+8801733333333';
const minutes = (count) => new Date(Date.now() + count * 60 * 1000);
const phone = (name) => ({ endpoint: `https://push.test/${name}`, keys: { p256dh: 'a', auth: 'b' } });
const settled = () => new Promise((done) => setTimeout(done, 60));
const to = (channel) => sent[channel].map((message) => message.to).flat().sort();
const inApp = (name, person) => events.filter((event) => event.name === name && event.room === `user_${person._id}`);
let me;
let guardian;
let staff;
let trip;

beforeEach(() => {
  reset();
  goneAddress = null;
  Object.values(sent).forEach((list) => list.splice(0));
  const person = (name, values) => add(User, { name, email: `${name.toLowerCase()}@example.com`, password: 'x', emergencyPhrase: 'x', ...values });
  guardian = person('Guardian', { phone: NEW_PHONE, pushSubscriptions: [phone('guardian-1'), phone('guardian-2')] });
  staff = person('Operator', { role: 'operator', phone: STAFF_PHONE, pushSubscription: phone('operator') });
  person('Stranger', { phone: '+8801799999999', pushSubscriptions: [phone('stranger')] });
  me = person('Rumana', {
    phone: '+8801700000000',
    pushSubscriptions: [phone('mine')],
    guardians: [
      { user: guardian._id, name: 'Old name', phone: '01788888888', email: 'old@example.com' },
      { name: 'No account', phone: FAR, email: 'far@example.com' },
    ],
  });
  trip = add(Trip, { user: me._id, vehicleType: 'CNG', destination: 'Motijheel', status: 'ACTIVE', lastHeartbeatAt: new Date(), trackingToken: 'link', trackingActive: false });
  add(LocationLog, { trip: trip._id, user: me._id, location: { type: 'Point', coordinates: [90.4, 23.75] }, recordedAt: minutes(-3) });
});

const ask = (reason = 'ROUTE_DEVIATION') => trip.set('safetyCheck', { active: true, reason, triggeredAt: minutes(-3), expiresAt: minutes(-1) });
const goSilent = () => trip.set('lastHeartbeatAt', minutes(-3));

test('SOS and Panic use the present phone and email of an account, and the saved ones only without one', async () => {
  for (const [name, handler] of Object.entries({ triggerEmergency, triggerPanic })) {
    Object.values(sent).forEach((list) => list.splice(0));
    const { body } = await call(handler, me, { params: { id: String(trip._id) }, body: {} });
    assert.deepEqual(to('sms'), [NEW_PHONE, FAR], name);
    assert.deepEqual(to('call'), [NEW_PHONE, FAR], name);
    assert.deepEqual(to('email'), ['far@example.com', 'guardian@example.com', 'operator@example.com'], name);
    assert.deepEqual(to('push'), ['guardian-1', 'guardian-2', 'operator'].map((one) => phone(one).endpoint), name);
    assert.deepEqual([body.delivery.sms, body.delivery.call, body.delivery.push], [2, 2, 1], 'two phones of one guardian count once');
  }
});

for (const [reason, words] of [['ROUTE_DEVIATION', /left the planned route and did not answer the safety check/], ['UNEXPECTED_STOP', /stopped for a long time and did not answer the safety check/]]) {
  test(`${reason}: no answer becomes an alarm that says why, with the live link`, async () => {
    ask(reason);
    await checkRides(io);
    assert.equal(trip.status, 'EMERGENCY');
    assert.equal(trip.trackingActive, true);
    assert.deepEqual(to('sms'), [NEW_PHONE, STAFF_PHONE, FAR]);
    assert.deepEqual(to('call'), [NEW_PHONE, STAFF_PHONE, FAR]);
    assert.deepEqual(to('email'), ['far@example.com', 'guardian@example.com', 'operator@example.com']);
    assert.deepEqual(to('push'), ['guardian-1', 'guardian-2', 'operator'].map((one) => phone(one).endpoint));
    for (const { text } of [...sent.sms, ...sent.call, ...sent.email]) assert.match(text, words);
    for (const { text } of [...sent.sms, ...sent.call, ...sent.email]) assert.doesNotMatch(text, /panic/i);
    for (const { text } of [...sent.sms, ...sent.email]) assert.match(text, /https:\/\/app\.test\/track\/link/);
    for (const { subject } of sent.email) assert.doesNotMatch(subject, /panic/i);
    for (const push of sent.push) assert.equal(push.url, '/track/link');
    assert.equal(inApp('EMERGENCY_ALERT_BROADCAST', guardian).length, 1);
    assert.equal(inApp('EMERGENCY_ALERT_BROADCAST', me).length, 0);
    const [saved] = (await call(getEmergencies, staff)).body;
    assert.equal(saved.type, reason);
  });
}

test('a phone that goes silent does not stop the safety check', async () => {
  ask();
  goSilent();
  await checkSignals(io);
  assert.equal(trip.status, 'SIGNAL_LOST');
  await checkRides(io);
  assert.equal(trip.status, 'EMERGENCY');
  assert.deepEqual(to('sms'), [NEW_PHONE, STAFF_PHONE, FAR]);
});

test('a check left over from an old ride sends nothing', async () => {
  trip.set({ status: 'SIGNAL_LOST', safetyCheck: { active: true, reason: 'UNEXPECTED_STOP', expiresAt: minutes(-60 * 24 * 3) } });
  await checkRides(io);
  assert.deepEqual([trip.status, sent.sms.length, sent.push.length], ['SIGNAL_LOST', 0, 0]);
});

test('an answer after the signal came back stops the check, and one check sends one alarm', async () => {
  ask();
  trip.set('status', 'SIGNAL_LOST');
  await call(respondToSafetyCheck, me, { params: { id: String(trip._id) } });
  await checkRides(io);
  assert.deepEqual(sent.sms, []);

  ask();
  await Promise.all([checkRides(io), checkRides(io)]);
  assert.equal(sent.sms.length, 3);
});

test('signal lost: a saved warning and a push, but no SMS, call or email', async () => {
  goSilent();
  await checkSignals(io);
  await checkSignals(io);
  assert.deepEqual([sent.sms, sent.call, sent.email], [[], [], []]);
  assert.deepEqual(to('push'), ['guardian-1', 'guardian-2', 'operator'].map((one) => phone(one).endpoint));
  assert.match(sent.push[0].title, /Rumana-এর সিগন্যাল নেই/);
  const saved = await Notification.find({ notificationType: 'SIGNAL_LOST' });
  assert.deepEqual(saved.map(({ recipientId }) => String(recipientId)).sort(), [guardian._id, staff._id].map(String).sort());
  assert.equal(saved[0].location.source, 'LAST_KNOWN');
  assert.equal(inApp('SAFETY_WARNING', guardian).length, 1);
  assert.equal(inApp('SAFETY_WARNING', me).length, 0);
});

test('signal back: the warning ends, and a new loss soon after is saved without a second push', async () => {
  goSilent();
  await checkSignals(io);
  const old = { points: [{ lat: 23.7, lng: 90.4, timestamp: minutes(-2.5) }] };
  await call(handleCoordinateBatch, me, { params: { id: String(trip._id) }, body: old });
  assert.equal(trip.status, 'SIGNAL_LOST', 'old saved points do not mean the phone is back');
  await call(sendHeartbeat, me, { params: { id: String(trip._id) }, body: {} });
  assert.equal(trip.status, 'ACTIVE');
  assert.equal((await Notification.find({ resolvedAt: { $exists: false } })).length, 0);
  const pushes = sent.push.length;
  goSilent();
  await checkSignals(io);
  assert.equal((await Notification.find({ resolvedAt: { $exists: false } })).length, 2);
  assert.equal(sent.push.length, pushes);
});

const dying = () => call(reportDeadBattery, me, { params: { id: String(trip._id) }, body: { batteryLevel: 0.05, latitude: 23.76, longitude: 90.41 } }).then(settled);

test('battery almost empty: alarm in the app, push, SMS and email with the live link, no call', async () => {
  await dying();
  assert.deepEqual(to('sms'), [NEW_PHONE, FAR]);
  assert.deepEqual(sent.call, []);
  assert.deepEqual(to('email'), ['far@example.com', 'guardian@example.com']);
  assert.deepEqual(to('push'), ['guardian-1', 'guardian-2', 'operator'].map((one) => phone(one).endpoint));
  for (const { text } of [...sent.sms, ...sent.email]) {
    assert.match(text, /Rumana's phone is almost empty/);
    assert.match(text, /https:\/\/app\.test\/track\/link/);
    assert.doesNotMatch(text, /panic/i);
  }
  assert.equal(inApp('EMERGENCY_ALERT_BROADCAST', guardian).length, 1);
  assert.equal((await call(getEmergencies, guardian)).body[0].type, 'BATTERY_CRITICAL');
});

test('battery during another alarm: still told, but that alarm stays the only one, and duress stays hidden', async () => {
  for (const status of ['EMERGENCY', 'DURESS']) {
    trip.set('status', status);
    const before = events.length;
    await dying();
    assert.equal(trip.status, status);
    assert.equal((await Emergency.find({})).length, 0);
    const mine = events.slice(before).filter(({ room }) => room === `user_${me._id}`);
    if (status === 'DURESS') assert.deepEqual(mine, []);
  }
  assert.equal(sent.sms.length, 4);
  assert.ok(sent.push.every((push) => push.to !== phone('mine').endpoint));
});

test('an address that no longer works is removed, and the other phone still gets the push', async () => {
  goneAddress = phone('guardian-1').endpoint;
  await dying();
  assert.deepEqual(guardian.pushSubscriptions.map(({ endpoint }) => endpoint), [phone('guardian-2').endpoint]);
  assert.ok(to('push').includes(phone('guardian-2').endpoint));
});

test('a second phone is added, the first one stays, and a phone belongs to one person', async () => {
  const save = (person, name) => call(subscribePush, person, { body: { subscription: phone(name) } });
  await save(staff, 'operator-2');
  await save(staff, 'operator-2');
  assert.deepEqual([staff.pushSubscription.endpoint, ...staff.pushSubscriptions.map(({ endpoint }) => endpoint)], [phone('operator').endpoint, phone('operator-2').endpoint]);
  await save(guardian, 'operator');
  await dying();
  assert.equal(sent.push.filter((push) => push.to === phone('operator').endpoint).length, 1);
  assert.equal(staff.pushSubscription?.endpoint, undefined);
  assert.equal((await save(guardian, 'x')).code, 200);
  assert.equal((await call(subscribePush, guardian, { body: { subscription: { endpoint: 'http://inside' } } })).code, 400);
});

test('alarm words: Bangla first, no emoji, and a forced alarm never tells anyone to call the person', async () => {
  const { buildEmergencySMSBody, buildEmergencyVoiceTwiML } = await import('../src/services/twilioService.js');
  const { buildEmergencyEmail } = await import('../src/services/emailService.js');
  const alarm = { userName: 'Rumana', userPhone: '01700000000', activationTime: new Date('2026-01-01T06:45:00Z'), location: { address: 'Farmgate', latitude: 23.75, longitude: 90.39 } };
  const mail = (alertType) => buildEmergencyEmail({ ...alarm, alertType, commuter: { name: '<b>Rumana</b>', phone: alarm.userPhone } });

  const sms = buildEmergencySMSBody({ ...alarm, alertType: 'PANIC', trackingUrl: 'https://app.test/track/x' });
  assert.match(sms, /^Rumana বিপদে! এখনই কল করুন। 01700000000\nRumana needs help\. Call now\.\nFarmgate, 12:45 PM\nLive: https/);
  assert.match(buildEmergencySMSBody({ ...alarm, alertType: 'PANIC' }), /Map: https:\/\/maps\.google\.com\/\?q=23\.75000,90\.39000/);
  assert.doesNotMatch(mail('PANIC').html, /<b>Rumana/);

  const forced = [buildEmergencySMSBody({ ...alarm, alertType: 'SILENT_DURESS' }), mail('SILENT_DURESS').text, mail('SILENT_DURESS').html, buildEmergencyVoiceTwiML({ ...alarm, alertType: 'SILENT_DURESS' })];
  for (const text of forced) {
    assert.match(text, /Do not call them/);
    assert.doesNotMatch(text, /01700000000|এখনই কল করুন|Call now/);
  }
  for (const text of [sms, ...forced]) assert.doesNotMatch(text, /\p{Extended_Pictographic}/u);
});
