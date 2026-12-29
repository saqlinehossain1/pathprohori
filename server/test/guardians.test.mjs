// Nobody becomes a guardian without saying yes, and whoever has not said yes gets no alarm.
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { add, call, events, GuardianRequest, reset, User } from './fakes.mjs';

const api = await import('../src/controllers/guardianController.js');
const { updateProfile } = await import('../src/controllers/authController.js');
const { findWatchers, isWatcher } = await import('../src/services/alertAudience.js');
const { getGuardianContacts } = await import('../src/services/sosService.js');

let me;
let friend;
const person = (name, more = {}) => add(User, { name, email: `${name.toLowerCase()}@example.com`, password: 'x'.repeat(8), role: 'commuter', ...more });
const list = async (user) => (await call(api.getGuardianRequests, user)).body;
const ask = (user, body) => call(api.sendGuardianRequest, user, { body });
const askFriend = () => ask(me, { userId: String(friend._id), relationship: 'Friend' });
const answer = (user, id, accept) => call(api.answerGuardianRequest, user, { params: { id }, body: { accept } });
const openLink = (token) => call(api.getGuardianLink, null, { params: { token } });
const answerLink = (token, accept) => call(api.answerGuardianLink, null, { params: { token }, body: { accept } });
const longAgo = () => new Date(Date.now() - 25 * 60 * 60 * 1000);

beforeEach(() => {
  reset();
  me = person('Nadia', { phone: '01700000000' });
  friend = person('Sadia', { phone: '01711234567' });
});

test('someone who was asked gets no alarm until they say yes', async () => {
  const { code, body } = await askFriend();
  assert.equal(code, 200);
  assert.deepEqual(body.sent.map(({ name, status }) => [name, status]), [['Sadia', 'waiting']]);
  assert.equal(await isWatcher(friend, me._id), false);
  assert.equal((await findWatchers(me._id)).length, 0);
  assert.deepEqual(getGuardianContacts(me).phones, []);

  const [request] = (await list(friend)).received;
  assert.equal(request.name, 'Nadia');
  assert.deepEqual(Object.keys(request).sort(), ['_id', 'avatarUrl', 'name']);
  await answer(friend, request._id, true);
  assert.equal(await isWatcher(friend, me._id), true);
  assert.deepEqual([me.guardians[0].phone, me.guardians[0].relationship], ['01711234567', 'Friend']);
  assert.deepEqual((await list(me)).sent, []);
  assert.deepEqual((await list(friend)).watching.map(({ name }) => name), ['Nadia']);
  assert.ok(events.some(({ room, name }) => name === 'GUARDIANS_CHANGED' && room === `user_${me._id}`));
});

test('only the person who was asked can answer', async () => {
  const { _id } = (await askFriend()).body.sent[0];
  const other = person('Other');
  for (const user of [me, other]) assert.equal((await answer(user, _id, true)).code, 404);
  assert.equal(me.guardians.length, 0);
  await call(api.removeGuardianRequest, other, { params: { id: _id } });
  assert.equal((await list(me)).sent.length, 1);
});

test('a no is shown, and they are not asked again on the same day', async () => {
  const { _id } = (await askFriend()).body.sent[0];
  await answer(friend, _id, false);
  assert.equal(me.guardians.length, 0);
  assert.equal((await list(me)).sent[0].status, 'refused');
  // Putting it away does not go around the wait.
  await call(api.removeGuardianRequest, me, { params: { id: _id } });
  assert.deepEqual((await list(me)).sent, []);
  assert.equal((await askFriend()).code, 409);
  (await GuardianRequest.findById(_id)).answeredAt = longAgo();
  assert.equal((await askFriend()).code, 200);
  assert.equal((await list(friend)).received.length, 1);
});

test('a request that was taken back cannot be accepted', async () => {
  const { _id } = (await askFriend()).body.sent[0];
  await call(api.removeGuardianRequest, me, { params: { id: _id } });
  assert.equal((await answer(friend, _id, true)).code, 404);
  assert.equal(me.guardians.length, 0);
});

test('three guardians at most, counting those who have not answered', async () => {
  me.guardians = [{ name: 'Mother', phone: '01755555555' }, { name: 'Father', phone: '01766666666' }];
  const { _id } = (await askFriend()).body.sent[0];
  assert.equal((await ask(me, { userId: String(person('Rafi')._id) })).code, 409);
  // The place went to somebody else in the meantime.
  me.guardians.push({ name: 'Brother', phone: '01777777777' });
  assert.equal((await answer(friend, _id, true)).code, 409);
  assert.equal(me.guardians.length, 3);
  assert.equal((await list(friend)).received.length, 1);
});

test('nobody can ask themselves, staff, or someone who is a guardian already', async () => {
  const staff = person('Staff', { role: 'operator' });
  for (const userId of [String(me._id), String(staff._id), 'x', { $ne: '' }]) assert.ok((await ask(me, { userId })).code >= 400, String(userId));
  await answer(friend, (await askFriend()).body.sent[0]._id, true);
  assert.equal((await askFriend()).code, 409);
});

test('guardians from before stay, can change and can leave', async () => {
  me.guardians = [{ user: friend._id, name: 'Sadia', relationship: 'Family' }, { name: 'Sadia', email: 'SADIA@example.com' }, { name: 'Mother', phone: '01755555555' }];
  const kept = me.guardians.map(({ _id }) => ({ _id: String(_id), relationship: 'Friend' }));
  assert.equal((await call(updateProfile, me, { body: { guardians: kept } })).code, 200);
  assert.equal(me.guardians.length, 3);
  await call(api.stopBeingGuardian, friend, { params: { id: String(me._id) } });
  assert.deepEqual(me.guardians.map(({ name }) => name), ['Mother']);
  assert.equal(await isWatcher(friend, me._id), false);
  assert.deepEqual((await list(me)).sent.map(({ name, status }) => [name, status]), [['Sadia', 'stopped']]);
  assert.equal((await call(api.stopBeingGuardian, friend, { params: { id: String(me._id) } })).code, 404);
});

test('someone without an account says yes behind a link', async () => {
  const { body } = await ask(me, { name: 'Mother', phone: '01755 555123', relationship: 'Family' });
  const token = body.linkId;
  assert.match(token, /^[a-f0-9]{40}$/);
  assert.deepEqual(getGuardianContacts(me).phones, []);
  const page = (await openLink(token)).body;
  assert.deepEqual([page.status, page.commuter.name, page.phoneEnd], ['waiting', 'Nadia', '123']);
  assert.ok(!JSON.stringify(page).includes('01755'));

  assert.equal((await answerLink(token, true)).body.status, 'accepted');
  assert.deepEqual(getGuardianContacts(me).phones, ['01755 555123']);
  await answerLink(token, true);
  assert.equal(me.guardians.length, 1);

  // They change their mind, twice.
  assert.equal((await answerLink(token, false)).body.status, 'stopped');
  assert.equal(me.guardians.length, 0);
  assert.equal((await list(me)).sent[0].status, 'stopped');
  assert.equal((await answerLink(token, true)).body.status, 'accepted');

  // The commuter takes them off: the old link cannot bring them back.
  await call(updateProfile, me, { body: { guardians: [] } });
  assert.equal((await openLink(token)).body.status, 'over');
  assert.equal((await answerLink(token, true)).code, 409);
  assert.equal(me.guardians.length, 0);
});

test('a link needs a name and a number that nobody else has', async () => {
  for (const body of [{ name: '', phone: '01755555555' }, { name: 'Mother', phone: '0175' }, { name: 'Mother', phone: 'call me 01755555555' }, { name: 'Me', phone: '+8801700000000' }]) {
    assert.equal((await ask(me, body)).code, 400, JSON.stringify(body));
  }
  assert.equal((await ask(me, { name: 'S', phone: '01711234567' })).code, 409);
  assert.equal((await ask(me, { name: 'Mother', phone: '01755555555' })).code, 200);
  assert.equal((await ask(me, { name: 'Mother', phone: '+8801755555555' })).code, 409);
  for (const token of ['x', '', { $ne: '' }, `${me._id}_${friend._id}`]) assert.equal((await openLink(token)).code, 404);
});

test('a link that was taken back is dead', async () => {
  const { linkId } = (await ask(me, { name: 'Mother', phone: '01755555555' })).body;
  await call(api.removeGuardianRequest, me, { params: { id: linkId } });
  assert.equal((await openLink(linkId)).code, 404);
  assert.equal((await answerLink(linkId, true)).code, 404);
  assert.equal(me.guardians.length, 0);
});
