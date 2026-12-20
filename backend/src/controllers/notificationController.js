const crypto = require('crypto');
const Notification = require('../models/Notification');
const ApiError = require('../utils/ApiError');
const {
  dispatchNotification,
  getUnreadCount,
} = require('../services/notificationDispatcher');
const {
  broadcastNotificationRead,
  broadcastAllRead,
  broadcastNotificationDeleted,
} = require('../services/inAppService');

async function getNotifications(req, res, next) {
  try {
    const {
      category,
      isRead,
      channel,
      search,
      since,
      page = 1,
      limit = 50,
    } = req.query;

    const filter = {
      userId: req.user._id,
      inAppVisible: true,
    };

    if (category && category !== 'All') {
      const categories = String(category)
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean);
      filter.category = categories.length === 1 ? categories[0] : { $in: categories };
    }

    if (isRead === 'true') {
      filter.isRead = true;
    } else if (isRead === 'false') {
      filter.isRead = false;
    }

    if (channel && channel !== 'all') {
      filter.$or = [{ channel }, { channels: channel }];
    }

    if (since) {
      const sinceDate = new Date(since);
      if (!Number.isNaN(sinceDate.getTime())) {
        filter.updatedAt = { $gte: sinceDate };
      }
    }

    if (search && search.trim()) {
      const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      const searchConditions = [
        { title: regex },
        { message: regex },
        { category: regex },
        { 'vehicleInformation.make': regex },
        { 'vehicleInformation.model': regex },
        { 'vehicleInformation.registrationNumber': regex },
        { 'vehicleInformation.jobCardId': regex },
      ];
      if (filter.$or) {
        filter.$and = [{ $or: filter.$or }, { $or: searchConditions }];
        delete filter.$or;
      } else {
        filter.$or = searchConditions;
      }
    }

    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(100, Math.max(1, Number(limit) || 50));
    const skip = (safePage - 1) * safeLimit;

    const [notifications, total, unreadCount] = await Promise.all([
      Notification.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(safeLimit)
        .lean(),
      Notification.countDocuments(filter),
      getUnreadCount(req.user._id),
    ]);

    res.status(200).json({
      success: true,
      data: notifications,
      meta: {
        total,
        unreadCount,
        page: safePage,
        limit: safeLimit,
        totalPages: Math.ceil(total / safeLimit) || 1,
        serverTime: new Date().toISOString(),
      },
    });
  } catch (err) {
    next(err);
  }
}

async function getNotificationStats(req, res, next) {
  try {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const baseFilter = { userId: req.user._id, inAppVisible: true };

    const [total, unread, today, categoryAgg, recentActivity] = await Promise.all([
      Notification.countDocuments(baseFilter),
      Notification.countDocuments({ ...baseFilter, isRead: false }),
      Notification.countDocuments({ ...baseFilter, createdAt: { $gte: startOfToday } }),
      Notification.aggregate([
        { $match: baseFilter },
        {
          $group: {
            _id: '$category',
            total: { $sum: 1 },
            unread: {
              $sum: { $cond: [{ $eq: ['$isRead', false] }, 1, 0] },
            },
          },
        },
        { $sort: { total: -1 } },
      ]),
      Notification.find(baseFilter)
        .sort({ updatedAt: -1 })
        .limit(6)
        .select('title category isRead channel deliveryStatus vehicleInformation createdAt updatedAt')
        .lean(),
    ]);

    const read = Math.max(0, total - unread);

    res.status(200).json({
      success: true,
      data: {
        total,
        unread,
        read,
        today,
        byCategory: categoryAgg.map((row) => ({
          category: row._id,
          total: row.total,
          unread: row.unread,
        })),
        recentActivity,
        serverTime: new Date().toISOString(),
      },
    });
  } catch (err) {
    next(err);
  }
}

async function getNotificationById(req, res, next) {
  try {
    const notification = await Notification.findById(req.params.id).lean();
    if (!notification) {
      throw new ApiError(404, 'Notification not found.');
    }

    // Permission check: users can only access their own notifications (unless admin)
    if (String(notification.userId) !== String(req.user._id) && req.user.role !== 'admin') {
      throw new ApiError(403, 'You do not have permission to view this notification.');
    }

    res.status(200).json({
      success: true,
      data: notification,
    });
  } catch (err) {
    next(err);
  }
}

async function createNotification(req, res, next) {
  try {
    const {
      userId,
      title,
      message,
      category,
      channel,
      channels,
      priority,
      vehicleInformation,
      metadata,
    } = req.body;

    // Permission check: non-admin users can only create notifications for themselves
    let targetUserId = req.user._id;
    if (userId) {
      if (String(userId) !== String(req.user._id) && req.user.role !== 'admin') {
        throw new ApiError(403, 'Only administrators can send notifications to other users.');
      }
      targetUserId = userId;
    }

    const result = await dispatchNotification({
      userId: targetUserId,
      createdBy: req.user._id,
      title,
      message,
      category,
      channel,
      channels,
      priority,
      vehicleInformation: vehicleInformation || {},
      metadata: metadata || {},
    });

    res.status(201).json({
      success: true,
      message: result.fanOutSummary.activeChannels.length
        ? 'Notification created and dispatched.'
        : 'Notification saved; all channels were skipped due to user preferences.',
      data: result.notification,
      meta: {
        unreadCount: result.unreadCount,
        fanOutSummary: result.fanOutSummary,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function markNotificationRead(req, res, next) {
  try {
    const notification = await Notification.findById(req.params.id);
    if (!notification) {
      throw new ApiError(404, 'Notification not found.');
    }

    // Strict ownership verification
    if (String(notification.userId) !== String(req.user._id)) {
      throw new ApiError(403, 'You can only update your own notifications.');
    }

    const desiredReadState =
      typeof req.body?.isRead === 'boolean' ? req.body.isRead : true;

    notification.isRead = desiredReadState;
    notification.readAt = desiredReadState ? new Date() : null;
    await notification.save();

    const unreadCount = await getUnreadCount(req.user._id);
    const eventId = `evt_${crypto.randomUUID()}`;

    broadcastNotificationRead({
      userId: req.user._id,
      notification,
      unreadCount,
      eventId,
    });

    res.status(200).json({
      success: true,
      message: desiredReadState ? 'Notification marked as read.' : 'Notification marked as unread.',
      data: notification,
      meta: {
        unreadCount,
        eventId,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function markAllAsRead(req, res, next) {
  try {
    const category = req.body?.category;
    const filter = {
      userId: req.user._id,
      inAppVisible: true,
      isRead: false,
    };

    if (category && category !== 'All') {
      const categories = String(category)
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean);
      filter.category = categories.length === 1 ? categories[0] : { $in: categories };
    }

    const now = new Date();
    const updateResult = await Notification.updateMany(filter, {
      $set: { isRead: true, readAt: now },
    });

    const unreadCount = await getUnreadCount(req.user._id);
    const eventId = `evt_${crypto.randomUUID()}`;

    broadcastAllRead({
      userId: req.user._id,
      modifiedCount: updateResult.modifiedCount,
      unreadCount,
      category: category && category !== 'All' ? category : null,
      eventId,
    });

    res.status(200).json({
      success: true,
      message: `${updateResult.modifiedCount} notification(s) marked as read.`,
      data: {
        modifiedCount: updateResult.modifiedCount,
        unreadCount,
      },
      meta: {
        eventId,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function deleteNotification(req, res, next) {
  try {
    const notification = await Notification.findById(req.params.id);
    if (!notification) {
      throw new ApiError(404, 'Notification not found.');
    }

    if (String(notification.userId) !== String(req.user._id)) {
      throw new ApiError(403, 'You can only delete your own notifications.');
    }

    await notification.deleteOne();
    const unreadCount = await getUnreadCount(req.user._id);
    const eventId = `evt_${crypto.randomUUID()}`;

    broadcastNotificationDeleted({
      userId: req.user._id,
      notificationId: notification._id,
      unreadCount,
      eventId,
    });

    res.status(200).json({
      success: true,
      message: 'Notification deleted successfully.',
      data: {
        deletedId: String(notification._id),
        unreadCount,
      },
      meta: {
        eventId,
      },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getNotifications,
  getNotificationStats,
  getNotificationById,
  createNotification,
  markNotificationRead,
  markAllAsRead,
  deleteNotification,
};
