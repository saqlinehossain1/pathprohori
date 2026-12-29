// Sign-in, passwords, finding people, pictures and limits.
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { add, call, Incident, reset, uploads, User } from './fakes.mjs';

const auth = await import('../src/controllers/authController.js');
const { deleteImage, uploadImage } = await import('../src/controllers/uploadController.js');
const { createIncident } = await import('../src/controllers/incidentController.js');
const { limit } = await import('../src/middleware/limits.js');
const { createToken, findSignedIn } = await import('../src/services/signInService.js');
const { ownPicture, pictureFolder } = await import('../src/services/pictureService.js');

const PASSWORD = 'account-password';
let me;
let friend;
const search = async (q) => {
  let found;
  await auth.searchUsers({ query: { q }, user: me }, { json: (value) => (found = value) }, (error) => { throw error; });
  return found.map(({ name }) => name);
};
const pictureOf = (person, name = 'a.jpg') => `https://res.cloudinary.com/test/image/upload/v1/${pictureFolder(person._id)}/${name}`;

beforeEach(() => {
  reset();
  me = add(User, { name: 'Me', email: 'me@example.com', password: bcrypt.hashSync(PASSWORD, 4) });
  friend = add(User, { name: 'Sadia', email: 'sadia@example.com', phone: '+880 1711-234567', password: 'x'.repeat(8), role: 'guardian' });
});

test('only a full email or phone number finds a person, and nothing private comes back', async () => {
  for (const q of ['Sadia', 'sadia@', 'example.com', '.*', '1711', '01711', '', { $ne: '' }]) assert.deepEqual(await search(q), [], String(q));
  for (const q of ['sadia@example.com', 'SADIA@example.com ', '01711234567', '+8801711234567', '8801711 234567']) assert.deepEqual(await search(q), ['Sadia'], q);
  let found;
  await auth.searchUsers({ query: { q: 'sadia@example.com' }, user: me }, { json: (value) => (found = value) });
  assert.deepEqual(Object.keys(found[0]).sort(), ['_id', 'avatarUrl', 'hasPhone', 'name']);
});

test('saving the profile never adds a guardian, with or without an account', async () => {
  for (const one of [{ user: String(friend._id), name: 'Sadia' }, { name: 'Stranger', phone: '01888888888' }, { email: 'nobody@example.com' }]) {
    assert.equal((await call(auth.updateProfile, me, { body: { guardians: [one] } })).code, 400);
  }
  assert.equal(me.guardians.length, 0);
});

test('a guardian who was saved without an account stays', async () => {
  me.guardians = [{ name: 'Mother', phone: '01755555555', relationship: 'Family' }];
  await call(auth.updateProfile, me, { body: { guardians: [{ _id: String(me.guardians[0]._id), relationship: 'Friend' }] } });
  assert.deepEqual([me.guardians[0].name, me.guardians[0].phone, me.guardians[0].relationship], ['Mother', '01755555555', 'Friend']);
});

test('odd data at sign-in and sign-up is refused', async () => {
  assert.equal((await call(auth.registerUser, null, { body: { name: 'A', email: { $gt: '' }, password: PASSWORD } })).code, 400);
  assert.equal((await call(auth.registerUser, null, { body: { name: 'A', email: 'a@example.com', password: 'short' } })).code, 400);
  const { code, body } = await call(auth.registerUser, null, { body: { name: 'A', email: 'a@example.com', password: PASSWORD, role: 'admin' } });
  assert.deepEqual([code, body.role, body.emergencyPhrase], [201, 'commuter', '']);
});

test('signing out everywhere ends older sign-ins and keeps the new one', async () => {
  const old = jwt.sign({ id: me._id, iat: Math.floor(Date.now() / 1000) - 60 }, 'test');
  assert.ok(await findSignedIn(old));
  assert.equal((await call(auth.changePassword, me, { body: { currentPassword: 'wrong' } })).code, 403);
  assert.ok(await findSignedIn(old));
  const { code, body } = await call(auth.changePassword, me, { body: { currentPassword: PASSWORD } });
  assert.equal(code, 200);
  assert.equal(await findSignedIn(old), null);
  assert.ok(await findSignedIn(body.token));
  assert.equal(await findSignedIn('broken'), null);
  assert.ok(createToken(me._id));
});

test('only real pictures are taken, into a folder of their own', async () => {
  for (const image of ['data:text/html;base64,PGI+', 'data:image/svg+xml;base64,PGI+', 'https://example.com/a.jpg', { a: 1 }, undefined]) {
    assert.equal((await call(uploadImage, me, { body: { image, folder: 'x' } })).code, 400);
  }
  assert.equal((await call(uploadImage, me, { body: { image: 'data:image/jpeg;base64,AAAA', folder: 'x' } })).code, 200);
  assert.equal(uploads.at(-1).folder, pictureFolder(me._id));
});

test("nobody deletes or attaches another person's picture", async () => {
  assert.equal((await call(deleteImage, me, { body: { url: pictureOf(friend) } })).code, 403);
  assert.equal(ownPicture(me._id, pictureOf(me)), pictureOf(me));
  assert.equal(ownPicture(me._id, pictureOf(friend)), '');
  assert.equal(ownPicture(me._id, 'https://old/picture.jpg', 'https://old/picture.jpg'), 'https://old/picture.jpg');
  await call(createIncident, me, { body: { title: 'T', description: 'D', latitude: 23.8, longitude: 90.4, imageUrl: pictureOf(friend) } }).catch(() => {});
  assert.equal((await Incident.findOne({ title: 'T' }))?.imageUrl || '', '');
});

test('a limit counts each person alone and says how long to wait', () => {
  const guard = limit({ max: 2, minutes: 1 });
  const ask = (id) => {
    let code = 200;
    guard({ user: { _id: id }, headers: {} }, { status: (value) => ((code = value), { json() {} }) }, () => {});
    return code;
  };
  assert.deepEqual([ask('a'), ask('a'), ask('a'), ask('b')], [200, 200, 429, 200]);
});
