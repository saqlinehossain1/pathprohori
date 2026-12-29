import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { Trip } from '../models/Trip.js';
import Notification from '../models/Notification.js';
import { forgetPhone, savePushAddress } from '../services/pushService.js';
import { parseCoords } from '../services/sosService.js';
import { hasOwnPin, loadUserWithPins, setPins } from '../services/alarmPinService.js';
import { clearTries, startTry, TOO_MANY_TRIES_MESSAGE } from '../services/tryLimit.js';
import { createToken } from '../services/signInService.js';
import { findByContact } from '../services/personSearch.js';
import { ownPicture } from '../services/pictureService.js';
import { hasOpenDuressAlert, toOwnerTrip, visibleActiveTripFilter } from '../services/duressViewService.js';

const MIN_PASSWORD_LENGTH = 8;
const isEmail = (value) => typeof value === 'string' && value.length <= 254 && /^\S+@\S+\.\S+$/.test(value.trim());
const textOf = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '');
const passwordProblem = (value) =>
  typeof value === 'string' && value.length >= MIN_PASSWORD_LENGTH ? '' : `Use at least ${MIN_PASSWORD_LENGTH} characters for your password.`;

// @desc    Register a new user (Commuter or Guardian). Operators and admins see everyone's
//          alerts, so nobody can give that role to themselves.
// @route   POST /api/auth/register
export const registerUser = async (req, res, next) => {
  try {
    const { email, password, role, gender } = req.body;
    const name = textOf(req.body.name, 80);
    if (!name || !isEmail(email)) return res.status(400).json({ message: 'Enter your name and a full email address.' });
    const problem = passwordProblem(password);
    if (problem) return res.status(400).json({ message: problem });

    if (await User.exists({ email: email.trim().toLowerCase() })) {
      return res.status(400).json({ message: 'User with this email already exists' });
    }

    const user = await User.create({
      name,
      email,
      password,
      role: role === 'guardian' ? 'guardian' : 'commuter',
      phone: textOf(req.body.phone, 20),
      gender: ['male', 'female', 'other'].includes(gender) ? gender : 'other',
      emergencyPhrase: textOf(req.body.emergencyPhrase, 60),
    });

    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone,
      gender: user.gender,
      emergencyPhrase: user.emergencyPhrase,
      avatarUrl: user.avatarUrl,
      token: createToken(user._id),
    });
  } catch (error) {
    next(error);
  }
};

const SECRET_FIELDS = [
  'password',
  'normalPin',
  'fakePin',
  'duressPin',
  'safetyPin',
  'pinTries',
  'pinBlockedUntil',
  'passwordTries',
  'passwordBlockedUntil',
];

// Helper to populate user and dynamically merge live guardian user profile data (latest name, phone, email, avatar)
export const getUserWithLiveGuardians = async (userId) => {
  const user = await User.findById(userId)
    .select('+normalPin +safetyPin')
    .populate('guardians.user', 'name email phone avatarUrl role gender');

  if (!user) return null;

  const userObj = user.toObject();

  // The phone learns only whether there is a PIN. That a second one can exist is never said here.
  userObj.hasNormalPin = hasOwnPin(user);
  for (const field of SECRET_FIELDS) delete userObj[field];

  if (Array.isArray(userObj.guardians)) {
    userObj.guardians = userObj.guardians.map((g) => {
      if (g.user && typeof g.user === 'object') {
        return {
          _id: g._id,
          user: g.user._id,
          name: g.user.name || g.name,
          email: g.user.email || g.email,
          phone: g.user.phone !== undefined && g.user.phone !== '' ? g.user.phone : g.phone,
          avatarUrl: g.user.avatarUrl !== undefined && g.user.avatarUrl !== '' ? g.user.avatarUrl : g.avatarUrl,
          relationship: g.relationship || 'Guardian',
        };
      }
      return g;
    });
  }

  return userObj;
};

// @desc    Authenticate user & get token
// @route   POST /api/auth/login
export const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (typeof email !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ message: 'Enter your email and password.' });
    }

    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        message: 'Database unavailable. Start MongoDB or update server/.env with a reachable MONGO_URI.',
      });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (user && (await user.matchPassword(password))) {
      const fullProfile = await getUserWithLiveGuardians(user._id);
      res.json({
        ...fullProfile,
        token: createToken(user._id),
      });
    } else {
      res.status(401).json({ message: 'Invalid email or password' });
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Get current user profile
// @route   GET /api/auth/me
export const getProfile = async (req, res, next) => {
  try {
    res.json(await getUserWithLiveGuardians(req.user._id));
  } catch (error) {
    next(error);
  }
};

// @desc    Find one person by their full email or full phone number, to add them as a guardian
// @route   GET /api/auth/search-users?q=
export const searchUsers = async (req, res, next) => {
  try {
    const people = await findByContact(req.query.q, req.user._id);
    // Whether there is a number matters for an SMS. The number itself is not shown.
    res.json(people.map(({ _id, name, avatarUrl, phone }) => ({ _id, name, avatarUrl, hasPhone: Boolean(phone) })));
  } catch (error) {
    next(error);
  }
};

// Whoever holds an open phone must not be able to set a PIN of their own. Returns a refusal or null.
const checkAccountPassword = async (user, password) => {
  if (typeof password !== 'string' || !password) {
    return { status: 403, body: { code: 'PASSWORD_NEEDED', message: 'Type your account password.' } };
  }
  const retryAfter = await startTry(user._id, 'password');
  if (retryAfter) return { status: 429, body: { message: TOO_MANY_TRIES_MESSAGE, retryAfter } };
  if (!(await user.matchPassword(password))) {
    return { status: 403, body: { code: 'WRONG_PASSWORD', message: 'This is not your account password.' } };
  }
  await clearTries(user._id, 'password');
  return null;
};

const guardianKey = (guardian) => String(guardian?.user?._id || guardian?.user || guardian?._id || '');

/**
 * The guardians to save: some of those there are, maybe with another relationship. A new one comes only from their own
 * yes (guardianRequestService.js), so for anyone else this returns null.
 */
const readGuardians = (user, sent) => {
  const chosen = new Map();
  for (const one of sent) {
    const key = guardianKey(one);
    const relationship = textOf(one?.relationship, 40) || 'Guardian';
    const saved = user.guardians.find((guardian) => guardianKey(guardian) === key || String(guardian._id) === key);
    if (!saved) return null;
    saved.relationship = relationship;
    chosen.set(guardianKey(saved), saved);
  }
  return [...chosen.values()];
};

// @desc    Update user profile & voice settings
// @route   PUT /api/auth/profile
export const updateProfile = async (req, res, next) => {
  try {
    const user = await loadUserWithPins(req.user._id);
    if (user) {
      const { normalPin, fakePin, currentPassword } = req.body;
      const emergencyPhrase = textOf(req.body.emergencyPhrase, 60);
      if (normalPin || fakePin || (emergencyPhrase && emergencyPhrase !== user.emergencyPhrase)) {
        const refusal = await checkAccountPassword(user, currentPassword);
        if (refusal) return res.status(refusal.status).json(refusal.body);
        const problem = await setPins(user, { normalPin, fakePin });
        if (problem) return res.status(400).json({ message: problem });
      }

      user.name = textOf(req.body.name, 80) || user.name;
      if (typeof req.body.phone === 'string') user.phone = textOf(req.body.phone, 20);
      if (['male', 'female', 'other'].includes(req.body.gender)) user.gender = req.body.gender;
      user.emergencyPhrase = emergencyPhrase || user.emergencyPhrase;

      if (typeof req.body.avatarUrl === 'string') {
        user.avatarUrl = ownPicture(user._id, req.body.avatarUrl, user.avatarUrl);
      }

      if (Array.isArray(req.body.guardians)) {
        if (req.body.guardians.length > 3) {
          return res.status(400).json({ message: 'You can link a maximum of 3 emergency guardians.' });
        }
        const guardians = readGuardians(user, req.body.guardians);
        if (!guardians) return res.status(400).json({ message: 'Not saved. A new guardian has to say yes first. Close the app, open it again and send them a request.' });
        user.guardians = guardians;
      }

      await user.save();
      const fullProfile = await getUserWithLiveGuardians(user._id);
      res.json(fullProfile);
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Change the password, or only sign out every other phone (no newPassword). Both need the password.
// @route   POST /api/auth/password
export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword, endpoint } = req.body;
    const user = await User.findById(req.user._id);
    const refusal = await checkAccountPassword(user, currentPassword);
    if (refusal) return res.status(refusal.status).json(refusal.body);
    if (newPassword !== undefined) {
      const problem = passwordProblem(newPassword);
      if (problem) return res.status(400).json({ message: problem });
      user.password = newPassword;
    }
    user.signInsFrom = new Date();
    await user.save();
    await forgetPhone(user._id, { except: endpoint });
    // The live connection of the other phones ends too. This one joins again with its new token.
    req.app.get('io')?.in(`user_${user._id}`).socketsLeave(`user_${user._id}`);
    res.json({ success: true, token: createToken(user._id) });
  } catch (error) {
    next(error);
  }
};

// @desc The public half of the push key. Phones need it to subscribe.
// @route GET /api/auth/push-key
export const getPushKey = (req, res) => res.json({ key: process.env.VAPID_PUBLIC_KEY || null });

// @desc Save Web Push subscription endpoint for user
// @route POST /api/auth/subscribe-push
export const subscribePush = async (req, res, next) => {
  try {
    const { subscription } = req.body;
    if (typeof subscription?.endpoint !== 'string' || !subscription.endpoint.startsWith('https://')) {
      return res.status(400).json({ message: 'Invalid push subscription object' });
    }

    await savePushAddress(req.user._id, subscription);
    res.json({ success: true, message: 'Web Push notification subscription saved' });
  } catch (error) {
    next(error);
  }
};

// @desc    This phone signs out, so it gets no more alerts of this account
// @route   POST /api/auth/unsubscribe-push
export const unsubscribePush = async (req, res, next) => {
  try {
    if (typeof req.body.endpoint === 'string') await forgetPhone(req.user._id, { only: req.body.endpoint });
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
};

// @desc    Update commuter's standalone safe/unsafe status & alert guardians
// @route   POST /api/auth/safety-status
export const updateUserSafetyStatus = async (req, res, next) => {
  try {
    const { safetyStatus, latitude, longitude, address } = req.body || {};
    if (!['SAFE', 'UNSAFE'].includes(safetyStatus)) {
      return res.status(400).json({ message: 'Safety status must be SAFE or UNSAFE.' });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const now = new Date();
    user.safetyStatus = safetyStatus;
    user.safetyStatusChangedAt = now;
    if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
      user.safetyStatusLocation = {
        latitude,
        longitude,
        address: address || '',
      };
    }
    await user.save();

    // Also sync with active trip if running
    const activeTrip = await Trip.findOne(visibleActiveTripFilter(user._id)).sort({ createdAt: -1 });

    if (activeTrip) {
      activeTrip.safetyStatus = safetyStatus;
      activeTrip.safetyStatusChangedAt = now;
      activeTrip.safetyStatusChangedBy = user._id;
      if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
        activeTrip.safetyStatusLocation = { lat: latitude, lng: longitude };
      }
      await activeTrip.save();
    }

    // Guardian and Operator notification dispatch
    const guardianRecipients = (user.guardians || [])
      .map((g) => g.user?._id || g.user)
      .filter(Boolean);

    const operatorRecipients = await User.find({
      role: { $in: ['operator', 'admin'] },
      _id: { $ne: user._id },
    }).select('_id');

    const recipients = [
      ...new Map(
        [...guardianRecipients, ...operatorRecipients.map((op) => op._id)].map((rId) => [
          String(rId),
          rId,
        ])
      ).values(),
    ];

    const io = req.app.get('io');

    if (safetyStatus === 'UNSAFE') {
      const sentCoords = parseCoords(latitude, longitude);
      const title = `⚠️ Commuter Feeling Unsafe: ${user.name}`;
      const message = `${user.name} reported feeling unsafe. Please check on them immediately.`;

      // Deduplicate: reuse an existing unresolved FEELING_UNSAFE warning for the same recipient + sender
      const sevenDaysLater = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
      const createdNotifications = await Promise.all(
        recipients.map((recipientId) =>
          Notification.findOneAndUpdate(
            {
              recipientId,
              senderId: user._id,
              notificationType: 'FEELING_UNSAFE',
              resolvedAt: { $exists: false },
            },
            {
              $set: {
                tripId: activeTrip?._id,
                type: 'WARNING',
                title,
                message,
                commuterName: user.name,
                senderName: user.name,
                destination: activeTrip?.destination || 'N/A',
                isRead: false,
                expiresAt: sevenDaysLater,
                location: sentCoords
                  ? { ...sentCoords, address: address || 'Commuter current location' }
                  : { address: 'Location unavailable' },
              },
            },
            { upsert: true, new: true, setDefaultsOnInsert: true }
          )
        )
      );

      if (io) {
        createdNotifications.forEach((notif) => {
          const payload = {
            id: notif._id,
            notificationId: notif._id,
            type: 'WARNING',
            notificationType: 'FEELING_UNSAFE',
            title,
            message,
            commuterName: user.name,
            commuterPhone: user.phone,
            senderName: user.name,
            senderId: user._id,
            tripId: activeTrip?._id,
            safetyStatus: 'UNSAFE',
            location: notif.location,
            timestamp: notif.createdAt || now,
          };

          // Emit exactly one notification event to the recipient's room
          io.to(`user_${notif.recipientId}`).emit('COMMUTER_FEELING_UNSAFE', payload);
          io.to(`user:${notif.recipientId}`).emit('COMMUTER_FEELING_UNSAFE', payload);
        });
      }
    } else if (!(await hasOpenDuressAlert(user._id))) {
      // Marked SAFE - Resolve all unresolved warnings for this commuter (expire in 48h)
      const fortyEightHoursLater = new Date(now.getTime() + 48 * 60 * 60 * 1000);
      await Notification.updateMany(
        { senderId: user._id, resolvedAt: { $exists: false } },
        { $set: { resolvedAt: now, isRead: true, expiresAt: fortyEightHoursLater } }
      );

      const safePayload = {
        commuterName: user.name,
        userId: user._id,
        safetyStatus: 'SAFE',
        timestamp: now,
        message: `${user.name} marked themselves safe.`,
      };

      if (io) {
        recipients.forEach((recipientId) => {
          // Not EMERGENCY_RESOLVED: this ends warnings only. An alarm that is still running needs a PIN.
          io.to(`user_${recipientId}`).emit('COMMUTER_MARKED_SAFE', safePayload);
        });
      }
    }

    res.json({
      success: true,
      safetyStatus: user.safetyStatus,
      safetyStatusLocation: user.safetyStatusLocation,
      safetyStatusChangedAt: user.safetyStatusChangedAt,
      activeTrip: toOwnerTrip(activeTrip) || null,
    });
  } catch (error) {
    next(error);
  }
};
