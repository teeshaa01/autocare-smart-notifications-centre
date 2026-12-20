const webpush = require('web-push');
const env = require('../config/env');
const PushSubscription = require('../models/PushSubscription');

let isVapidInitialized = false;

function ensureVapidConfigured() {
  if (!env.isVapidConfigured) return false;
  if (!isVapidInitialized) {
    webpush.setVapidDetails(env.vapid.subject, env.vapid.publicKey, env.vapid.privateKey);
    isVapidInitialized = true;
  }
  return true;
}

/**
 * Sends Web Push notifications to all active browser subscriptions for a user.
 * When VAPID keys or active subscriptions are missing, clearly reports
 * status: "simulated" (never falsely reporting "delivered").
 */
async function sendPushNotification({ user, notification }) {
  const timestamp = new Date();
  const vapidReady = ensureVapidConfigured();

  if (!vapidReady) {
    console.log(
      `[PushService][SIMULATED] VAPID keys not configured. Would push to ${user.email}: "${notification.title}"`
    );
    return {
      status: 'simulated',
      timestamp,
      targetCount: 0,
      note: 'VAPID keys not configured; Web Push delivery was simulated in development mode.',
    };
  }

  const subscriptions = await PushSubscription.find({ userId: user._id }).lean();
  if (subscriptions.length === 0) {
    console.log(
      `[PushService][SIMULATED] No active browser push subscriptions for ${user.email}.`
    );
    return {
      status: 'simulated',
      timestamp,
      targetCount: 0,
      note: 'No browser push subscription registered for this account; simulated instead of delivered.',
    };
  }

  const payload = JSON.stringify({
    title: notification.title,
    body: notification.message,
    tag: String(notification._id),
    data: {
      notificationId: String(notification._id),
      category: notification.category,
      url: '/notifications',
    },
  });

  let successCount = 0;
  let failureCount = 0;
  const staleEndpoints = [];

  await Promise.allSettled(
    subscriptions.map(async (sub) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: sub.keys,
          },
          payload
        );
        successCount += 1;
      } catch (err) {
        failureCount += 1;
        if (err.statusCode === 404 || err.statusCode === 410) {
          staleEndpoints.push(sub.endpoint);
        }
        console.error(`[PushService] Push error (${err.statusCode || 'ERR'}):`, err.message);
      }
    })
  );

  if (staleEndpoints.length > 0) {
    await PushSubscription.deleteMany({ endpoint: { $in: staleEndpoints } });
  }

  if (successCount > 0) {
    return {
      status: 'delivered',
      timestamp,
      targetCount: successCount,
      note: `Push delivered to ${successCount} device(s)${failureCount ? `, ${failureCount} failed` : ''}.`,
    };
  }

  return {
    status: 'failed',
    timestamp,
    targetCount: 0,
    note: `Push delivery failed for all ${failureCount} registered subscription(s).`,
  };
}

module.exports = { sendPushNotification, ensureVapidConfigured };
