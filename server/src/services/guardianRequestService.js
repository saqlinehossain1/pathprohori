import crypto from 'crypto';
import mongoose from 'mongoose';
import { getIO } from '../socket.js';
import { GuardianRequest } from '../models/GuardianRequest.js';
import { User } from '../models/User.js';
import { chose } from './alertAudience.js';
import { findByContact } from './personSearch.js';
import { pushToPerson } from './pushService.js';
import { formatPhoneNumber } from './twilioService.js';

export const MAX_GUARDIANS = 3;
// Someone who said no is not asked again and again.
const ASK_AGAIN_MS = 24 * 60 * 60 * 1000;

const refuse = (status, message, more) => Object.assign(new Error(message), { refusal: { status, body: { message, ...more } } });
const same = (one, other) => String(one) === String(other);
const pairId = (from, to) => `${from}_${to}`;
const isGuardianOf = (commuter, userId) => commuter.guardians.some(({ user }) => user && same(user, userId));

/** The open app of this person loads its guardians again. */
const tellApp = (userId) => getIO()?.to(`user_${userId}`).emit('GUARDIANS_CHANGED', {});

const WORDS = {
  asked: (name) => ['আপনাকে guardian হতে বলেছে / Guardian request', `${name} আপনাকে guardian হিসেবে চান। ${name} wants you as a guardian. Open the app to answer.`, '/notifications'],
  accepted: (name) => ['রাজি হয়েছেন / They said yes', `${name} এখন আপনার অ্যালার্ম পাবেন। ${name} gets your alarm now.`, '/profile'],
  refused: (name) => ['রাজি হননি / They said no', `${name} আপনার অ্যালার্ম পাবেন না। ${name} will not get your alarm. Ask someone else.`, '/profile'],
  stopped: (name) => ['একজন guardian কমে গেল / You lost a guardian', `${name} আর আপনার অ্যালার্ম পাবেন না। ${name} no longer gets your alarm. Ask someone else.`, '/profile'],
};

/** Never throws and need not be awaited: an answer counts also when no message gets through. */
const tell = async (userId, kind, name) => {
  try {
    tellApp(userId);
    const person = await User.findById(userId).select('pushSubscription pushSubscriptions');
    const [title, body, url] = WORDS[kind](name || 'Someone');
    await pushToPerson(person, { title, body, url, tag: `guardian-${kind}-${userId}` });
  } catch (error) {
    console.error('[Guardian request] Nobody was told:', error.message);
  }
};

const byId = (people) => new Map(people.map((person) => [String(person._id), person]));

/** Whom I asked, who asked me, and whose alarm I get. */
export const listFor = async (user) => {
  const [asked, received, watching] = await Promise.all([
    GuardianRequest.find({ from: user._id, status: { $ne: 'accepted' }, isHidden: { $ne: true } }).sort({ createdAt: 1 }),
    GuardianRequest.find({ to: user._id, status: 'waiting' }).sort({ createdAt: 1 }),
    User.find(chose(user)).select('name avatarUrl'),
  ]);
  const people = byId(await User.find({ _id: { $in: [...asked.map(({ to }) => to).filter(Boolean), ...received.map(({ from }) => from)] } }).select('name avatarUrl'));
  return {
    sent: asked.map(({ _id, to, name, phone, relationship, status }) => {
      const person = to && people.get(String(to));
      return { _id, name: person?.name || name || 'Guardian', avatarUrl: person?.avatarUrl || '', relationship, status, ...(!to && { phone, isLink: true }) };
    }),
    received: received.filter(({ from }) => people.has(String(from))).map(({ _id, from }) => {
      const { name, avatarUrl } = people.get(String(from));
      return { _id, name, avatarUrl };
    }),
    watching: watching.filter(({ _id }) => !same(_id, user._id)).map(({ _id, name, avatarUrl }) => ({ _id, name, avatarUrl })),
  };
};

const checkRoom = async (commuter) => {
  const waiting = await GuardianRequest.find({ from: commuter._id, status: 'waiting' });
  if (commuter.guardians.length + waiting.length >= MAX_GUARDIANS) throw refuse(409, `You can have ${MAX_GUARDIANS} guardians, with those who have not answered yet.`);
  return waiting;
};

/** Asks someone who has an account. */
export const askPerson = async (userId, toId, relationship) => {
  const isAllowed = mongoose.isValidObjectId(toId) && !same(toId, userId);
  const person = isAllowed && (await User.findOne({ _id: toId, role: { $in: ['commuter', 'guardian'] } }).select('name'));
  if (!person) throw refuse(404, 'This person was not found. Search again.');
  const commuter = await User.findById(userId).select('name guardians');
  if (isGuardianOf(commuter, person._id)) throw refuse(409, `${person.name} is already your guardian.`);

  const _id = pairId(commuter._id, person._id);
  const before = await GuardianRequest.findById(_id);
  if (before?.status === 'waiting') return;
  if (['refused', 'stopped'].includes(before?.status) && Date.now() - new Date(before.answeredAt) < ASK_AGAIN_MS) {
    throw refuse(409, `${person.name} said no. You can ask again tomorrow.`);
  }
  await checkRoom(commuter);
  if (before) {
    await GuardianRequest.updateOne({ _id }, { $set: { status: 'waiting', isHidden: false, relationship, guardianId: new mongoose.Types.ObjectId() } });
  } else {
    try {
      await GuardianRequest.create({ _id, from: commuter._id, to: person._id, relationship });
    } catch (error) {
      // Two taps at the same moment: the first one is already there.
      if (error.code !== 11000) throw error;
      return;
    }
  }
  tell(person._id, 'asked', commuter.name);
};

/** Makes a link for someone who has no account. The commuter sends it, we send nothing. */
export const askByLink = async (userId, { name, phone, relationship }) => {
  const digits = phone.replace(/\D/g, '');
  if (!name) throw refuse(400, 'Type their name.');
  if (digits.length < 10 || digits.length > 15 || !/^[+\d\s()-]+$/.test(phone)) throw refuse(400, 'Type their full phone number.');
  const [person] = await findByContact(phone, userId);
  if (person) throw refuse(409, 'Someone with this number has an account. Search for the number and send a request.');
  const commuter = await User.findById(userId).select('name phone guardians');
  const number = formatPhoneNumber(phone);
  if (commuter.phone && formatPhoneNumber(commuter.phone) === number) throw refuse(400, 'This is your own number.');
  const waiting = await checkRoom(commuter);
  if ([...commuter.guardians, ...waiting].some((one) => one.phone && formatPhoneNumber(one.phone) === number)) throw refuse(409, 'You already asked this number.');
  const _id = crypto.randomBytes(20).toString('hex');
  await GuardianRequest.create({ _id, from: commuter._id, name, phone, relationship });
  return _id;
};

const accept = async (request, statuses) => {
  const { _id, from, to, guardianId, relationship, status, answeredAt } = request;
  const person = to && (await User.findById(to).select('name phone email avatarUrl'));
  const { name, phone, email, avatarUrl } = person || request;
  const guardian = to ? { _id: guardianId, user: to, name, phone, email, avatarUrl, relationship } : { _id: guardianId, name, phone, relationship };

  // Taken first, so a request that is taken back at the same moment cannot still be accepted.
  const { matchedCount } = await GuardianRequest.updateOne({ _id, status: { $in: statuses } }, { $set: { status: 'accepted', answeredAt: new Date() } });
  if (!matchedCount) throw refuse(409, 'This request has changed. Load the page again.');
  const added = await User.updateOne(
    { _id: from, 'guardians.2': { $exists: false }, ...(to && { 'guardians.user': { $ne: to } }) },
    // __v: saving an old copy of the profile at this moment then fails, instead of dropping the new guardian.
    { $push: { guardians: guardian }, $inc: { __v: 1 } }
  );
  if (!added.matchedCount) {
    const commuter = await User.findById(from).select('guardians');
    if (!commuter || !to || !isGuardianOf(commuter, to)) {
      await GuardianRequest.updateOne({ _id }, { $set: { status, answeredAt } });
      throw refuse(409, `They already have ${MAX_GUARDIANS} guardians, so you were not added.`);
    }
  }
  tell(from, 'accepted', name);
};

const setNo = async (request, status, name) => {
  await GuardianRequest.updateOne({ _id: request._id }, { $set: { status, answeredAt: new Date(), isHidden: false } });
  tell(request.from, status, name);
};

/** The answer of someone with an account. */
export const answer = async (user, id, isYes) => {
  const request = await GuardianRequest.findOne({ _id: String(id), to: user._id, status: 'waiting' });
  if (!request) throw refuse(404, 'This request is not there any more.');
  if (isYes) await accept(request, ['waiting']);
  else await setNo(request, 'refused', user.name);
};

/** The commuter takes a request back, or puts a no away. */
export const removeRequest = async (userId, id) => {
  const mine = { _id: String(id), from: userId };
  const request = await GuardianRequest.findOne(mine);
  if (!request) return;
  const { deletedCount } = await GuardianRequest.deleteMany({ ...mine, status: 'waiting' });
  if (!deletedCount) await GuardianRequest.updateOne({ ...mine, status: { $in: ['refused', 'stopped'] } }, { $set: { isHidden: true } });
  if (request.to) tellApp(request.to);
};

/** A guardian no longer wants this commuter's alarm. The commuter is told, so nobody counts on them. */
export const stopWatching = async (user, commuterId) => {
  const commuter = mongoose.isValidObjectId(commuterId) && (await User.findOne({ _id: commuterId, ...chose(user) }).select('name'));
  if (!commuter) throw refuse(404, 'You are not their guardian any more.');
  const [{ 'guardians.user': id }, { 'guardians.email': email }] = chose(user).$or;
  await User.updateOne({ _id: commuter._id }, { $pull: { guardians: { user: id } } });
  // Added by email, before they had an account.
  await User.updateOne({ _id: commuter._id }, { $pull: { guardians: { email } } });
  const _id = pairId(commuter._id, user._id);
  if (!(await GuardianRequest.findById(_id))) await GuardianRequest.create({ _id, from: commuter._id, to: user._id });
  await setNo({ _id, from: commuter._id }, 'stopped', user.name);
};

const findLink = async (token) => {
  const request = /^[a-f0-9]{40}$/.test(token) && (await GuardianRequest.findById(token));
  if (!request || request.isHidden) return null;
  const commuter = await User.findById(request.from).select('name avatarUrl guardians');
  return commuter && { request, commuter, isIn: commuter.guardians.some(({ _id }) => same(_id, request.guardianId)) };
};

/** What the page behind a link shows. Anyone with the link can read it, so never the whole number. */
export const readLink = async (token) => {
  const found = await findLink(token);
  if (!found) throw refuse(404, 'This link does not work any more.');
  const { request, commuter, isIn } = found;
  return {
    status: request.status === 'accepted' && !isIn ? 'over' : request.status,
    commuter: { name: commuter.name, avatarUrl: commuter.avatarUrl },
    name: request.name,
    phoneEnd: request.phone.replace(/\D/g, '').slice(-3),
  };
};

/** Yes or no from the page behind a link. It also works later, for someone who changes their mind. */
export const answerLink = async (token, isYes) => {
  const found = await findLink(token);
  if (!found) throw refuse(404, 'This link does not work any more.');
  const { request, isIn } = found;
  if (request.status === 'accepted' && !isIn) throw refuse(409, 'They took you off their list.');
  if (isYes && !isIn) await accept(request, ['waiting', 'refused', 'stopped']);
  if (!isYes && isIn) {
    await User.updateOne({ _id: request.from }, { $pull: { guardians: { _id: request.guardianId } } });
    await setNo(request, 'stopped', request.name);
  } else if (!isYes && request.status === 'waiting') await setNo(request, 'refused', request.name);
  return readLink(token);
};
