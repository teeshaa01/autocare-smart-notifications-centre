# AutoCare – Smart Notifications Centre

**MaMo TechnoLabs MERN Stack Development Internship — Stage 3**

## 1. Project Overview

AutoCare is a full-stack notification centre for an automotive service business. Customers can follow service updates, bookings, maintenance reminders, and payments. Administrators can send notifications to customers.

The app uses MongoDB for persistence, JWT-protected APIs, and Socket.IO for in-app updates between authenticated sessions. Email and web push delivery are reported as **simulated** when SMTP or VAPID credentials are not configured.

## 2. Key Features

- Notification dashboard with search, category/status filters, grouping, and read/unread actions.
- Service update, booking, maintenance, and payment notification views.
- Per-user channel and category preferences; the backend applies those preferences during dispatch.
- Admin notification creation and user-specific authorization checks.
- Socket.IO session presence and real-time event support for notification and preference updates. Multi-session notification updates are covered by backend tests; preference sync should be checked manually.
- Optimistic UI update and rollback paths are implemented; interactive browser verification is still recommended.
- Delivery status reporting distinguishes delivered, simulated, and skipped channels.

## 3. Technology Stack

- **Frontend:** React 18, Vite, React Router, Axios, Socket.IO Client, CSS
- **Backend:** Node.js, Express, Socket.IO, JWT, bcryptjs
- **Database:** MongoDB and Mongoose
- **Notification channels:** Nodemailer (SMTP), `web-push`, and a Service Worker
- **Testing:** Node.js backend integration tests and a Postman collection

## 4. Screenshots

Screenshots are not included yet. Add genuine captures before submission, for example:

- Dashboard and notification list
- Notification preferences and channel status
- Two-browser real-time synchronization

## 5. Project Structure (simplified)

```text
backend/
  src/          API, database models, services, Socket.IO
  tests/        Backend API and Socket.IO integration tests
frontend/
  public/       Service Worker and static assets
  src/          Pages, components, contexts, and API clients
postman/        API collection
README.md
package.json   Root development and verification scripts
```

## 6. Installation and Setup

### Prerequisites

- Node.js 18 or later
- MongoDB running locally, or a MongoDB connection URI

### Install and configure

From the project root:

```bash
npm run install:all
```

Copy `backend/.env.example` to `backend/.env` and `frontend/.env.example` to `frontend/.env`. Configure `MONGO_URI` and `JWT_SECRET` in the backend environment as appropriate. The default development URLs use ports `5000` (backend) and `5173` (frontend).

> **Warning:** `npm run seed` clears existing users, preferences, and notifications in the database selected by `MONGO_URI` before creating demo data. Run it only against a disposable demo database.

To load the demo data:

```bash
npm run seed
```

Start the backend and frontend in separate terminals:

```bash
npm run dev:backend
```

```bash
npm run dev:frontend
```

Open [http://localhost:5173](http://localhost:5173). Without SMTP and VAPID credentials, email and push use simulated development adapters; they are not sent.

## 7. Demo Login Credentials

These accounts are created by the seed command:

| Role | Email | Password |
| --- | --- | --- |
| Customer | `arjun@autocare.demo` | `AutoCare@123` |
| Customer | `rohan@autocare.demo` | `AutoCare@123` |
| Admin | `admin@autocare.demo` | `Admin@123` |

These are public demo credentials. Do not reuse them for real accounts.

## 8. API Overview

Protected endpoints require `Authorization: Bearer <token>`. Health, login, registration, and the public VAPID-key endpoint do not require authentication.

| Route group | Purpose |
| --- | --- |
| `GET /api/health` | API health and channel configuration status |
| `/api/auth` | Register, login, and retrieve the authenticated user |
| `/api/notifications` | List/search, stats, create, read/unread, mark all read, and delete notifications |
| `/api/preferences` | Read and update notification preferences |
| `/api/push` | VAPID key, subscription management, and push status |
| `/api/users` | User directory for authorized administrators |

Authenticated Socket.IO rooms synchronize new notifications, read-state changes, bulk-read and deletion updates, preference changes, and session presence.

## 9. Testing

Run the backend integration tests and frontend production build from the project root:

```bash
npm run test:backend
npm run build:frontend
```

The backend suite covers health, authentication and permissions, notification APIs, preferences, simulated delivery reporting, and multi-session Socket.IO broadcasts. Responsive layout, reconnect recovery, and interactive optimistic rollback should still be checked manually in a browser.

The Postman collection is at `postman/AutoCare-Notifications.postman_collection.json`.

## 10. Real-Time Two-Browser Testing

1. Start the backend and frontend, then sign in as the same customer in two separate browser sessions.
2. Confirm both sessions connect to Socket.IO.
3. In one customer session, use **Send Notification** to create an alert for that account; check that it appears in the other session.
4. Mark a notification read or mark all as read in one session, then check the other session for the update.
5. To manually check rollback, use **Simulate Next API Error** in the profile menu before changing a notification or preference.

This section describes a manual test procedure; completing it in a browser is still required to verify the end-to-end UI behavior.
