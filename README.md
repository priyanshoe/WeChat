# MERN Real-Time Chat App

A full-stack real-time chat application built with **MongoDB (Mongoose)**, **Express.js**, **React (Vite)**, **Node.js**, and **Socket.IO**.

Authentication uses **bcrypt** password hashing and **JWT** stored in **HTTP-only cookies**, shared seamlessly across REST endpoints and Socket.IO connections.


🌐 **Live Demo:** <a href="https://wechat-client.onrender.com/login" target="_blank" rel="noopener noreferrer">WeChat – Live Demo</a>

## Project Structure

```text
.
├── client/                  # React + Vite + Tailwind CSS + Axios + Socket.IO Client
│   ├── src/
│   │   ├── components/      # Sidebar, UserList, ChatWindow, MessageBubble, MessageInput, ProfileModal
│   │   ├── context/         # AuthContext (session restore, login, signup, profile edit, logout)
│   │   ├── pages/           # Login, Signup, Dashboard
│   │   └── services/        # api.js, authService.js, userService.js, messageService.js, socketService.js
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── server/                  # Node.js + Express + Mongoose + Socket.IO + bcrypt + JWT
│   ├── src/
│   │   ├── config/          # env.js (CORS, cookie flags), db.js (MongoDB connection)
│   │   ├── middleware/      # auth.js (JWT cookie check), originCheck.js (CSRF defense)
│   │   ├── models/          # User.js, Message.js
│   │   ├── routes/          # authRoutes.js, userRoutes.js, messageRoutes.js
│   │   ├── socket/          # presence.js (multi-tab tracker), index.js (Socket.IO handlers)
│   │   ├── utils/           # validation.js
│   │   ├── app.js
│   │   └── index.js
│   ├── tests/
│   │   └── api_socket.test.js
│   ├── .env.example
│   └── package.json
```

## Requirements

- **Node.js** 20+ (tested on Node 22)
- **MongoDB** (local daemon or MongoDB Atlas URI)

## Running Locally (Separate `client/` and `server/`)

### 1. Configure and start the backend

```bash
cd server
npm install
cp .env.example .env
# Edit .env with your MONGODB_URI, a strong JWT_SECRET, and CLIENT_ORIGIN=http://localhost:5173
npm run dev
```

The API and Socket.IO server listen on `http://localhost:5000`.

### 2. Configure and start the frontend

```bash
cd client
npm install
cp .env.example .env
# VITE_API_URL=http://localhost:5000/api
# VITE_SOCKET_URL=http://localhost:5000
npm run dev
```

Open `http://localhost:5173`.


## Running Tests

From the repository root (spins up an isolated in-memory MongoDB instance, verifies REST auth, duplicate emails, private route protection, user exclusion, profile edits, Socket.IO cookie auth, multi-tab presence, idempotent message retries, reconnection sync, and third-user conversation isolation):

```bash
npm test
```

## Environment Variables

### Server (`server/.env`)

| Variable | Description | Example |
| --- | --- | --- |
| `PORT` | HTTP and Socket.IO port | `5000` |
| `NODE_ENV` | Runtime mode | `development` or `production` |
| `MONGODB_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/mern_chat` |
| `JWT_SECRET` | Secret for signing JWT session cookies | *(long random string)* |
| `JWT_EXPIRES_IN` | JWT expiration | `7d` |
| `CLIENT_ORIGIN` | Comma-separated allowed frontend origins | `http://localhost:5173` |
| `COOKIE_NAME` | HTTP-only cookie name | `token` |
| `COOKIE_SECURE` | Optional override (`true` on HTTPS) | `false` (auto-detected) |
| `COOKIE_SAMESITE` | Optional override (`lax` or `none`) | `lax` (auto-detected) |

### Client (`client/.env`)

| Variable | Description | Example |
| --- | --- | --- |
| `VITE_API_URL` | Backend REST base URL | `http://localhost:5000/api` (or `/api` on same origin) |
| `VITE_SOCKET_URL` | Optional Socket.IO origin | `http://localhost:5000` |

## REST API Documentation

All authenticated endpoints require the HTTP-only JWT cookie set by `/api/auth/signup` or `/api/auth/login`. Axios sends `withCredentials: true`.

### `POST /api/auth/signup`

Creates a new user account, hashes the password with bcrypt, sets the HTTP-only session cookie, and returns the user.

**Request:**
```json
{
  "fullName": "Maya Lin",
  "email": "maya@example.com",
  "password": "password123"
}
```

**Response (`201 Created`):**
```json
{
  "user": {
    "_id": "676a...",
    "fullName": "Maya Lin",
    "email": "maya@example.com",
    "profilePicture": "",
    "isOnline": false,
    "lastSeenAt": null,
    "latestMessage": null,
    "createdAt": "2026-12-24T09:30:00.000Z",
    "updatedAt": "2026-12-24T09:30:00.000Z"
  }
}
```

**Errors:** `400` validation error, `409` duplicate email.

### `POST /api/auth/login`

Verifies credentials against the bcrypt hash and sets the HTTP-only session cookie.

**Request:**
```json
{
  "email": "maya@example.com",
  "password": "password123"
}
```

**Response (`200 OK`):**
```json
{
  "user": {
    "_id": "676a...",
    "fullName": "Maya Lin",
    "email": "maya@example.com",
    "profilePicture": "",
    "isOnline": true,
    "lastSeenAt": null,
    "latestMessage": null,
    "createdAt": "2026-12-24T09:30:00.000Z",
    "updatedAt": "2026-12-24T09:30:00.000Z"
  }
}
```

**Errors:** `400` missing/invalid input, `401` invalid email or password.

### `GET /api/auth/me`

Restores the authenticated user's session from the HTTP-only cookie.

**Response (`200 OK`):** `{ "user": { ... } }`  
**Errors:** `401` unauthenticated or invalid session.

### `POST /api/auth/logout`

Clears the HTTP-only session cookie.

**Response (`200 OK`):**
```json
{
  "message": "Logged out successfully."
}
```

### `GET /api/users`

Returns all registered users **excluding the authenticated user**, enriched with real-time `isOnline` status and the `latestMessage` exchanged with the logged-in user (if any).

**Response (`200 OK`):**
```json
{
  "users": [
    {
      "_id": "676b...",
      "fullName": "Alex Rivera",
      "email": "alex@example.com",
      "profilePicture": "",
      "isOnline": true,
      "lastSeenAt": null,
      "latestMessage": {
        "_id": "676c...",
        "senderId": "676a...",
        "receiverId": "676b...",
        "text": "Hey Alex!",
        "createdAt": "2026-12-24T09:35:00.000Z"
      },
      "createdAt": "2026-12-24T09:29:00.000Z",
      "updatedAt": "2026-12-24T09:29:00.000Z"
    }
  ]
}
```

### `GET /api/users/:id`

Returns a single user's safe public profile and online status.

**Response (`200 OK`):** `{ "user": { ... } }`  
**Errors:** `400` invalid ObjectId, `401` unauthenticated, `404` user not found.

### `PATCH /api/users/me`

Updates the currently authenticated user's `fullName` and/or `profilePicture` (`http://` or `https://` URL, or empty string). Emits `user:updated` over Socket.IO.

**Request:**
```json
{
  "fullName": "Maya L.",
  "profilePicture": "https://example.com/avatar.jpg"
}
```

**Response (`200 OK`):** `{ "user": { ... } }`  
**Errors:** `400` invalid fields/URL, `401` unauthenticated.

### `GET /api/messages/:userId`

Returns the persisted conversation history strictly between the authenticated user and `:userId`, ordered oldest to newest. A third user can never read messages between two other users.

**Response (`200 OK`):**
```json
{
  "messages": [
    {
      "_id": "676c...",
      "senderId": "676a...",
      "receiverId": "676b...",
      "text": "Hey Alex!",
      "clientTempId": "tmp_...",
      "createdAt": "2026-12-24T09:35:00.000Z"
    }
  ]
}
```

**Errors:** `400` invalid ObjectId or self-chat, `401` unauthenticated, `404` user not found.

## Socket.IO Events

Connections authenticate via the same HTTP-only JWT cookie (`withCredentials: true`). Each authenticated user joins personal room `user:<userId>`.

### Client → Server

- **`message:send`**
  - Payload: `{ receiverId: string, text: string, clientTempId?: string }`
  - `senderId` is always derived from the verified JWT session cookie (never from the payload).
  - Message is validated and saved in MongoDB before emission.
  - Retrying with the same `(senderId, clientTempId)` is idempotent and returns the existing saved message.
  - Ack callback: `{ ok: true, message }` or `{ ok: false, error }`.

### Server → Client

- **`presence:snapshot`**: `{ onlineUserIds: string[] }` (sent on connection)
- **`presence:update`**: `{ userId: string, isOnline: boolean, lastSeenAt: string | null }` (emitted only when a user goes online on their first active tab or offline after their last tab disconnects)
- **`message:new`**: saved message object (emitted **only** to `user:<senderId>` and `user:<receiverId>`)
- **`user:updated`**: safe updated user object when a user edits their profile
