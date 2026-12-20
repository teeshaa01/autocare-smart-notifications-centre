export const NOTIFICATION_CATEGORIES = [
  'Vehicle Service Updates',
  'Appointment Confirmations',
  'Service Completion',
  'Payment Notifications',
  'Maintenance Reminders',
  'General Announcements',
];

export const CATEGORY_META = {
  'Vehicle Service Updates': {
    color: '#2563eb',
    bg: '#eff6ff',
    border: '#bfdbfe',
    shortLabel: 'Service Update',
  },
  'Appointment Confirmations': {
    color: '#7c3aed',
    bg: '#f5f3ff',
    border: '#ddd6fe',
    shortLabel: 'Booking',
  },
  'Service Completion': {
    color: '#059669',
    bg: '#ecfdf5',
    border: '#a7f3d0',
    shortLabel: 'Completed',
  },
  'Payment Notifications': {
    color: '#0d9488',
    bg: '#f0fdfa',
    border: '#99f6e4',
    shortLabel: 'Payment',
  },
  'Maintenance Reminders': {
    color: '#d97706',
    bg: '#fffbeb',
    border: '#fde68a',
    shortLabel: 'Maintenance',
  },
  'General Announcements': {
    color: '#475569',
    bg: '#f1f5f9',
    border: '#cbd5e1',
    shortLabel: 'Announcement',
  },
};

export const FILTER_OPTIONS = [
  { key: 'All', label: 'All' },
  { key: 'Unread', label: 'Unread' },
  { key: 'Read', label: 'Read' },
  { key: 'Service Updates', label: 'Service Updates', categories: ['Vehicle Service Updates', 'Service Completion'] },
  { key: 'Bookings', label: 'Bookings', categories: ['Appointment Confirmations'] },
  { key: 'Payments', label: 'Payments', categories: ['Payment Notifications'] },
  { key: 'Maintenance', label: 'Maintenance', categories: ['Maintenance Reminders'] },
];

export const CHANNELS = [
  { key: 'in-app', label: 'In-App' },
  { key: 'email', label: 'Email' },
  { key: 'push', label: 'Push' },
];

export const DEFAULT_PREFERENCES = {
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
