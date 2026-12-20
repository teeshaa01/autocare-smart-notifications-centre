const NOTIFICATION_CATEGORIES = [
  'Vehicle Service Updates',
  'Appointment Confirmations',
  'Service Completion',
  'Payment Notifications',
  'Maintenance Reminders',
  'General Announcements',
];

const NOTIFICATION_CHANNELS = ['in-app', 'email', 'push'];

const DELIVERY_STATUSES = ['delivered', 'simulated', 'skipped', 'failed', 'pending'];

const PRIORITIES = ['low', 'normal', 'high', 'urgent'];

const CATEGORY_TO_PREFERENCE_KEY = {
  'Vehicle Service Updates': 'serviceUpdates',
  'Service Completion': 'serviceUpdates',
  'Appointment Confirmations': 'bookingUpdates',
  'Payment Notifications': 'paymentUpdates',
  'Maintenance Reminders': 'maintenanceReminders',
  'General Announcements': 'promotionalAnnouncements',
};

const DEFAULT_PREFERENCES = {
  masterEnabled: true,
  inAppEnabled: true,
  emailEnabled: true,
  pushEnabled: true,
  serviceUpdates: true,
  bookingUpdates: true,
  paymentUpdates: true,
  maintenanceReminders: true,
  promotionalAnnouncements: true,
};

module.exports = {
  NOTIFICATION_CATEGORIES,
  NOTIFICATION_CHANNELS,
  DELIVERY_STATUSES,
  PRIORITIES,
  CATEGORY_TO_PREFERENCE_KEY,
  DEFAULT_PREFERENCES,
};
