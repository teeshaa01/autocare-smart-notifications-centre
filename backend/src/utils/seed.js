const crypto = require('crypto');
const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');
const UserPreference = require('../models/UserPreference');
const Notification = require('../models/Notification');
const { DEFAULT_PREFERENCES } = require('./constants');

function hoursAgo(hours) {
  return new Date(Date.now() - hours * 60 * 60 * 1000);
}

function daysAgo(days, extraHours = 0) {
  return new Date(Date.now() - (days * 24 + extraHours) * 60 * 60 * 1000);
}

async function seedDatabase() {
  await connectDB();

  console.log('[Seed] Clearing existing demo collections...');
  await Promise.all([
    Notification.deleteMany({}),
    UserPreference.deleteMany({}),
    User.deleteMany({}),
  ]);

  console.log('[Seed] Creating demo users...');
  const customer = await User.create({
    name: 'Arjun Mehta',
    email: 'arjun@autocare.demo',
    password: 'AutoCare@123',
    role: 'customer',
    phone: '+91 98201 44510',
    vehicles: [
      {
        make: 'Toyota',
        model: 'Fortuner Legender',
        year: 2023,
        registrationNumber: 'MH 12 AB 4589',
        fuelType: 'Diesel',
      },
      {
        make: 'Hyundai',
        model: 'Creta SX',
        year: 2022,
        registrationNumber: 'MH 14 CD 9021',
        fuelType: 'Petrol',
      },
    ],
  });

  const admin = await User.create({
    name: 'Priya Sharma',
    email: 'admin@autocare.demo',
    password: 'Admin@123',
    role: 'admin',
    phone: '+91 98200 11220',
    vehicles: [],
  });

  const secondCustomer = await User.create({
    name: 'Rohan Kulkarni',
    email: 'rohan@autocare.demo',
    password: 'AutoCare@123',
    role: 'customer',
    phone: '+91 97654 88910',
    vehicles: [
      {
        make: 'Honda',
        model: 'City ZX',
        year: 2021,
        registrationNumber: 'GJ 01 XY 7742',
        fuelType: 'Petrol',
      },
    ],
  });

  await UserPreference.insertMany([
    { userId: customer._id, ...DEFAULT_PREFERENCES },
    { userId: admin._id, ...DEFAULT_PREFERENCES },
    { userId: secondCustomer._id, ...DEFAULT_PREFERENCES },
  ]);

  const makeDelivery = (inAppNote, emailStatus = 'simulated', pushStatus = 'simulated') => ({
    inApp: {
      status: 'delivered',
      timestamp: new Date(),
      note: inAppNote || 'Delivered to notification centre.',
      targetCount: 1,
    },
    email: {
      status: emailStatus,
      timestamp: new Date(),
      note:
        emailStatus === 'simulated'
          ? 'SMTP credentials not configured; email delivery was simulated.'
          : 'Skipped by user preferences.',
      messageId: emailStatus === 'simulated' ? `sim-seed-${crypto.randomBytes(4).toString('hex')}` : null,
      targetCount: 0,
    },
    push: {
      status: pushStatus,
      timestamp: new Date(),
      note:
        pushStatus === 'simulated'
          ? 'VAPID keys not configured; push delivery was simulated.'
          : 'Skipped by user preferences.',
      targetCount: 0,
    },
  });

  const sampleNotifications = [
    {
      userId: customer._id,
      createdBy: admin._id,
      title: 'Diagnostic Check Started – Bay 4',
      message:
        'Your Toyota Fortuner Legender is now in Bay 4. Our senior technician has begun the 40-point periodic service inspection and engine oil evaluation.',
      category: 'Vehicle Service Updates',
      channel: 'in-app',
      channels: ['in-app', 'email', 'push'],
      priority: 'high',
      isRead: false,
      vehicleInformation: {
        make: 'Toyota',
        model: 'Fortuner Legender',
        year: 2023,
        registrationNumber: 'MH 12 AB 4589',
        serviceBay: 'Bay 4',
        jobCardId: 'JC-2026-4812',
      },
      deliveryStatus: makeDelivery('Real-time in-app update delivered.'),
      eventId: `evt_${crypto.randomUUID()}`,
      createdAt: hoursAgo(0.4),
      updatedAt: hoursAgo(0.4),
    },
    {
      userId: customer._id,
      createdBy: admin._id,
      title: 'Service Appointment Confirmed',
      message:
        'Your express wheel alignment and AC sanitization booking for Hyundai Creta SX is confirmed for tomorrow at 10:30 AM at AutoCare West Hub.',
      category: 'Appointment Confirmations',
      channel: 'email',
      channels: ['in-app', 'email', 'push'],
      priority: 'normal',
      isRead: false,
      vehicleInformation: {
        make: 'Hyundai',
        model: 'Creta SX',
        year: 2022,
        registrationNumber: 'MH 14 CD 9021',
        serviceBay: 'Bay 2',
        jobCardId: 'BK-2026-1904',
      },
      deliveryStatus: makeDelivery('Appointment confirmation visible in-app.'),
      eventId: `evt_${crypto.randomUUID()}`,
      createdAt: hoursAgo(2.2),
      updatedAt: hoursAgo(2.2),
    },
    {
      userId: customer._id,
      createdBy: admin._id,
      title: 'Invoice Payment Received – ₹6,450',
      message:
        'Thank you! Payment of ₹6,450 via UPI for periodic brake pad replacement and oil filter service has been processed successfully. Receipt #INV-88412 is ready.',
      category: 'Payment Notifications',
      channel: 'email',
      channels: ['in-app', 'email'],
      priority: 'normal',
      isRead: false,
      vehicleInformation: {
        make: 'Toyota',
        model: 'Fortuner Legender',
        year: 2023,
        registrationNumber: 'MH 12 AB 4589',
        jobCardId: 'JC-2026-4750',
      },
      deliveryStatus: makeDelivery('Payment confirmation logged.', 'simulated', 'skipped'),
      eventId: `evt_${crypto.randomUUID()}`,
      createdAt: hoursAgo(4.5),
      updatedAt: hoursAgo(4.5),
    },
    {
      userId: customer._id,
      createdBy: admin._id,
      title: 'Upcoming 15,000 km Maintenance Due',
      message:
        'Based on your odometer projection, your Hyundai Creta SX is due for synthetic oil change, air filter replacement, and tire rotation within the next 450 km.',
      category: 'Maintenance Reminders',
      channel: 'push',
      channels: ['in-app', 'email', 'push'],
      priority: 'normal',
      isRead: true,
      readAt: hoursAgo(18),
      vehicleInformation: {
        make: 'Hyundai',
        model: 'Creta SX',
        year: 2022,
        registrationNumber: 'MH 14 CD 9021',
      },
      deliveryStatus: makeDelivery('Maintenance reminder synced.'),
      eventId: `evt_${crypto.randomUUID()}`,
      createdAt: daysAgo(1, 2),
      updatedAt: hoursAgo(18),
    },
    {
      userId: customer._id,
      createdBy: admin._id,
      title: 'Vehicle Ready for Delivery',
      message:
        'Good news! All quality checks and interior detailing on your Toyota Fortuner Legender are complete. You may pick up your vehicle at Gate 1 before 7:30 PM.',
      category: 'Service Completion',
      channel: 'in-app',
      channels: ['in-app', 'email', 'push'],
      priority: 'high',
      isRead: true,
      readAt: daysAgo(1, 1),
      vehicleInformation: {
        make: 'Toyota',
        model: 'Fortuner Legender',
        year: 2023,
        registrationNumber: 'MH 12 AB 4589',
        serviceBay: 'Delivery Gate 1',
        jobCardId: 'JC-2026-4750',
      },
      deliveryStatus: makeDelivery('Service completion alert sent.'),
      eventId: `evt_${crypto.randomUUID()}`,
      createdAt: daysAgo(1, 5),
      updatedAt: daysAgo(1, 1),
    },
    {
      userId: customer._id,
      createdBy: admin._id,
      title: 'Monsoon Care Camp – 20% Off Wipers & Underbody Coat',
      message:
        'Stay road-safe this season. Book an AutoCare Monsoon Inspection Package before the end of the month to enjoy 20% off wiper blades, brake check, and rust protection.',
      category: 'General Announcements',
      channel: 'email',
      channels: ['in-app', 'email', 'push'],
      priority: 'low',
      isRead: true,
      readAt: daysAgo(3),
      vehicleInformation: {},
      deliveryStatus: makeDelivery('Announcement displayed.'),
      eventId: `evt_${crypto.randomUUID()}`,
      createdAt: daysAgo(4),
      updatedAt: daysAgo(3),
    },
    {
      userId: customer._id,
      createdBy: admin._id,
      title: 'Pending Estimate Approval – Cabin Filter',
      message:
        'During inspection, our technician recommended replacing the clogged HEPA cabin filter (₹1,180). Please approve inside the job card to keep delivery on schedule.',
      category: 'Vehicle Service Updates',
      channel: 'push',
      channels: ['in-app', 'push'],
      priority: 'urgent',
      isRead: false,
      vehicleInformation: {
        make: 'Toyota',
        model: 'Fortuner Legender',
        year: 2023,
        registrationNumber: 'MH 12 AB 4589',
        serviceBay: 'Bay 4',
        jobCardId: 'JC-2026-4812',
      },
      deliveryStatus: makeDelivery('Urgent estimate alert delivered.', 'skipped', 'simulated'),
      eventId: `evt_${crypto.randomUUID()}`,
      createdAt: hoursAgo(1.1),
      updatedAt: hoursAgo(1.1),
    },
    {
      userId: customer._id,
      createdBy: admin._id,
      title: 'Quarterly Battery Health Reminder',
      message:
        'Cold starts can stress batteries over 2 years old. Visit any AutoCare centre for a complimentary voltage & load test on your Hyundai Creta SX.',
      category: 'Maintenance Reminders',
      channel: 'in-app',
      channels: ['in-app', 'email'],
      priority: 'low',
      isRead: true,
      readAt: daysAgo(8),
      vehicleInformation: {
        make: 'Hyundai',
        model: 'Creta SX',
        year: 2022,
        registrationNumber: 'MH 14 CD 9021',
      },
      deliveryStatus: makeDelivery('Reminder stored.', 'simulated', 'skipped'),
      eventId: `evt_${crypto.randomUUID()}`,
      createdAt: daysAgo(9),
      updatedAt: daysAgo(8),
    },
    {
      userId: secondCustomer._id,
      createdBy: admin._id,
      title: 'Honda City ZX Service Slot Confirmed',
      message: 'Your periodic 30,000 km service is scheduled for Friday at 9:00 AM.',
      category: 'Appointment Confirmations',
      channel: 'in-app',
      channels: ['in-app', 'email', 'push'],
      priority: 'normal',
      isRead: false,
      vehicleInformation: {
        make: 'Honda',
        model: 'City ZX',
        year: 2021,
        registrationNumber: 'GJ 01 XY 7742',
        jobCardId: 'BK-2026-2055',
      },
      deliveryStatus: makeDelivery('Delivered to Rohan.'),
      eventId: `evt_${crypto.randomUUID()}`,
      createdAt: hoursAgo(3),
      updatedAt: hoursAgo(3),
    },
    {
      userId: admin._id,
      createdBy: admin._id,
      title: 'AutoCare Centre Operations Summary',
      message:
        'Welcome to the Admin Console! Use "+ Send Notification" to dispatch live multi-channel alerts to any registered customer and watch Socket.IO sync in real time.',
      category: 'General Announcements',
      channel: 'in-app',
      channels: ['in-app'],
      priority: 'normal',
      isRead: false,
      vehicleInformation: {},
      deliveryStatus: makeDelivery('Admin dashboard notice delivered.', 'skipped', 'skipped'),
      eventId: `evt_${crypto.randomUUID()}`,
      createdAt: hoursAgo(0.2),
      updatedAt: hoursAgo(0.2),
    },
  ];

  await Notification.insertMany(sampleNotifications);

  console.log('[Seed] Done! Seeded accounts:');
  console.log('  Customer : arjun@autocare.demo / AutoCare@123');
  console.log('  Customer : rohan@autocare.demo / AutoCare@123');
  console.log('  Admin    : admin@autocare.demo / Admin@123');
  await disconnectDB();
}

seedDatabase().catch((err) => {
  console.error('[Seed] Failed:', err);
  process.exit(1);
});
