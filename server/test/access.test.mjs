// Who may touch a ride, an alarm, and its photos and sound. Run: node --test (in the server folder)
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import bcrypt from 'bcryptjs';
import { add, call, Emergency, events, Notification, reset, Trip, uploads, User } from './fakes.mjs';

const { completeTrip, triggerPanic, getActiveTrip } = await import('../src/controllers/tripController.js');
const alarms = await import('../src/controllers/emergencyController.js');

const PHOTO = { url: 'https://res.cloudinary.com/test/image/upload/v1/pathprohori_evidence/photos/old.jpg', public_id: 'pathprohori_evidence/photos/old' };
const NOT_ALLOWED = ['stranger', 'guardian by role only', 'stranger who listed the victim'];
const WATCHERS = ['guardian', 'guardian added by email', 'operator', 'admin'];
let people;
let trip;
let alarm;

(await import('../src/services/alarmPinService.js')).pinReply.ms = 0;

beforeEach(async () => {
  reset();
  const person = (email, values = {}) => add(User, { name: email, email: `${email}@example.com`, password: 'secret1', ...values });
  const guardian = person('guardian');
  const victim = person('victim', { phone: '01700000000', normalPin: bcrypt.hashSync('4321', 4), fakePin: bcrypt.hashSync('8765', 4), guardians: [{ user: guardian._id }, { email: 'By.Email@example.com' }] });
  people = {
    victim,
    guardian,
    'guardian added by email': person('by.email'),
    operator: person('operator', { role: 'operator' }),
    admin: person('admin', { role: 'admin' }),
    stranger: person('stranger'),
    'guardian by role only': person('role', { role: 'guardian' }),
    'stranger who listed the victim': person('spy', { guardians: [{ user: victim._id, email: victim.email }] }),
  };
  trip = add(Trip, { user: victim._id, vehicleType: 'CNG', destination: 'Motijheel', status: 'EMERGENCY', evidence: { photos: [PHOTO], audioClips: [] } });
  alarm = add(Emergency, { user: victim._id, trip: trip._id, status: 'ACTIVE', evidence: { photos: [PHOTO], audioClips: [] } });
});

const onTrip = () => ({ params: { id: String(trip._id) } });
const onAlarm = () => ({ params: { id: String(alarm._id) } });
const calm = () => {
  trip.status = 'ACTIVE';
  alarm.status = 'RESOLVED';
};

test('only the owner ends a ride', async () => {
  calm();
  for (const who of [...NOT_ALLOWED, ...WATCHERS]) {
    assert.equal((await call(completeTrip, people[who], onTrip())).code, 403, who);
    assert.equal(trip.status, 'ACTIVE', who);
  }
  assert.equal((await call(completeTrip, people.victim, onTrip())).code, 200);
  assert.equal(trip.status, 'COMPLETED');
});

test('a ride with an open alarm does not end without the PIN', async () => {
  for (const pin of [undefined, '0000']) {
    assert.equal((await call(completeTrip, people.victim, { ...onTrip(), body: { pin } })).code, 400);
    assert.deepEqual([trip.status, alarm.status], ['EMERGENCY', 'ACTIVE']);
  }
});

test('an open alarm counts even when the ride itself looks calm', async () => {
  trip.status = 'ACTIVE';
  assert.equal((await call(completeTrip, people.victim, onTrip())).code, 400);
  assert.equal(alarm.status, 'ACTIVE');
});

test('both PINs give the same reply when they end a ride, and only the real one ends the alarm', async () => {
  const end = async (pin) => {
    trip.set({ status: 'EMERGENCY', duressView: undefined, completedAt: undefined });
    alarm.status = 'ACTIVE';
    const { code, body } = await call(completeTrip, people.victim, { ...onTrip(), body: { pin } });
    const { completedAt, updatedAt, expiresAt, ...shown } = body.trip;
    assert.equal(new Date(expiresAt) - new Date(completedAt), 48 * 60 * 60 * 1000);
    return { code, body: { ...body, trip: shown } };
  };
  const silent = await end('8765');
  assert.deepEqual([trip.status, alarm.status, alarm.alertType], ['DURESS', 'ACTIVE', 'SILENT_DURESS']);
  const real = await end('4321');
  assert.deepEqual([trip.status, alarm.status], ['COMPLETED', 'RESOLVED']);
  assert.deepEqual(silent, real);
});

test('after the silent PIN a ride still seems to end like any other, and the alarm stays', async () => {
  trip.set({ status: 'DURESS', duressView: 'ACTIVE' });
  const { code, body } = await call(completeTrip, people.victim, onTrip());
  assert.deepEqual([code, body.trip.status], [200, 'COMPLETED']);
  assert.deepEqual([trip.status, alarm.status], ['DURESS', 'ACTIVE']);
});

test('ending a calm ride leaves an SOS that was sent without a ride', async () => {
  calm();
  const sos = add(Notification, { recipientId: people.guardian._id, senderId: people.victim._id, type: 'WARNING', title: 'SOS' });
  await call(completeTrip, people.victim, onTrip());
  assert.equal(sos.resolvedAt, undefined);
});

test('only the owner sets off the alarm of a ride', async () => {
  calm();
  for (const who of [...NOT_ALLOWED, ...WATCHERS]) {
    assert.equal((await call(triggerPanic, people[who], onTrip())).code, 403, who);
    assert.equal(trip.status, 'ACTIVE', who);
  }
  assert.equal((await call(triggerPanic, people.victim, onTrip())).code, 200);
  assert.equal(trip.status, 'EMERGENCY');
});

test('the alarm list shows only people who chose the viewer', async () => {
  alarm.alertType = 'SILENT_DURESS';
  for (const who of [...NOT_ALLOWED, 'victim']) assert.deepEqual((await call(alarms.getEmergencies, people[who])).body, [], who);
  for (const who of WATCHERS) assert.equal((await call(alarms.getEmergencies, people[who])).body.length, 1, who);
});

test('only guardians, operators and admins close an alarm from the list', async () => {
  // The victim's phone may be in the wrong hands, so closing their own alarm takes the PIN.
  for (const who of [...NOT_ALLOWED, 'victim']) {
    assert.equal((await call(alarms.resolveMonitoredEmergency, people[who], onAlarm())).code, 403, who);
    assert.equal(alarm.status, 'ACTIVE', who);
  }
  for (const who of WATCHERS) {
    alarm.status = 'ACTIVE';
    assert.equal((await call(alarms.resolveMonitoredEmergency, people[who], onAlarm())).code, 200, who);
    assert.equal(alarm.status, 'RESOLVED', who);
  }
});

test('the same people close a warning', async () => {
  const warning = add(Notification, { recipientId: people.guardian._id, senderId: people.victim._id, type: 'WARNING', title: 'Unsafe' });
  const onWarning = { params: { id: String(warning._id) } };
  for (const who of [...NOT_ALLOWED, 'victim']) {
    assert.equal((await call(alarms.resolveMonitoredEmergency, people[who], onWarning)).code, 403, who);
    assert.equal(warning.resolvedAt, undefined, who);
  }
  assert.equal((await call(alarms.resolveMonitoredEmergency, people.guardian, onWarning)).code, 200);
});

test('only guardians, operators and admins see photos and sound, through links that end', async () => {
  for (const at of [onAlarm(), onTrip()]) {
    for (const who of [...NOT_ALLOWED, 'victim']) assert.equal((await call(alarms.getEmergencyEvidence, people[who], at)).code, 403, who);
    for (const who of WATCHERS) {
      const { code, body } = await call(alarms.getEmergencyEvidence, people[who], at);
      assert.equal(code, 200, who);
      const link = new URL(body.evidence.photos[0].url);
      const secondsLeft = link.searchParams.get('expires_at') - Date.now() / 1000;
      assert.ok(link.searchParams.get('signature'));
      assert.ok(secondsLeft > 0 && secondsLeft <= 3600, String(secondsLeft));
      assert.ok(!JSON.stringify(body).includes(PHOTO.url));
    }
  }
});

test('only the owner adds photos and sound, and they are stored locked', async () => {
  const adds = [
    [alarms.uploadEmergencyPhoto, { image: 'data:image/jpeg;base64,AA' }],
    [alarms.uploadEmergencyAudio, { audio: 'data:audio/webm;codecs=opus;base64,AA' }],
    [alarms.updateEvidenceStatus, { status: 'FAILED' }],
  ];
  for (const [handler, body] of adds) {
    for (const who of [...NOT_ALLOWED, ...WATCHERS]) assert.equal((await call(handler, people[who], { ...onAlarm(), body })).code, 403, who);
  }
  assert.equal(uploads.length, 0);
  for (const [handler, body] of adds) {
    const reply = await call(handler, people.victim, { ...onAlarm(), body });
    assert.ok(reply.code < 300);
    assert.ok(!/https?:/.test(JSON.stringify(reply.body)), 'no link goes back to the phone');
  }
  assert.deepEqual(uploads.map(({ type }) => type), ['authenticated', 'authenticated']);
  assert.deepEqual([alarm.evidence.photos.length, alarm.evidence.audioClips.length], [2, 1]);
  await new Promise(setImmediate);
  const live = events.filter(({ name }) => name === 'EVIDENCE_CAPTURED');
  assert.ok(live.length);
  for (const { room, payload } of live) {
    assert.ok(WATCHERS.some((who) => room === `user_${people[who]._id}`), room);
    assert.ok(payload.evidence.photos.every(({ url }) => url.includes('signature=')));
  }
});

test('the phone of the owner gets no photos back with the ride', async () => {
  const { body } = await call(getActiveTrip, people.victim);
  assert.equal(body._id, String(trip._id));
  assert.equal(body.evidence, undefined);
});
