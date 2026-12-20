const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');
const {
  NOTIFICATION_CATEGORIES,
  NOTIFICATION_CHANNELS,
  PRIORITIES,
} = require('../utils/constants');

function validateObjectId(paramName = 'id') {
  return (req, _res, next) => {
    const id = req.params[paramName];
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(new ApiError(400, `Invalid ${paramName} parameter.`));
    }
    return next();
  };
}

function validateCreateNotification(req, _res, next) {
  const { title, message, category, channel, channels, priority, userId } = req.body;
  const errors = [];

  if (!title || typeof title !== 'string' || title.trim().length < 3 || title.trim().length > 140) {
    errors.push('Title must be a string between 3 and 140 characters.');
  }
  if (!message || typeof message !== 'string' || message.trim().length < 3 || message.trim().length > 1000) {
    errors.push('Message must be a string between 3 and 1000 characters.');
  }
  if (!category || !NOTIFICATION_CATEGORIES.includes(category)) {
    errors.push(`Category must be one of: ${NOTIFICATION_CATEGORIES.join(', ')}.`);
  }
  if (channel !== undefined && !NOTIFICATION_CHANNELS.includes(channel)) {
    errors.push(`Channel must be one of: ${NOTIFICATION_CHANNELS.join(', ')}.`);
  }
  if (channels !== undefined) {
    if (!Array.isArray(channels) || channels.length === 0 || !channels.every((c) => NOTIFICATION_CHANNELS.includes(c))) {
      errors.push(`Channels must be a non-empty array of: ${NOTIFICATION_CHANNELS.join(', ')}.`);
    }
  }
  if (priority !== undefined && !PRIORITIES.includes(priority)) {
    errors.push(`Priority must be one of: ${PRIORITIES.join(', ')}.`);
  }
  if (userId !== undefined && userId !== null && userId !== '' && !mongoose.Types.ObjectId.isValid(userId)) {
    errors.push('Target userId must be a valid MongoDB ObjectId.');
  }

  if (errors.length > 0) {
    return next(new ApiError(400, errors[0], errors));
  }
  return next();
}

function validateUpdatePreferences(req, _res, next) {
  const allowedBooleanFields = [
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

  const payloadKeys = Object.keys(req.body || {});
  if (payloadKeys.length === 0) {
    return next(new ApiError(400, 'At least one preference setting must be provided.'));
  }

  const errors = [];
  for (const key of payloadKeys) {
    if (!allowedBooleanFields.includes(key)) {
      errors.push(`Unknown preference field: "${key}".`);
    } else if (typeof req.body[key] !== 'boolean') {
      errors.push(`Preference field "${key}" must be a boolean.`);
    }
  }

  if (errors.length > 0) {
    return next(new ApiError(400, errors[0], errors));
  }
  return next();
}

function validateRegister(req, _res, next) {
  const { name, email, password } = req.body;
  const errors = [];

  if (!name || typeof name !== 'string' || name.trim().length < 2) {
    errors.push('Name must be at least 2 characters.');
  }
  if (!email || typeof email !== 'string' || !/^\S+@\S+\.\S+$/.test(email.trim())) {
    errors.push('A valid email address is required.');
  }
  if (!password || typeof password !== 'string' || password.length < 6) {
    errors.push('Password must be at least 6 characters.');
  }

  if (errors.length > 0) {
    return next(new ApiError(400, errors[0], errors));
  }
  return next();
}

function validateLogin(req, _res, next) {
  const { email, password } = req.body;
  if (!email || !password) {
    return next(new ApiError(400, 'Email and password are required.'));
  }
  return next();
}

module.exports = {
  validateObjectId,
  validateCreateNotification,
  validateUpdatePreferences,
  validateRegister,
  validateLogin,
};
