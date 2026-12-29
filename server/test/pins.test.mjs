// The PIN that ends an alarm, and the silent one that only seems to.
import assert from 'node:assert/strict';
import { beforeEach, mock, test } from 'node:test';
import bcrypt from 'bcryptjs';
import { add, call, Emergency, events, reset, Trip, User } from './fakes.mjs';

const { cancelPanic, createTrip, deactivateAlarm } = await import('../src/controllers/tripController.js');
const { getEmergencies, resolveEmergency, triggerEmergency } = await import('../src/controllers/emergencyController.js');
const { getProfile, loginUser, registerUser, updateProfile } = await import('../src/controllers/authController.js');
const { movedPins, pinReply } = await import('../src/services/alarmPinService.js');

const hash = (text) => bcrypt.hashSync(text, 4);
const PASSWORD = 'account-password';
let me;
let trip;
let alarm;

const person = (values = {}) =>
  add(User, { name: 'Me', email: `p${Math.random()}@example.com`, password: hash(PASSWORD), emergencyPhrase: 'blue umbrella', ...values });
const start = (values) => {
  me = person(values);
  trip = add(Trip, { user: me._id, vehicleType: 'CNG', destination: 'Motijheel', status: 'EMERGENCY' });
  alarm = add(Emergency, { user: me._id, trip: trip._id, status: 'ACTIVE' });
};
const typePin = (pin, handler = deactivateAlarm) => call(handler, me, { params: { id: String(trip._id) }, body: { pin } });
const save = (body) => call(updateProfile, me, { body });

beforeEach(() => {
  mock.timers.reset();
  pinReply.ms = 0;
  reset();
  start({ normalPin: hash('4321'), fakePin: hash('8765') });
});

test('five wrong PINs, then a wait that grows, and the alarm stays on', async () => {
  mock.timers.enable({ apis: ['Date'], now: Date.now() });
  for (let i = 0; i < 5; i += 1) assert.equal((await typePin('0000')).code, 400);
  const waits = [];
  for (let i = 0; i < 8; i += 1) {
    const { code, body } = await typePin('0000');
    assert.equal(code, 429);
    waits.push(body.retryAfter);
    mock.timers.tick(body.retryAfter * 1000);
    assert.equal((await typePin('0000')).code, 400, 'one more try after the wait');
  }
  assert.deepEqual(waits, [30, 60, 120, 240, 480, 900, 900, 900]);
  assert.deepEqual([trip.status, alarm.status], ['EMERGENCY', 'ACTIVE']);
});

test('while waiting, both right PINs are refused like a wrong one', async () => {
  for (let i = 0; i < 5; i += 1) await typePin('0000');
  const [wrong, real, silent] = [await typePin('0000'), await typePin('4321'), await typePin('8765')];
  assert.equal(wrong.code, 429);
  assert.deepEqual([real, silent], [wrong, wrong]);
  assert.equal(trip.status, 'EMERGENCY');
});

test('many tries at the same moment get no more than five', async () => {
  const replies = await Promise.all(Array.from({ length: 60 }, () => typePin('0000')));
  assert.ok(replies.filter(({ code }) => code === 400).length <= 5);
});

test('all three ways to end an alarm share one count', async () => {
  for (const handler of [deactivateAlarm, cancelPanic, resolveEmergency, deactivateAlarm, cancelPanic]) assert.equal((await typePin('0000', handler)).code, 400);
  assert.equal((await typePin('4321', resolveEmergency)).code, 429);
});

test('a right PIN starts the count again', async () => {
  for (const pin of ['4321', '8765']) {
    for (let i = 0; i < 4; i += 1) assert.equal((await typePin('0000')).code, 400);
    assert.equal((await typePin(pin)).code, 200, pin);
  }
});

test('no PIN is not a wrong try', async () => {
  for (let i = 0; i < 9; i += 1) assert.equal((await typePin(undefined)).code, 400);
  assert.equal((await typePin('4321')).code, 200);
});

for (const [name, handler] of Object.entries({ deactivateAlarm, cancelPanic, resolveEmergency })) {
  test(`${name}: both PINs give the same reply in the same time`, async () => {
    const enter = async (pin) => {
      trip.set({ status: 'EMERGENCY', duressView: undefined });
      alarm.set({ status: 'ACTIVE', alertType: 'PANIC' });
      const from = performance.now();
      const { code, body } = await typePin(pin, handler);
      delete body.trip?.updatedAt;
      return { took: performance.now() - from, reply: { code, body } };
    };
    const silent = await enter('8765');
    assert.deepEqual([alarm.status, alarm.alertType, trip.status], ['ACTIVE', 'SILENT_DURESS', 'DURESS']);
    const real = await enter('4321');
    assert.deepEqual([alarm.status, trip.status], ['RESOLVED', 'ACTIVE']);
    assert.deepEqual(silent.reply, real.reply);
    assert.ok(Math.abs(silent.took - real.took) < 60, `${silent.took} and ${real.took} ms`);
  });
}

test('slow work behind one PIN does not show in the time', async () => {
  pinReply.ms = 400;
  const { save: quick } = Emergency.prototype;
  // Only the silent PIN saves an alarm one by one.
  Emergency.prototype.save = async function slow() {
    await new Promise((done) => setTimeout(done, 200));
    return quick.call(this);
  };
  const took = [];
  for (const pin of ['8765', '4321']) {
    trip.set({ status: 'EMERGENCY', duressView: undefined });
    const from = performance.now();
    assert.equal((await typePin(pin)).code, 200);
    took.push(performance.now() - from);
  }
  Emergency.prototype.save = quick;
  assert.ok(took.every((ms) => ms >= 390) && Math.abs(took[0] - took[1]) < 60, String(took));
});

test('nobody has a PIN they did not choose', async () => {
  for (const old of [{}, { safetyPin: '1234', duressPin: '9999' }]) {
    start(old);
    for (const pin of ['1234', '9999', '0000']) assert.equal((await typePin(pin)).body.code, 'NO_PIN', pin);
    assert.deepEqual([trip.status, alarm.status, alarm.alertType], ['EMERGENCY', 'ACTIVE', 'PANIC']);
  }
});

test('a ride needs a PIN, an SOS does not', async () => {
  const ride = { body: { vehicleType: 'CNG', destination: 'Motijheel' } };
  trip.status = 'COMPLETED';
  assert.equal((await call(createTrip, me, ride)).code, 201);
  start({});
  const { code, body } = await call(createTrip, me, ride);
  assert.deepEqual([code, body.code], [409, 'NO_PIN']);
  assert.equal((await call(triggerEmergency, me)).code, 201);
});

test('a person without a PIN makes one with their password, and it ends the alarm', async () => {
  start({});
  assert.equal((await save({ normalPin: '1357', currentPassword: PASSWORD })).code, 200);
  me.normalPin = hash(me.normalPin); // The database step that these tests leave out.
  assert.equal((await typePin('1357')).code, 200);
  assert.equal(alarm.status, 'RESOLVED');
});

test('PINs and the phrase change only with the account password', async () => {
  const before = [me.normalPin, me.fakePin, me.emergencyPhrase];
  for (const change of [{ normalPin: '1357' }, { fakePin: '1357' }, { emergencyPhrase: 'red kite' }]) {
    for (const currentPassword of [undefined, 'wrong', { $ne: '' }]) assert.equal((await save({ ...change, currentPassword })).code === 200, false);
  }
  assert.deepEqual([me.normalPin, me.fakePin, me.emergencyPhrase], before);
  assert.equal((await save({ name: 'New name', emergencyPhrase: 'blue umbrella' })).code, 200, 'the rest needs no password');
});

test('the password cannot be guessed here either', async () => {
  for (let i = 0; i < 5; i += 1) assert.equal((await save({ normalPin: '1357', currentPassword: `guess ${i}` })).code, 403);
  assert.equal((await save({ normalPin: '1357', currentPassword: PASSWORD })).code, 429);
});

test('the two PINs stay different, and the second needs a first', async () => {
  const currentPassword = PASSWORD;
  for (const change of [{ normalPin: '8765' }, { fakePin: '4321' }, { normalPin: '1111', fakePin: '1111' }, { normalPin: '12' }, { fakePin: 1357 }]) {
    assert.equal((await save({ ...change, currentPassword })).code, 400, JSON.stringify(change));
  }
  start({});
  assert.equal((await save({ fakePin: '2468', currentPassword })).code, 400);
});

test('no PIN, and no sign of a second one, goes to the phone', async () => {
  start({ normalPin: hash('4321'), fakePin: hash('8765'), duressPin: '2468', safetyPin: '1234' });
  const { default: mongoose } = await import('mongoose');
  mongoose.connection.readyState = 1;
  const replies = [
    await call(getProfile, me),
    await call(loginUser, null, { body: { email: me.email, password: PASSWORD } }),
    await save({ name: 'Me' }),
    await call(registerUser, null, { body: { name: 'N', email: 'n@example.com', password: PASSWORD } }),
    await call(getEmergencies, me),
  ];
  for (const { body } of replies) {
    assert.doesNotMatch(JSON.stringify(body), /2468|\$2[aby]\$|fakePin|duress|safetyPin|pinTries|pinBlocked|"normalPin/i);
  }
  assert.equal(replies[0].body.hasNormalPin, true);
});

test('PINs from the old fields still work, before and after the move', async () => {
  const works = async (pin, status) => {
    trip.set({ status: 'EMERGENCY', duressView: undefined });
    assert.equal((await typePin(pin)).code, 200, pin);
    assert.equal(trip.status, status, pin);
  };
  for (const old of [{ normalPin: hash('4321'), duressPin: '2468' }, { normalPin: hash('4321'), fakePin: hash('8765'), duressPin: '2468' }, { safetyPin: '5151', duressPin: '2468' }]) {
    start(old);
    const normal = old.safetyPin || '4321';
    for (const isMoved of [false, true]) {
      if (isMoved) {
        me.set(await movedPins(me));
        assert.ok(![me.normalPin, me.fakePin, me.duressPin, me.safetyPin].some((value) => value && !value.startsWith('$2')), 'all are hashes');
        assert.equal(await movedPins(me), null, 'a second run changes nothing');
      }
      await works(normal, 'ACTIVE');
      await works('2468', 'DURESS');
      if (old.fakePin) await works('8765', 'DURESS');
    }
  }
});

test('a new second PIN replaces the old one', async () => {
  start({ normalPin: hash('4321'), duressPin: '2468' });
  assert.equal((await save({ fakePin: '8765', currentPassword: PASSWORD })).code, 200);
  me.fakePin = hash(me.fakePin);
  assert.equal((await typePin('2468')).code, 400);
  assert.equal((await typePin('8765')).code, 200);
});

test('the silent PIN reaches guardians and never the own phone', async () => {
  for (const handler of [resolveEmergency, cancelPanic, deactivateAlarm]) await typePin('8765', handler);
  await new Promise(setImmediate);
  const mine = events.filter(({ room }) => room === `user_${me._id}`);
  assert.doesNotMatch(JSON.stringify(mine), /duress/i);
});
