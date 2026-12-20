const mongoose = require('mongoose');

const userPreferenceSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    masterEnabled: {
      type: Boolean,
      default: true,
    },
    inAppEnabled: {
      type: Boolean,
      default: true,
    },
    emailEnabled: {
      type: Boolean,
      default: true,
    },
    pushEnabled: {
      type: Boolean,
      default: true,
    },
    serviceUpdates: {
      type: Boolean,
      default: true,
    },
    bookingUpdates: {
      type: Boolean,
      default: true,
    },
    paymentUpdates: {
      type: Boolean,
      default: true,
    },
    maintenanceReminders: {
      type: Boolean,
      default: true,
    },
    promotionalAnnouncements: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('UserPreference', userPreferenceSchema);
