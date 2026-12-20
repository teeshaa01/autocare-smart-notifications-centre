const PushSubscription = require('../models/PushSubscription');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');

async function getVapidPublicKey(_req, res) {
  res.status(200).json({
    success: true,
    data: {
      configured: env.isVapidConfigured,
      publicKey: env.isVapidConfigured ? env.vapid.publicKey : null,
    },
  });
}

async function getSubscriptionStatus(req, res, next) {
  try {
    const count = await PushSubscription.countDocuments({ userId: req.user._id });
    res.status(200).json({
      success: true,
      data: {
        vapidConfigured: env.isVapidConfigured,
        smtpConfigured: env.isSmtpConfigured,
        subscriptionCount: count,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function subscribe(req, res, next) {
  try {
    const { endpoint, keys } = req.body || {};
    if (!endpoint || !keys?.p256dh || !keys?.auth) {
      throw new ApiError(400, 'Invalid Web Push subscription payload.');
    }

    const subscription = await PushSubscription.findOneAndUpdate(
      { endpoint },
      {
        $set: {
          userId: req.user._id,
          keys: { p256dh: keys.p256dh, auth: keys.auth },
          userAgent: req.headers['user-agent'] || '',
        },
      },
      { upsert: true, new: true }
    );

    res.status(201).json({
      success: true,
      message: 'Browser push subscription registered.',
      data: subscription,
    });
  } catch (err) {
    next(err);
  }
}

async function unsubscribe(req, res, next) {
  try {
    const { endpoint } = req.body || {};
    if (endpoint) {
      await PushSubscription.deleteOne({ userId: req.user._id, endpoint });
    } else {
      await PushSubscription.deleteMany({ userId: req.user._id });
    }

    res.status(200).json({
      success: true,
      message: 'Browser push subscription removed.',
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getVapidPublicKey,
  getSubscriptionStatus,
  subscribe,
  unsubscribe,
};
