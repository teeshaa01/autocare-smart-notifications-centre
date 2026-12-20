const crypto = require('crypto');
const Notification = require('../models/Notification');
const UserPreference = require('../models/UserPreference');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const {
  CATEGORY_TO_PREFERENCE_KEY,
  DEFAULT_PREFERENCES,
  NOTIFICATION_CHANNELS,
} = require('../utils/constants');
const { sendInAppNotification } = require('./inAppService');
const { sendEmailNotification } = require('./emailService');
const { sendPushNotification } = require('./pushService');

async function getOrCreatePreferences(userId) {
  let prefs = await UserPreference.findOne({ userId });
  if (!prefs) {
    prefs = await UserPreference.create({ userId, ...DEFAULT_PREFERENCES });
  }
  return prefs;
}

async function getUnreadCount(userId) {
  return Notification.countDocuments({ userId, inAppVisible: true, isRead: false });
}

function evaluateChannelEligibility({ preferences, category, requestedChannels }) {
  const categoryKey = CATEGORY_TO_PREFERENCE_KEY[category];
  const masterOn = Boolean(preferences.masterEnabled);
  const categoryOn = categoryKey ? Boolean(preferences[categoryKey]) : true;

  const evaluate = (channelName, channelFlag) => {
    if (!requestedChannels.includes(channelName)) {
      return { enabled: false, reason: `Channel "${channelName}" was not requested for this notification.` };
    }
    if (!masterOn) {
      return { enabled: false, reason: 'Skipped because master notification toggle is disabled.' };
    }
    if (!categoryOn) {
      return { enabled: false, reason: `Skipped because "${category}" preference is disabled.` };
    }
    if (!preferences[channelFlag]) {
      return { enabled: false, reason: `Skipped because ${channelName} channel is disabled in preferences.` };
    }
    return { enabled: true, reason: '' };
  };

  return {
    masterOn,
    categoryOn,
    inApp: evaluate('in-app', 'inAppEnabled'),
    email: evaluate('email', 'emailEnabled'),
    push: evaluate('push', 'pushEnabled'),
  };
}

/**
 * Central Server-Side Channel Fan-Out Service
 *
 * 1. Loads target user & their notification preferences from MongoDB.
 * 2. Evaluates master, category, and per-channel permissions.
 * 3. Persists the Notification document with accurate channel visibility.
 * 4. Fans out concurrently to enabled channels (In-App via Socket.IO, Email, Push).
 * 5. Updates exact delivery statuses (`delivered`, `simulated`, `skipped`, `failed`).
 */
async function dispatchNotification({
  userId,
  createdBy = null,
  title,
  message,
  category,
  channel,
  channels,
  priority = 'normal',
  vehicleInformation = {},
  metadata = {},
}) {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, 'Target user not found.');
  }

  const preferences = await getOrCreatePreferences(user._id);

  // If caller explicitly passed channels[], use that; otherwise fan-out across all channels
  const requestedChannels =
    Array.isArray(channels) && channels.length > 0
      ? [...new Set(channels)]
      : NOTIFICATION_CHANNELS;

  const primaryChannel = channel || requestedChannels[0] || 'in-app';
  const eligibility = evaluateChannelEligibility({ preferences, category, requestedChannels });

  const now = new Date();
  const initialDeliveryStatus = {
    inApp: eligibility.inApp.enabled
      ? { status: 'pending', timestamp: now, note: 'Queued for real-time in-app broadcast.' }
      : { status: 'skipped', timestamp: now, note: eligibility.inApp.reason, targetCount: 0 },
    email: eligibility.email.enabled
      ? { status: 'pending', timestamp: now, note: 'Queued for email dispatch.' }
      : { status: 'skipped', timestamp: now, note: eligibility.email.reason, targetCount: 0 },
    push: eligibility.push.enabled
      ? { status: 'pending', timestamp: now, note: 'Queued for web push dispatch.' }
      : { status: 'skipped', timestamp: now, note: eligibility.push.reason, targetCount: 0 },
  };

  const eventId = `evt_${crypto.randomUUID()}`;

  // Step 1: Save notification in MongoDB
  const notification = await Notification.create({
    userId: user._id,
    createdBy: createdBy || user._id,
    title: title.trim(),
    message: message.trim(),
    category,
    channel: primaryChannel,
    channels: requestedChannels,
    priority,
    isRead: false,
    inAppVisible: eligibility.inApp.enabled,
    vehicleInformation,
    deliveryStatus: initialDeliveryStatus,
    eventId,
    metadata,
  });

  const activeChannels = [];
  if (eligibility.inApp.enabled) activeChannels.push('in-app');
  if (eligibility.email.enabled) activeChannels.push('email');
  if (eligibility.push.enabled) activeChannels.push('push');

  // Step 2: Execute external channel fan-out (Email & Push) in parallel
  const [emailResult, pushResult] = await Promise.all([
    eligibility.email.enabled
      ? sendEmailNotification({ user, notification })
      : Promise.resolve(initialDeliveryStatus.email),
    eligibility.push.enabled
      ? sendPushNotification({ user, notification })
      : Promise.resolve(initialDeliveryStatus.push),
  ]);

  // Step 3: Compute unread count AFTER saving, then broadcast in-app via Socket.IO if enabled
  const unreadCount = await getUnreadCount(user._id);

  let inAppResult = initialDeliveryStatus.inApp;
  if (eligibility.inApp.enabled) {
    notification.deliveryStatus.email = emailResult;
    notification.deliveryStatus.push = pushResult;
    // Prepare payload including email/push statuses so real-time clients see accurate audit immediately
    const payloadObj = notification.toObject();
    payloadObj.deliveryStatus.inApp = {
      status: 'delivered',
      timestamp: new Date(),
      note: 'Dispatched via Socket.IO.',
    };
    inAppResult = await sendInAppNotification({
      userId: user._id,
      notification: payloadObj,
      unreadCount,
    });
  } else {
    console.log(
      `[Dispatcher] In-app delivery skipped for ${user.email}: ${eligibility.inApp.reason}`
    );
  }

  // Step 4: Persist final delivery audit statuses
  notification.deliveryStatus = {
    inApp: inAppResult,
    email: emailResult,
    push: pushResult,
  };
  await notification.save();

  return {
    notification,
    unreadCount,
    fanOutSummary: {
      masterEnabled: eligibility.masterOn,
      categoryEnabled: eligibility.categoryOn,
      requestedChannels,
      activeChannels,
      skippedChannels: requestedChannels.filter((c) => !activeChannels.includes(c)),
      deliveryStatus: notification.deliveryStatus,
    },
  };
}

module.exports = {
  dispatchNotification,
  getOrCreatePreferences,
  getUnreadCount,
  evaluateChannelEligibility,
};
