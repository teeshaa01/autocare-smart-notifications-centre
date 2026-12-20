/**
 * Comprehensive Integration Test Suite for AutoCare – Smart Notifications Centre
 * Tests REST APIs, MongoDB persistence, validation, permissions, channel fan-out,
 * preference enforcement, honest simulated delivery statuses, and real-time
 * multi-session Socket.IO synchronization.
 */
const assert = require('assert');
const http = require('http');
const { io: ioClient } = require('socket.io-client');
const mongoose = require('mongoose');
const app = require('../src/app');
const env = require('../src/config/env');
const { initSocketServer, closeSocketServer } = require('../src/socket/socketManager');
const User = require('../src/models/User');
const Notification = require('../src/models/Notification');
const UserPreference = require('../src/models/UserPreference');

const TEST_DB_URI = process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/autocare_notifications_test';

let server;
let baseUrl;
let socketUrl;
let passed = 0;

async function test(name, fn) {
  try {
    await fn();
    passed += 1;
    console.log(`  PASS  ${name}`);
  } catch (err) {
    console.error(`  FAIL  ${name}`);
    console.error(`        ${err.message}`);
    throw err;
  }
}

async function api(path, { method = 'GET', token = null, body = null } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

function waitForEvent(socket, eventName, timeoutMs = 4000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off(eventName, onEvent);
      reject(new Error(`Timed out waiting for socket event "${eventName}"`));
    }, timeoutMs);

    function onEvent(payload) {
      clearTimeout(timer);
      resolve(payload);
    }
    socket.once(eventName, onEvent);
  });
}

async function run() {
  console.log('\n=================================================');
  console.log(' Running AutoCare Backend & Socket.IO Test Suite');
  console.log('=================================================\n');

  await mongoose.connect(TEST_DB_URI, { serverSelectionTimeoutMS: 6000 });
  await Promise.all([
    Notification.deleteMany({}),
    UserPreference.deleteMany({}),
    User.deleteMany({}),
  ]);

  server = http.createServer(app);
  initSocketServer(server);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}/api`;
  socketUrl = `http://127.0.0.1:${port}`;

  let tokenA;
  let userAId;
  let tokenB;
  let userBId;
  let adminToken;
  let notif1Id;
  let socket1;
  let socket2;

  try {
    await test('GET /api/health returns ok with channel mode metadata', async () => {
      const res = await api('/health');
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.data.status, 'ok');
      assert.ok(res.data.channels.inApp);
      assert.ok(res.data.channels.email);
      assert.ok(res.data.channels.push);
    });

    await test('Protected route rejects unauthenticated requests with 401', async () => {
      const res = await api('/notifications');
      assert.strictEqual(res.status, 401);
    });

    await test('Register Customer A, Customer B, and create Admin', async () => {
      const resA = await api('/auth/register', {
        method: 'POST',
        body: {
          name: 'Customer Alpha',
          email: 'alpha@test.demo',
          password: 'Password@123',
          vehicle: { make: 'Toyota', model: 'Fortuner', registrationNumber: 'MH12AA1111' },
        },
      });
      assert.strictEqual(resA.status, 201);
      tokenA = resA.data.data.token;
      userAId = resA.data.data.user._id;

      const resB = await api('/auth/register', {
        method: 'POST',
        body: {
          name: 'Customer Beta',
          email: 'beta@test.demo',
          password: 'Password@123',
        },
      });
      assert.strictEqual(resB.status, 201);
      tokenB = resB.data.data.token;
      userBId = resB.data.data.user._id;

      await User.create({
        name: 'Admin Tester',
        email: 'admin@test.demo',
        password: 'Password@123',
        role: 'admin',
      });
      const adminLogin = await api('/auth/login', {
        method: 'POST',
        body: { email: 'admin@test.demo', password: 'Password@123' },
      });
      assert.strictEqual(adminLogin.status, 200);
      adminToken = adminLogin.data.data.token;
    });

    await test('Unauthorized Socket.IO connection is rejected', async () => {
      const badSocket = ioClient(socketUrl, {
        transports: ['websocket'],
        reconnection: false,
      });
      await new Promise((resolve, reject) => {
        badSocket.once('connect_error', () => resolve());
        badSocket.once('connect', () => reject(new Error('Should not have connected without token')));
      });
      badSocket.disconnect();
    });

    await test('Two authenticated browser sessions connect for Customer A via Socket.IO', async () => {
      socket1 = ioClient(socketUrl, { auth: { token: tokenA }, transports: ['websocket'] });
      socket2 = ioClient(socketUrl, { auth: { token: tokenA }, transports: ['websocket'] });

      const [ready1, ready2] = await Promise.all([
        waitForEvent(socket1, 'connection:ready'),
        waitForEvent(socket2, 'connection:ready'),
      ]);

      assert.strictEqual(ready1.userId, userAId);
      assert.strictEqual(ready2.userId, userAId);
    });

    await test('POST /api/notifications fans out & broadcasts in real time to BOTH sessions', async () => {
      const evt1Promise = waitForEvent(socket1, 'notification:new');
      const evt2Promise = waitForEvent(socket2, 'notification:new');

      const res = await api('/notifications', {
        method: 'POST',
        token: adminToken,
        body: {
          userId: userAId,
          title: 'Diagnostic Check Started',
          message: 'Your Toyota Fortuner is now in Bay 3 for inspection.',
          category: 'Vehicle Service Updates',
          channel: 'in-app',
          channels: ['in-app', 'email', 'push'],
          priority: 'high',
          vehicleInformation: {
            make: 'Toyota',
            model: 'Fortuner',
            registrationNumber: 'MH12AA1111',
            jobCardId: 'JC-1001',
          },
        },
      });

      assert.strictEqual(res.status, 201);
      notif1Id = res.data.data._id;

      // Verify honest delivery statuses (simulated when SMTP/VAPID absent)
      assert.strictEqual(res.data.data.deliveryStatus.inApp.status, 'delivered');
      if (!env.isSmtpConfigured) {
        assert.strictEqual(res.data.data.deliveryStatus.email.status, 'simulated');
      }
      if (!env.isVapidConfigured) {
        assert.strictEqual(res.data.data.deliveryStatus.push.status, 'simulated');
      }

      const [evt1, evt2] = await Promise.all([evt1Promise, evt2Promise]);
      assert.strictEqual(evt1.notification._id, notif1Id);
      assert.strictEqual(evt2.notification._id, notif1Id);
      assert.strictEqual(evt1.unreadCount, 1);
      assert.strictEqual(evt2.unreadCount, 1);
    });

    await test('Validation rejects malformed notification payloads with 400', async () => {
      const res = await api('/notifications', {
        method: 'POST',
        token: tokenA,
        body: { title: 'Hi', message: 'No', category: 'Invalid Category' },
      });
      assert.strictEqual(res.status, 400);
    });

    await test('Permission checks isolate Customer A and Customer B (403 Forbidden)', async () => {
      const viewAttempt = await api(`/notifications/${notif1Id}`, { token: tokenB });
      assert.strictEqual(viewAttempt.status, 403);

      const readAttempt = await api(`/notifications/${notif1Id}/read`, {
        method: 'PATCH',
        token: tokenB,
        body: { isRead: true },
      });
      assert.strictEqual(readAttempt.status, 403);

      const deleteAttempt = await api(`/notifications/${notif1Id}`, {
        method: 'DELETE',
        token: tokenB,
      });
      assert.strictEqual(deleteAttempt.status, 403);

      const spoofCreateAttempt = await api('/notifications', {
        method: 'POST',
        token: tokenB,
        body: {
          userId: userAId,
          title: 'Spoofed Alert',
          message: 'Should be rejected by server.',
          category: 'General Announcements',
        },
      });
      assert.strictEqual(spoofCreateAttempt.status, 403);
    });

    await test('PATCH /api/notifications/:id/read syncs read status across both sessions', async () => {
      const evt2Promise = waitForEvent(socket2, 'notification:read');

      const res = await api(`/notifications/${notif1Id}/read`, {
        method: 'PATCH',
        token: tokenA,
        body: { isRead: true },
      });
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.data.data.isRead, true);
      assert.strictEqual(res.data.meta.unreadCount, 0);

      const evt2 = await evt2Promise;
      assert.strictEqual(evt2.notificationId, notif1Id);
      assert.strictEqual(evt2.isRead, true);
      assert.strictEqual(evt2.unreadCount, 0);
    });

    await test('PATCH /api/notifications/mark-all-read marks multiple unread and broadcasts', async () => {
      await api('/notifications', {
        method: 'POST',
        token: tokenA,
        body: {
          title: 'Payment Invoice Ready',
          message: 'Invoice #9001 generated.',
          category: 'Payment Notifications',
        },
      });
      await api('/notifications', {
        method: 'POST',
        token: tokenA,
        body: {
          title: 'Oil Change Due Soon',
          message: 'Odometer nearing 20,000 km.',
          category: 'Maintenance Reminders',
        },
      });

      const evt2Promise = waitForEvent(socket2, 'notification:all-read');
      const res = await api('/notifications/mark-all-read', {
        method: 'PATCH',
        token: tokenA,
      });
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.data.data.modifiedCount, 2);
      assert.strictEqual(res.data.data.unreadCount, 0);

      const evt2 = await evt2Promise;
      assert.strictEqual(evt2.unreadCount, 0);
    });

    await test('GET /api/notifications supports search, category filter, and stats', async () => {
      const searchRes = await api('/notifications?search=Invoice', { token: tokenA });
      assert.strictEqual(searchRes.status, 200);
      assert.strictEqual(searchRes.data.data.length, 1);

      const statsRes = await api('/notifications/stats', { token: tokenA });
      assert.strictEqual(statsRes.status, 200);
      assert.strictEqual(statsRes.data.data.total, 3);
      assert.strictEqual(statsRes.data.data.unread, 0);
      assert.strictEqual(statsRes.data.data.read, 3);
    });

    await test('PUT /api/preferences disables channels & server strictly skips them', async () => {
      const prefRes = await api('/preferences', {
        method: 'PUT',
        token: tokenA,
        body: { emailEnabled: false, inAppEnabled: false, pushEnabled: true },
      });
      assert.strictEqual(prefRes.status, 200);
      assert.strictEqual(prefRes.data.data.emailEnabled, false);
      assert.strictEqual(prefRes.data.data.inAppEnabled, false);

      let receivedUnexpectedInApp = false;
      const listener = () => {
        receivedUnexpectedInApp = true;
      };
      socket1.on('notification:new', listener);

      const createRes = await api('/notifications', {
        method: 'POST',
        token: adminToken,
        body: {
          userId: userAId,
          title: 'Disabled In-App Test',
          message: 'Should NOT emit to Socket.IO or send email.',
          category: 'Vehicle Service Updates',
          channels: ['in-app', 'email', 'push'],
        },
      });
      assert.strictEqual(createRes.status, 201);
      assert.strictEqual(createRes.data.data.deliveryStatus.inApp.status, 'skipped');
      assert.strictEqual(createRes.data.data.deliveryStatus.email.status, 'skipped');
      assert.strictEqual(createRes.data.data.inAppVisible, false);

      await new Promise((r) => setTimeout(r, 250));
      socket1.off('notification:new', listener);
      assert.strictEqual(receivedUnexpectedInApp, false, 'Disabled in-app channel must NOT emit via Socket.IO');

      // Re-enable for remaining tests
      await api('/preferences', {
        method: 'PUT',
        token: tokenA,
        body: { emailEnabled: true, inAppEnabled: true, pushEnabled: true },
      });
    });

    await test('DELETE /api/notifications/:id removes record and broadcasts deletion', async () => {
      const evt2Promise = waitForEvent(socket2, 'notification:deleted');
      const res = await api(`/notifications/${notif1Id}`, {
        method: 'DELETE',
        token: tokenA,
      });
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.data.data.deletedId, notif1Id);

      const evt2 = await evt2Promise;
      assert.strictEqual(evt2.notificationId, notif1Id);
    });

    console.log(`\n✅ All ${passed} integration & Socket.IO tests passed!\n`);
  } finally {
    if (socket1) socket1.disconnect();
    if (socket2) socket2.disconnect();
    closeSocketServer();
    if (server) await new Promise((r) => server.close(r));
    await mongoose.connection.dropDatabase().catch(() => {});
    await mongoose.disconnect();
  }
}

run().catch((err) => {
  console.error('\n❌ Test suite failed:', err.message);
  process.exit(1);
});
