const crypto = require('crypto');
const UserPreference = require('../models/UserPreference');
const { getOrCreatePreferences } = require('../services/notificationDispatcher');
const { broadcastPreferencesUpdated } = require('../services/inAppService');

async function getPreferences(req, res, next) {
  try {
    const preferences = await getOrCreatePreferences(req.user._id);
    res.status(200).json({
      success: true,
      data: preferences,
    });
  } catch (err) {
    next(err);
  }
}

async function updatePreferences(req, res, next) {
  try {
    const allowedFields = [
      'masterEnabled',
      'inAppEnabled',
      'emailEnabled',
      'pushEnabled',
      'serviceUpdates',
      'bookingUpdates',
      'paymentUpdates',
      'maintenanceReminders',
      'promotionalAnnouncements',
    ];

    const updates = {};
    for (const field of allowedFields) {
      if (typeof req.body[field] === 'boolean') {
        updates[field] = req.body[field];
      }
    }

    const preferences = await UserPreference.findOneAndUpdate(
      { userId: req.user._id },
      { $set: updates, $setOnInsert: { userId: req.user._id } },
      { new: true, upsert: true, runValidators: true }
    );

    const eventId = `evt_${crypto.randomUUID()}`;
    broadcastPreferencesUpdated({
      userId: req.user._id,
      preferences,
      eventId,
    });

    res.status(200).json({
      success: true,
      message: 'Notification preferences saved.',
      data: preferences,
      meta: { eventId },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { getPreferences, updatePreferences };
