import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { add, call, Emergency, Incident, io, Notification, reset, Trip, User } from './fakes.mjs';

const trips = await import('../src/controllers/tripController.js');
const { resolveEmergency } = await import('../src/controllers/emergencyController.js');
const { createIncident } = await import('../src/controllers/incidentController.js');
const { evaluateTripZones } = await import('../src/services/geofenceService.js');
const { signalIsBack } = await import('../src/services/heartbeatService.js');
const { isLinkOpen } = await import('../src/services/liveLinkService.js');
const { pinReply } = await import('../src/services/alarmPinService.js');
const { purgeExpiredTrips } = await import('../src/services/privacyCron.js');
pinReply.ms = 0;

const HOUR = 60 * 60 * 1000;
const PLACE = { lat: 23.79, lng: 90.4 };
const ride = (values) =>
  add(Trip, { user: rider._id, vehicleType: 'CNG', destination: 'Uttara', status: 'ACTIVE', trackingToken: Math.random().toString(36), ...values });
const alarm = (values) => add(Emergency, { user: rider._id, status: 'ACTIVE', ...values });
const latest = (Model, _id) => Model.findOne({ _id });
let rider;

beforeEach(() => {
  reset();
  rider = add(User, { name: 'Mina', email: 'mina@example.com', password: 'secret1', normalPin: '4821', fakePin: '7350' });
});

const danger = (values) =>
  add(Incident, {
    title: 'Snatching',
    description: 'x',
    locationName: 'Banani',
    severity: 'High Alert',
    reportedBy: rider._id,
    location: { type: 'Point', coordinates: [PLACE.lng, PLACE.lat] },
    ...values,
  });

test('one unconfirmed report changes nobody, a confirmed one does', async () => {
  add(User, { name: 'Op', email: 'op@example.com', password: 'secret1', role: 'operator' });
  rider.safetyStatusChangedAt = new Date(Date.now() - HOUR);
  const trip = ride();
  danger();
  await evaluateTripZones(trip, PLACE, io);
  assert.equal(trip.safetyStatus, 'SAFE');
  assert.equal(await Notification.findOne({}), null);

  danger({ isVerified: true });
  await evaluateTripZones(trip, { lat: PLACE.lat + 0.01, lng: PLACE.lng }, io);
  assert.equal(trip.safetyStatus, 'SAFE');
  await evaluateTripZones(trip, PLACE, io);
  assert.equal(trip.safetyStatus, 'UNSAFE');
  assert.equal((await Notification.find({})).length, 1);
  await evaluateTripZones(trip, PLACE, io);
  assert.equal((await Notification.find({})).length, 1);
});

test('a danger without a place is refused', async () => {
  for (const body of [{}, { latitude: null, longitude: null }, { latitude: 'x', longitude: 90 }]) {
    assert.equal((await call(createIncident, rider, { body: { title: 'a', description: 'b', ...body } })).code, 400);
  }
});

test('a new ride closes the old one, but not one in alarm', async () => {
  const old = ride();
  const started = await call(trips.createTrip, rider, { body: { vehicleType: 'CNG', destination: 'Banani' } });
  assert.equal(started.code, 201);
  assert.equal((await latest(Trip, old._id)).status, 'COMPLETED');
  assert.equal((await latest(Trip, started.body._id)).status, 'ACTIVE');

  (await latest(Trip, started.body._id)).status = 'EMERGENCY';
  assert.equal((await call(trips.createTrip, rider, { body: { vehicleType: 'CNG', destination: 'Banani' } })).body.code, 'ALARM_OPEN');
});

test('an alarm on a finished ride goes out without opening the ride', async () => {
  const trip = ride({ status: 'COMPLETED' });
  const { body } = await call(trips.triggerPanic, rider, { params: { id: trip._id }, body: {} });
  assert.equal(body.withoutRide, true);
  assert.equal((await latest(Trip, trip._id)).status, 'COMPLETED');
  assert.equal((await Emergency.find({ user: rider._id, status: 'ACTIVE' })).length, 1);
});

for (const pin of ['4821', '7350']) {
  test(`a finished ride stays finished on the phone after PIN ${pin}`, async () => {
    const trip = ride({ status: 'COMPLETED', completedAt: new Date() });
    const { body } = await call(trips.deactivateAlarm, rider, { params: { id: trip._id }, body: { pin } });
    assert.equal(body.status, 'COMPLETED');
    assert.equal(body.trip.status, 'COMPLETED');
  });
}

test('both PINs give the same reply for two open alarms', async () => {
  const replies = [];
  for (const pin of ['4821', '7350']) {
    reset();
    rider = add(User, { name: 'Mina', email: 'mina@example.com', password: 'secret1', normalPin: '4821', fakePin: '7350' });
    const trip = ride({ status: 'EMERGENCY' });
    alarm();
    alarm({ trip: trip._id });
    const { code, body } = await call(resolveEmergency, rider, { body: { pin } });
    replies.push([code, body.success, body.message, Object.keys(body)]);
    const open = await Emergency.find({ status: 'ACTIVE' });
    assert.equal(open.length, pin === '4821' ? 0 : 2);
    assert.ok(open.every(({ alertType }) => alertType === 'SILENT_DURESS'));
    assert.equal((await latest(Trip, trip._id)).status, pin === '4821' ? 'ACTIVE' : 'DURESS');
  }
  assert.deepEqual(replies[0], replies[1]);
});

test('ending the alarm of a ride also ends one sent without a ride', async () => {
  const trip = ride({ status: 'EMERGENCY' });
  alarm();
  const { body } = await call(trips.deactivateAlarm, rider, { params: { id: trip._id }, body: { pin: '4821', finishJourney: true } });
  assert.equal(body.status, 'COMPLETED');
  assert.equal((await Emergency.find({ status: 'ACTIVE' })).length, 0);
  assert.equal((await latest(Trip, trip._id)).status, 'COMPLETED');
});

test('a phone that comes back does not end an alarm that came in meanwhile', async () => {
  const saved = ride({ status: 'EMERGENCY' });
  const stale = new Trip({ ...saved.toObject(), status: 'SIGNAL_LOST' });
  await signalIsBack(stale, io);
  assert.equal(stale.status, 'EMERGENCY');
  assert.equal(stale.isModified('status'), false);
  assert.equal((await latest(Trip, saved._id)).status, 'EMERGENCY');
});

test('the link lives with the ride', async () => {
  const past = new Date(Date.now() - HOUR);
  const trip = ride({ trackingExpiresAt: past });
  assert.equal(isLinkOpen(trip), false);
  await call(trips.sendHeartbeat, rider, { params: { id: trip._id }, body: {} });
  assert.equal(isLinkOpen(trip), true);
  assert.equal(isLinkOpen({ trackingActive: true, trackingExpiresAt: past, status: 'EMERGENCY' }), true);
  assert.equal(isLinkOpen({ trackingActive: true, status: 'COMPLETED' }), false);
});

test('a ride with an open alarm is not deleted', async () => {
  const createdAt = new Date(Date.now() - 50 * HOUR);
  const plain = ride({ createdAt, status: 'COMPLETED' });
  const silent = ride({ createdAt, status: 'DURESS', duressView: 'COMPLETED' });
  const alarmed = ride({ createdAt });
  alarm({ trip: alarmed._id });
  await purgeExpiredTrips();
  assert.equal(await latest(Trip, plain._id), null);
  assert.ok(await latest(Trip, silent._id));
  assert.ok(await latest(Trip, alarmed._id));
  assert.equal((await call(trips.getUserTripHistory, rider)).body.length, 0);
});
