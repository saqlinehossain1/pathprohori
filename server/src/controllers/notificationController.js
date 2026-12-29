import mongoose from 'mongoose';
import Notification from '../models/Notification.js';
import { findWatchedPhones } from '../services/alertAudience.js';

const MAX_READ_AT_ONCE = 100;

export const getNotifications = async (req, res, next) => {
  try {
    const rawLimit = parseInt(req.query?.limit, 10);
    const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 50) : 30;
    const query = { recipientId: req.user._id };

    if (req.query?.before) {
      const beforeDate = new Date(req.query.before);
      if (!Number.isNaN(beforeDate.getTime())) {
        query.createdAt = { $lt: beforeDate };
      }
    }

    const notifications = await Notification.find(query)
      .sort({ createdAt: -1 })
      .limit(limit);

    // The warnings matter more than the numbers, so a failed lookup must not hide them.
    const senderIds = [...new Set(notifications.map(({ senderId }) => String(senderId)))];
    const phones = await findWatchedPhones(req.user, senderIds).catch((error) => {
      console.error('[Notifications] Phone numbers were not found:', error.message);
      return {};
    });
    res.json(
      notifications.map((notification) => ({
        ...notification.toObject(),
        commuterPhone: phones[String(notification.senderId)],
      }))
    );
  } catch (error) {
    next(error);
  }
};

// @desc    Mark several of my notifications as read
// @route   PATCH /api/notifications/read
export const markNotificationsRead = async (req, res, next) => {
  try {
    const { ids } = req.body || {};
    const isValid =
      Array.isArray(ids) &&
      ids.length <= MAX_READ_AT_ONCE &&
      ids.every((id) => typeof id === 'string' && mongoose.isValidObjectId(id));
    if (!isValid) return res.status(400).json({ message: 'Send a list of notification ids.' });

    await Notification.updateMany({ _id: { $in: ids }, recipientId: req.user._id }, { $set: { isRead: true } });
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
};

export const markNotificationRead = async (req, res, next) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, recipientId: req.user._id },
      { isRead: true },
      { new: true }
    );
    if (!notification) return res.status(404).json({ message: 'Notification not found.' });
    res.json(notification);
  } catch (error) {
    next(error);
  }
};

export const resolveNotification = async (req, res, next) => {
  try {
    const now = new Date();
    const fortyEightHoursLater = new Date(now.getTime() + 48 * 60 * 60 * 1000);
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, recipientId: req.user._id },
      { isRead: true, resolvedAt: now, expiresAt: fortyEightHoursLater },
      { new: true }
    );
    if (!notification) return res.status(404).json({ message: 'Notification not found.' });
    res.json(notification);
  } catch (error) {
    next(error);
  }
};
