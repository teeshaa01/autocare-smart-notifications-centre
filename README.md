# AutoCare – Smart Notifications Centre

A full-stack, real-time Smart Notifications Centre built for a multi-brand automotive service centre as part of the **MaMo TechnoLabs MERN Stack Development Internship – Stage 3**.

Customers and service centre administrators can receive, manage, filter, group, and customize notifications across **three delivery channels** (`In-App`, `Email`, and `Web Push`) with **Socket.IO real-time synchronization**, **server-side channel fan-out**, **JWT-enforced permissions**, and **optimistic UI updates with automatic rollback**.

---

## Key Features

- **Modern Automotive Dashboard**: Summary KPI cards (Total, Unread, Read, Today's notifications), category breakdown chart bars, recent activity feed, and responsive navigation sidebar.
- **Complete Notification Management**: View all notifications, toggle read/unread status, mark all as read, delete, search by title/vehicle/job card, filter by status or category, and group by **Date** (`Today`, `Yesterday`, `Earlier This Week`, `Older`), **Category**, or **Flat List**.
- **Notification Preferences UI**: Master toggle to pause/resume all notifications, individual channel switches (`In-App`, `Email`, `Push`), and category switches (`Service Updates`, `Booking Updates`, `Payment Updates`, `Maintenance Reminders`, `Promotional Announcements`) persisted in MongoDB.
- **Server-Side Channel Fan-Out**:
  - Checks user preferences before dispatch — disabled channels/categories are strictly skipped.
  - **In-App** via Socket.IO room broadcast.
  - **Email** via Nodemailer SMTP (or clearly marked `simulated` dev adapter when SMTP credentials are absent).
  - **Push** via `web-push` + Service Worker (`frontend/public/sw.js`) (or clearly marked `simulated` dev adapter when VAPID keys/subscriptions are absent).
  - Never falsely reports `delivered` when a channel was simulated or skipped.
- **Real-Time Multi-Browser Sync (Socket.IO)**: Instant creation, read/unread toggle, mark-all-read, deletion, and preference updates synchronized across multiple open browsers/incognito sessions without page refresh.
- **Optimistic UI Updates With Rollback**: Mark read/unread, mark all read, delete, and preference updates apply instantly in the UI, capture rollback snapshots, and restore exact previous state with error toasts if the server request fails.
- **Reconnection, Deduplication & Race-Condition Handling**: Automatic exponential-backoff reconnection, bounded `eventId` deduplication set, missed-notification catch-up (`?since=`) after reconnect, and monotonic per-item sequence guards.
- **Security & Ownership Checks**: JWT authentication on REST endpoints and Socket.IO handshakes; server-side role and `userId` ownership verification prevents users from reading, updating, deleting, or spoofing another user's notifications.

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite, JavaScript (ES6+), HTML5, CSS3, React Hooks, React Router v7, Axios, Socket.IO Client, Lucide Icons |
| **Backend** | Node.js, Express.js, REST APIs, Socket.IO, Nodemailer, `web-push`, Helmet, CORS, Morgan, `bcryptjs`, JSON Web Tokens |
| **Database** | MongoDB, Mongoose |
| **Testing & Tooling** | Node Integration + Socket.IO Test Suite, Postman Collection, Git & GitHub |

---

## Application Architecture

```text
┌─────────────────────────────┐         REST API (Axios + JWT)         ┌─────────────────────────────────┐
│     React Frontend (Vite)   │ ─────────────────────────────────────► │   Express.js Backend Server     │
│  • Dashboard & Pages        │ ◄───────────────────────────────────── │  • Routes / Controllers         │
│  • Optimistic Contexts      │                                        │  • Auth & Validation Middleware │
│  • Socket.IO Client         │         WebSocket (Socket.IO)          │  • Socket.IO Manager (Rooms)    │
│  • Service Worker (sw.js)   │ ◄════════════════════════════════════► │                                 │
└─────────────────────────────┘   notification:new / read / all-read   └───────────────┬─────────────────┘
                                  deleted / preferences:updated                        │
                                                                                       ▼
                                                                       ┌─────────────────────────────────┐
                                                                       │    Notification Dispatcher      │
                                                                       │      (Channel Fan-Out Engine)   │
                                                                       └───────┬─────────┬───────┬───────┘
                                                                               │         │       │
                                            ┌──────────────────────────────────┘         │       └─────────────────────────────┐
                                            ▼                                            ▼                                     ▼
                              ┌───────────────────────────┐            ┌───────────────────────────┐         ┌───────────────────────────┐
                              │       inAppService        │            │       emailService        │         │        pushService        │
                              │  Socket.IO user:<userId>  │            │  Nodemailer SMTP / Dev    │         │  web-push VAPID / Dev     │
                              │   Real-time room emit     │            │  Simulated Adapter        │         │  Simulated Adapter        │
                              └─────────────┬─────────────┘            └───────────────────────────┘         └───────────────────────────┘
                                            │
                                            ▼
                              ┌───────────────────────────┐
                              │     MongoDB (Mongoose)    │
                              │  • User                   │
                              │  • Notification (indexed) │
                              │  • UserPreference         │
                              │  • PushSubscription       │
                              └───────────────────────────┘
```

### Data Flow on `POST /api/notifications`
1. Request is authenticated via JWT and validated (`validateCreateNotification`). Non-admins can only create notifications targeting their own `userId`; admins can target any customer.
2. `notificationDispatcher` loads the target user and their `UserPreference` document from MongoDB.
3. Evaluates `masterEnabled`, the category's mapped preference key, and each channel toggle (`inAppEnabled`, `emailEnabled`, `pushEnabled`).
4. Saves the `Notification` document in MongoDB with a unique `eventId` and `inAppVisible` flag.
5. Dispatches enabled channels in parallel:
   - `emailService` sends via SMTP or logs a clearly labeled `simulated` delivery.
   - `pushService` sends Web Push payloads to registered browser subscriptions or logs `simulated`.
   - `inAppService` broadcasts `notification:new` to `user:<userId>` via Socket.IO **only if** in-app + category + master are enabled.
6. Final `deliveryStatus` audit object (`delivered` / `simulated` / `skipped` / `failed`) is persisted on the notification and returned to the caller.

---

## Folder Structure

### Backend (`backend/`)
```text
backend/
├── src/
│   ├── config/
│   │   ├── db.js                     # MongoDB connection management
│   │   └── env.js                    # Environment variable loader
│   ├── controllers/
│   │   ├── authController.js         # Register, login, /me
│   │   ├── notificationController.js # CRUD, stats, mark-all-read
│   │   ├── preferenceController.js   # GET/PUT user preferences
│   │   ├── pushController.js         # VAPID key, subscribe, unsubscribe, status
│   │   └── userController.js         # Admin-only user directory
│   ├── middleware/
│   │   ├── authMiddleware.js         # JWT protect + role authorization
│   │   ├── errorMiddleware.js        # Global error & 404 handlers
│   │   └── validateMiddleware.js     # Payload & ObjectId validation
│   ├── models/
│   │   ├── Notification.js           # Compound & text indexed schema
│   │   ├── PushSubscription.js       # Web Push browser subscriptions
│   │   ├── User.js                   # Accounts, bcrypt password, vehicles
│   │   └── UserPreference.js         # Master, channel & category toggles
│   ├── routes/                       # Express routers
│   ├── services/
│   │   ├── emailService.js           # Nodemailer SMTP + honest sim adapter
│   │   ├── inAppService.js           # Socket.IO real-time emitters
│   │   ├── notificationDispatcher.js # Channel fan-out orchestrator
│   │   └── pushService.js            # web-push VAPID + honest sim adapter
│   ├── socket/
│   │   └── socketManager.js          # JWT-authenticated Socket.IO rooms
│   ├── utils/
│   │   ├── ApiError.js
│   │   ├── constants.js
│   │   └── seed.js                   # Demo users & automotive notifications
│   ├── app.js
│   └── server.js
├── tests/
│   └── api-and-socket.test.js        # End-to-end REST & Socket.IO tests
├── .env.example
└── package.json
```

### Frontend (`frontend/`)
```text
frontend/
├── public/
│   ├── favicon.svg
│   └── sw.js                         # Service Worker for Web Push API
├── src/
│   ├── components/
│   │   ├── common/                   # ConnectionBadge, EmptyState, ErrorBanner, LoadingSpinner, Toast, ToggleSwitch
│   │   ├── dashboard/                # StatCard, RecentActivityPanel
│   │   ├── layout/                   # AppLayout, Header, NotificationBellDropdown, Sidebar
│   │   └── notifications/            # CreateNotificationModal, FilterBar, NotificationCard, NotificationDetailModal, NotificationList
│   ├── context/
│   │   ├── AuthContext.jsx
│   │   ├── NotificationContext.jsx   # Optimistic updates, rollback, Socket.IO sync
│   │   ├── PreferencesContext.jsx    # Optimistic preference saves + rollback
│   │   └── ToastContext.jsx
│   ├── pages/
│   │   ├── AuthPage.jsx
│   │   ├── CategoryNotificationsPage.jsx
│   │   ├── DashboardPage.jsx
│   │   ├── NotificationsPage.jsx
│   │   └── PreferencesPage.jsx
│   ├── services/                     # api.js, authService, notificationService, preferenceService, pushClient, socket
│   ├── styles/                       # Modular CSS variables, global, layout, components, pages
│   ├── utils/                        # constants, dateUtils, groupNotifications
│   ├── App.jsx
│   └── main.jsx
├── .env.example
├── index.html
├── package.json
└── vite.config.js
```

---

## Database Models

### `Notification`
| Field | Type | Notes |
| --- | --- | --- |
| `userId` | ObjectId (ref `User`) | Required, indexed owner |
| `createdBy` | ObjectId (ref `User`) | Sender account |
| `title` | String | 3–140 chars |
| `message` | String | 3–1000 chars |
| `category` | Enum String | `Vehicle Service Updates`, `Appointment Confirmations`, `Service Completion`, `Payment Notifications`, `Maintenance Reminders`, `General Announcements` |
| `channel` | Enum String | Primary channel: `in-app`, `email`, `push` |
| `channels` | `[String]` | Requested fan-out channels |
| `priority` | Enum String | `low`, `normal`, `high`, `urgent` |
| `isRead` | Boolean | Indexed read state |
| `readAt` | Date | Timestamp when marked read |
| `inAppVisible` | Boolean | `false` when in-app/category/master disabled |
| `vehicleInformation` | Subdocument | `make`, `model`, `year`, `registrationNumber`, `serviceBay`, `jobCardId` |
| `deliveryStatus` | Subdocument | Per-channel `{ status, timestamp, note, messageId, targetCount }` |
| `eventId` | String (Unique) | Deduplication ID for Socket.IO |
| `createdAt` / `updatedAt` | Date | Mongoose timestamps |

Indexes: `{ userId, inAppVisible, createdAt: -1 }`, `{ userId, inAppVisible, isRead, createdAt: -1 }`, `{ userId, inAppVisible, category, createdAt: -1 }`, `{ userId, inAppVisible, updatedAt: -1 }`, and a text index on `title`, `message`, `vehicleInformation.registrationNumber`.

### `UserPreference`
- `userId` (unique, ref `User`)
- `masterEnabled` (Boolean, default `true`)
- `inAppEnabled`, `emailEnabled`, `pushEnabled` (Boolean, default `true`)
- `serviceUpdates`, `bookingUpdates`, `paymentUpdates`, `maintenanceReminders`, `promotionalAnnouncements` (Boolean, default `true`)

---

## REST API Documentation

All endpoints except `/api/health`, `/api/auth/login`, `/api/auth/register`, and `/api/push/vapid-public-key` require `Authorization: Bearer <token>`.

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | API health & channel adapter mode (`smtp-configured` vs `simulated-dev-adapter`) |
| `POST` | `/api/auth/register` | Register a customer account (creates default preferences) |
| `POST` | `/api/auth/login` | Authenticate user and receive JWT |
| `GET` | `/api/auth/me` | Fetch current authenticated user |
| `GET` | `/api/notifications` | List user's notifications (`?category=&isRead=&channel=&search=&since=&page=&limit=`) |
| `GET` | `/api/notifications/stats` | Total, unread, read, today counts, category breakdown, recent activity |
| `GET` | `/api/notifications/:id` | Get single notification (owner or admin only) |
| `POST` | `/api/notifications` | Create notification & run server-side channel fan-out (non-admins restricted to own `userId`) |
| `PATCH` | `/api/notifications/:id/read` | Toggle read/unread (`{ isRead: true \| false }`) & sync via Socket.IO |
| `PATCH` | `/api/notifications/mark-all-read` | Mark all (or category subset) unread notifications as read & sync |
| `DELETE` | `/api/notifications/:id` | Delete own notification & broadcast deletion |
| `GET` | `/api/preferences` | Fetch user's saved preferences |
| `PUT` | `/api/preferences` | Update user's preferences & sync across sessions |
| `GET` | `/api/push/vapid-public-key` | Return VAPID public key if configured |
| `GET` | `/api/push/status` | Return SMTP/VAPID configuration status & subscription count |
| `POST` | `/api/push/subscribe` | Save browser Web Push subscription |
| `DELETE` | `/api/push/unsubscribe` | Remove browser Web Push subscription |
| `GET` | `/api/users` | Admin-only customer directory for dispatching targeted alerts |

---

## Socket.IO Events

Clients authenticate via `auth: { token: <JWT> }`. Each authenticated socket joins room `user:<userId>`.

| Event | Direction | Description |
| --- | --- | --- |
| `connection:ready` | Server → Client | Confirms auth, returns `socketId`, `activeSessions`, and `serverTime` |
| `session:presence` | Server → Room | Broadcasts updated active session count across tabs/browsers |
| `notification:new` | Server → Room | New notification delivered (`eventId`, `notification`, `unreadCount`) |
| `notification:read` | Server → Room | Read/unread status update (`eventId`, `notificationId`, `isRead`, `unreadCount`) |
| `notification:all-read` | Server → Room | Bulk read confirmation (`eventId`, `modifiedCount`, `category`, `unreadCount`) |
| `notification:deleted` | Server → Room | Deleted notification ID & updated `unreadCount` |
| `preferences:updated` | Server → Room | Real-time preference sync across multiple open tabs/browsers |

---

## Optimistic UI Updates & Rollback

1. **Snapshot Capture**: Before modifying UI state, contexts record the previous item state / full list snapshot / unread count / stats.
2. **Instant UI Mutation**: Status indicators, unread counts, dashboard KPI cards, and preference switches update synchronously.
3. **Race-Condition Guard**: Every notification item tracks a monotonic mutation sequence (`itemSeqRef[id]`). Rapid clicks ignore stale responses so older server replies cannot overwrite newer actions.
4. **Automatic Rollback**: On API failure (network timeout, 4xx/5xx error), the exact snapshot is restored, unread counters revert accurately, and an error toast informs the user.
5. **Live Rollback Testing**: Open the profile menu in the top header and select **Simulate Next API Error**, then click *Mark read*, *Mark all read*, *Delete*, or toggle a preference switch to observe instant optimistic update followed by clean rollback.

---

## Environment Variables

### `backend/.env`
```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
MONGO_URI=mongodb://127.0.0.1:27017/autocare_notifications
JWT_SECRET=replace_with_a_strong_secret
JWT_EXPIRES_IN=7d

# Optional SMTP (leave blank for honest simulated dev adapter)
SMTP_HOST=
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=
SMTP_PASS=
SMTP_FROM="AutoCare Service Centre <notifications@autocare.demo>"

# Optional Web Push VAPID (generate via: npx web-push generate-vapid-keys)
VAPID_PUBLIC_KEY=
VAPID_PRIVATE_KEY=
VAPID_SUBJECT=mailto:admin@autocare.demo
```

### `frontend/.env`
```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

---

## Installation & Running Locally

### Prerequisites
- Node.js `>= 18`
- MongoDB running locally on `127.0.0.1:27017` (or a MongoDB Atlas connection string)

### 1. Install Dependencies
```bash
npm run install:all
```

### 2. Configure Environment Files
Copy `.env.example` to `.env` inside both `backend/` and `frontend/`.

### 3. Seed Demo Data
```bash
npm run seed
```
Demo accounts created:
- **Customer:** `arjun@autocare.demo` / `AutoCare@123`
- **Customer 2:** `rohan@autocare.demo` / `AutoCare@123`
- **Admin:** `admin@autocare.demo` / `Admin@123`

### 4. Start Backend & Frontend
In Terminal 1:
```bash
npm run dev:backend
```
In Terminal 2:
```bash
npm run dev:frontend
```
Open **http://localhost:5173** in your browser.

---

## Testing

### Automated Backend & Socket.IO Integration Tests
```bash
npm run test:backend
```
Verifies health check, auth/JWT protection, validation, ownership isolation (403 checks), CRUD, search/stats, channel fan-out, honest `simulated` delivery reporting, preference skipping (ensuring disabled in-app does not emit Socket.IO), and real-time multi-session Socket.IO broadcasts.

### Postman API Testing
Import `postman/AutoCare-Notifications.postman_collection.json` into Postman. Run **Auth → Login (Customer Demo)** or **Login (Admin Demo)** first — the test script automatically saves `token` for all subsequent requests.

### Two-Browser Real-Time Testing Instructions
1. Open **Browser 1** (normal window) at `http://localhost:5173` and sign in as **Customer Demo** (`arjun@autocare.demo` / `AutoCare@123`).
2. Open **Browser 2** (incognito window or second browser) at `http://localhost:5173` and sign in as the **same customer** (you will see the header status pill update to `Live (2 tabs)`).
3. In Browser 1, click **Send Notification**, fill in a sample alert, and submit. Observe it appear **immediately** in Browser 2 with toast + incremented unread badge — no refresh required.
4. In Browser 2, click **Mark read** or **Mark all read**. Observe Browser 1 update status and unread badge instantly.
5. Alternatively, log into Browser 2 as **Admin Demo** (`admin@autocare.demo` / `Admin@123`), choose `Arjun Mehta` in **Send Notification**, and dispatch an alert directly to Browser 1.
6. Test **Rollback**: In Browser 1, open profile menu → **Simulate Next API Error**, then mark a notification read or toggle a preference — verify it reverts to its exact previous state with an error toast.

---

## Screenshots

> Add screenshots of your local run here for internship submission:
- Dashboard Overview (light theme, KPI cards, grouped notifications)
- Real-Time Two-Browser Sync (`Live (2 tabs)`)
- Notification Preferences & Channel Modes
- Channel Fan-Out Audit Modal
- Optimistic Update Rollback Toast
