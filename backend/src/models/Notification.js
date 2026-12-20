const mongoose = require('mongoose');
const {
  NOTIFICATION_CATEGORIES,
  NOTIFICATION_CHANNELS,
  DELIVERY_STATUSES,
  PRIORITIES,
} = require('../utils/constants');

const channelDeliverySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: DELIVERY_STATUSES,
      default: 'pending',
    },
    timestamp: {
      type: Date,
      default: null,
    },
    note: {
      type: String,
      default: '',
    },
    messageId: {
      type: String,
      default: null,
    },
    targetCount: {
      type: Number,
      default: 0,
    },
  },
  { _id: false }
);

const vehicleInfoSchema = new mongoose.Schema(
  {
    make: { type: String, trim: true, default: '' },
    model: { type: String, trim: true, default: '' },
    year: { type: Number, default: null },
    registrationNumber: { type: String, trim: true, uppercase: true, default: '' },
    serviceBay: { type: String, trim: true, default: '' },
    jobCardId: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const notificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'userId is required'],
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    title: {
      type: String,
      required: [true, 'Notification title is required'],
      trim: true,
      minlength: 3,
      maxlength: 140,
    },
    message: {
      type: String,
      required: [true, 'Notification message is required'],
      trim: true,
      minlength: 3,
      maxlength: 1000,
    },
    category: {
      type: String,
      required: [true, 'Notification category is required'],
      enum: {
        values: NOTIFICATION_CATEGORIES,
        message: 'Invalid notification category',
      },
      index: true,
    },
    channel: {
      type: String,
      enum: NOTIFICATION_CHANNELS,
      default: 'in-app',
      index: true,
    },
    channels: {
      type: [String],
      enum: NOTIFICATION_CHANNELS,
      default: ['in-app'],
    },
    priority: {
      type: String,
      enum: PRIORITIES,
      default: 'normal',
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
    readAt: {
      type: Date,
      default: null,
    },
    inAppVisible: {
      type: Boolean,
      default: true,
      index: true,
    },
    vehicleInformation: {
      type: vehicleInfoSchema,
      default: () => ({}),
    },
    deliveryStatus: {
      inApp: { type: channelDeliverySchema, default: () => ({ status: 'pending' }) },
      email: { type: channelDeliverySchema, default: () => ({ status: 'pending' }) },
      push: { type: channelDeliverySchema, default: () => ({ status: 'pending' }) },
    },
    eventId: {
      type: String,
      required: true,
      unique: true,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

// Compound indexes for high-performance filtering, sorting, and unread counts
notificationSchema.index({ userId: 1, inAppVisible: 1, createdAt: -1 });
notificationSchema.index({ userId: 1, inAppVisible: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ userId: 1, inAppVisible: 1, category: 1, createdAt: -1 });
notificationSchema.index({ userId: 1, inAppVisible: 1, updatedAt: -1 });
notificationSchema.index({ title: 'text', message: 'text', 'vehicleInformation.registrationNumber': 'text' });

module.exports = mongoose.model('Notification', notificationSchema);
