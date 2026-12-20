const { emitToUser } = require('../socket/socketManager');

/**
 * Delivers an in-app notification in real time through Socket.IO
 * to all authenticated sessions of the target user.
 */
async function sendInAppNotification({ userId, notification, unreadCount }) {
  const timestamp = new Date();
  try {
    const result = emitToUser(userId, 'notification:new', {
      eventId: notification.eventId,
      notification,
      unreadCount,
      serverTimestamp: timestamp.toISOString(),
    });

    return {
      status: 'delivered',
      timestamp,
      targetCount: result.recipientCount,
      note: result.note,
    };
  } catch (err) {
    console.error('[InAppService] Error emitting notification:', err.message);
    return {
      status: 'failed',
      timestamp,
      targetCount: 0,
      note: `In-app broadcast failed: ${err.message}`,
    };
  }
}

function broadcastNotificationRead({ userId, notification, unreadCount, eventId }) {
  return emitToUser(userId, 'notification:read', {
    eventId,
    notificationId: String(notification._id),
    isRead: notification.isRead,
    readAt: notification.readAt,
    updatedAt: notification.updatedAt,
    unreadCount,
    serverTimestamp: new Date().toISOString(),
  });
}

function broadcastAllRead({ userId, modifiedCount, unreadCount, category, eventId }) {
  return emitToUser(userId, 'notification:all-read', {
    eventId,
    modifiedCount,
    unreadCount,
    category: category || null,
    serverTimestamp: new Date().toISOString(),
  });
}

function broadcastNotificationDeleted({ userId, notificationId, unreadCount, eventId }) {
  return emitToUser(userId, 'notification:deleted', {
    eventId,
    notificationId: String(notificationId),
    unreadCount,
    serverTimestamp: new Date().toISOString(),
  });
}

function broadcastPreferencesUpdated({ userId, preferences, eventId }) {
  return emitToUser(userId, 'preferences:updated', {
    eventId,
    preferences,
    serverTimestamp: new Date().toISOString(),
  });
}

module.exports = {
  sendInAppNotification,
  broadcastNotificationRead,
  broadcastAllRead,
  broadcastNotificationDeleted,
  broadcastPreferencesUpdated,
};
