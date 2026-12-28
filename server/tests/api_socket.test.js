import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'http';
import { io as createClient } from 'socket.io-client';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { createSocketServer } from '../src/socket/index.js';

let mongod;
let httpServer;
let io;
let baseUrl;

async function jsonRequest(path, { method = 'GET', body, cookie } = {}) {
  const headers = {
    'X-Requested-With': 'XMLHttpRequest',
  };
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (cookie) {
    headers['Cookie'] = cookie;
  }

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const setCookie = res.headers.getSetCookie?.() || [];
  const rawCookie = setCookie.length > 0 ? setCookie[0].split(';')[0] : null;
  const data = await res.json().catch(() => null);
  return { status: res.status, data, cookie: rawCookie, setCookieHeaders: setCookie };
}

function connectSocket(cookie) {
  return new Promise((resolve, reject) => {
    const socket = createClient(baseUrl, {
      extraHeaders: cookie ? { Cookie: cookie } : {},
      transports: ['polling', 'websocket'],
      reconnection: false,
      timeout: 5000,
    });
    socket.once('connect', () => resolve(socket));
    socket.once('connect_error', (err) => {
      socket.close();
      reject(err);
    });
  });
}

function emitWithAck(socket, event, payload) {
  return new Promise((resolve) => {
    socket.emit(event, payload, (response) => resolve(response));
  });
}

function waitForEvent(socket, event, predicate = () => true, timeoutMs = 4000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off(event, onEvent);
      reject(new Error(`Timed out waiting for event "${event}"`));
    }, timeoutMs);

    function onEvent(payload) {
      if (predicate(payload)) {
        clearTimeout(timer);
        socket.off(event, onEvent);
        resolve(payload);
      }
    }

    socket.on(event, onEvent);
  });
}

test.before(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());

  const socketBundle = createSocketServer();
  io = socketBundle.io;
  const app = createApp({ io, presence: socketBundle.presence });
  httpServer = http.createServer(app);
  io.attach(httpServer);

  await new Promise((resolve) => httpServer.listen(0, '127.0.0.1', resolve));
  const address = httpServer.address();
  baseUrl = `http://127.0.0.1:${address.port}`;
});

test.after(async () => {
  if (io) io.close();
  if (httpServer) {
    await new Promise((resolve) => httpServer.close(resolve));
  }
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

test('full auth, presence, real-time messaging, idempotency, profile edit, and third-user isolation', async () => {
  // 1. Unauthenticated REST & Socket requests are rejected
  const unauthMe = await jsonRequest('/api/auth/me');
  assert.equal(unauthMe.status, 401);

  const unauthUsers = await jsonRequest('/api/users');
  assert.equal(unauthUsers.status, 401);

  await assert.rejects(() => connectSocket(null), /Authentication required/i);

  // 2. Register Alice, Bob, and Charlie
  const aliceSignup = await jsonRequest('/api/auth/signup', {
    method: 'POST',
    body: {
      fullName: 'Alice Carter',
      email: 'alice@example.com',
      password: 'password123',
    },
  });
  assert.equal(aliceSignup.status, 201);
  assert.ok(aliceSignup.cookie);
  assert.equal(aliceSignup.data.user.passwordHash, undefined);
  assert.match(aliceSignup.setCookieHeaders[0], /HttpOnly/i);

  // Duplicate email prevented
  const duplicate = await jsonRequest('/api/auth/signup', {
    method: 'POST',
    body: {
      fullName: 'Alice Clone',
      email: 'ALICE@example.com',
      password: 'password123',
    },
  });
  assert.equal(duplicate.status, 409);

  const bobSignup = await jsonRequest('/api/auth/signup', {
    method: 'POST',
    body: {
      fullName: 'Bob Patel',
      email: 'bob@example.com',
      password: 'password123',
    },
  });
  assert.equal(bobSignup.status, 201);

  const charlieSignup = await jsonRequest('/api/auth/signup', {
    method: 'POST',
    body: {
      fullName: 'Charlie Kim',
      email: 'charlie@example.com',
      password: 'password123',
    },
  });
  assert.equal(charlieSignup.status, 201);

  const aliceId = aliceSignup.data.user._id;
  const bobId = bobSignup.data.user._id;
  const charlieId = charlieSignup.data.user._id;

  // 3. Invalid password fails login; valid login succeeds
  const badLogin = await jsonRequest('/api/auth/login', {
    method: 'POST',
    body: { email: 'alice@example.com', password: 'wrongpassword' },
  });
  assert.equal(badLogin.status, 401);

  const aliceLogin = await jsonRequest('/api/auth/login', {
    method: 'POST',
    body: { email: 'alice@example.com', password: 'password123' },
  });
  assert.equal(aliceLogin.status, 200);
  const aliceCookie = aliceLogin.cookie;
  const bobCookie = bobSignup.cookie;
  const charlieCookie = charlieSignup.cookie;

  // 4. GET /api/auth/me restores session & GET /api/users excludes logged-in user
  const me = await jsonRequest('/api/auth/me', { cookie: aliceCookie });
  assert.equal(me.status, 200);
  assert.equal(me.data.user._id, aliceId);

  const aliceUsers = await jsonRequest('/api/users', { cookie: aliceCookie });
  assert.equal(aliceUsers.status, 200);
  assert.equal(aliceUsers.data.users.some((u) => u._id === aliceId), false);
  assert.equal(aliceUsers.data.users.some((u) => u._id === bobId), true);
  assert.equal(aliceUsers.data.users.some((u) => u._id === charlieId), true);

  // 5. Connect Socket.IO (including TWO tabs for Alice to verify multi-tab presence)
  const aliceTab1 = await connectSocket(aliceCookie);
  const aliceTab2 = await connectSocket(aliceCookie);
  const bobSocket = await connectSocket(bobCookie);
  const charlieSocket = await connectSocket(charlieCookie);

  // Verify Bob sees Alice online
  const bobUsersOnline = await jsonRequest('/api/users', { cookie: bobCookie });
  const aliceFromBob = bobUsersOnline.data.users.find((u) => u._id === aliceId);
  assert.equal(aliceFromBob.isOnline, true);

  // Closing only one of Alice's tabs must keep Alice online
  aliceTab1.close();
  await new Promise((r) => setTimeout(r, 150));
  const bobUsersStillOnline = await jsonRequest('/api/users', { cookie: bobCookie });
  assert.equal(
    bobUsersStillOnline.data.users.find((u) => u._id === aliceId).isOnline,
    true
  );

  // 6. Send message over Socket.IO with forged senderId -> server derives sender from cookie!
  let charlieSawSecret = false;
  charlieSocket.on('message:new', () => {
    charlieSawSecret = true;
  });

  const bobReceivePromise = waitForEvent(bobSocket, 'message:new');
  const sendAck = await emitWithAck(aliceTab2, 'message:send', {
    senderId: charlieId, // forged! must be ignored
    receiverId: bobId,
    text: 'Private message from Alice to Bob',
    clientTempId: 'temp-retry-1',
  });
  assert.equal(sendAck.ok, true);
  assert.equal(sendAck.message.senderId, aliceId);
  assert.equal(sendAck.message.receiverId, bobId);

  const bobReceived = await bobReceivePromise;
  assert.equal(bobReceived._id, sendAck.message._id);
  assert.equal(bobReceived.text, 'Private message from Alice to Bob');

  // Empty message rejected
  const emptyAck = await emitWithAck(aliceTab2, 'message:send', {
    receiverId: bobId,
    text: '   ',
  });
  assert.equal(emptyAck.ok, false);

  // Retrying with same clientTempId returns exact same DB message (no duplicate!)
  const retryAck = await emitWithAck(aliceTab2, 'message:send', {
    receiverId: bobId,
    text: 'Private message from Alice to Bob',
    clientTempId: 'temp-retry-1',
  });
  assert.equal(retryAck.ok, true);
  assert.equal(retryAck.message._id, sendAck.message._id);

  // Wait briefly to confirm Charlie NEVER received Alice->Bob message
  await new Promise((r) => setTimeout(r, 150));
  assert.equal(charlieSawSecret, false);

  // 7. REST conversation history scoping & third-user isolation
  const aliceHistory = await jsonRequest(`/api/messages/${bobId}`, { cookie: aliceCookie });
  assert.equal(aliceHistory.status, 200);
  assert.equal(aliceHistory.data.messages.length, 1);

  const bobHistory = await jsonRequest(`/api/messages/${aliceId}`, { cookie: bobCookie });
  assert.equal(bobHistory.status, 200);
  assert.equal(bobHistory.data.messages.length, 1);

  const charlieHistoryWithAlice = await jsonRequest(`/api/messages/${aliceId}`, {
    cookie: charlieCookie,
  });
  assert.equal(charlieHistoryWithAlice.status, 200);
  assert.equal(charlieHistoryWithAlice.data.messages.length, 0);

  const charlieHistoryWithBob = await jsonRequest(`/api/messages/${bobId}`, {
    cookie: charlieCookie,
  });
  assert.equal(charlieHistoryWithBob.status, 200);
  assert.equal(charlieHistoryWithBob.data.messages.length, 0);

  // Latest message appears in GET /api/users for both Alice and Bob, NOT Charlie
  const aliceListAfter = await jsonRequest('/api/users', { cookie: aliceCookie });
  assert.equal(
    aliceListAfter.data.users.find((u) => u._id === bobId).latestMessage.text,
    'Private message from Alice to Bob'
  );
  assert.equal(
    aliceListAfter.data.users.find((u) => u._id === charlieId).latestMessage,
    null
  );

  // 8. Profile edit persists and rejects unsafe URL schemes
  const badAvatar = await jsonRequest('/api/users/me', {
    method: 'PATCH',
    cookie: aliceCookie,
    body: { profilePicture: 'javascript:alert(1)' },
  });
  assert.equal(badAvatar.status, 400);

  const updatedProfile = await jsonRequest('/api/users/me', {
    method: 'PATCH',
    cookie: aliceCookie,
    body: {
      fullName: 'Alice C.',
      profilePicture: 'https://example.com/alice.png',
    },
  });
  assert.equal(updatedProfile.status, 200);
  assert.equal(updatedProfile.data.user.fullName, 'Alice C.');

  // 9. Closing Alice's final tab marks her offline
  const offlineEventPromise = waitForEvent(
    bobSocket,
    'presence:update',
    (ev) => ev.userId === aliceId && ev.isOnline === false
  );
  aliceTab2.close();
  const offlineEvent = await offlineEventPromise;
  assert.equal(offlineEvent.isOnline, false);
  assert.ok(offlineEvent.lastSeenAt);

  // 10. Logout clears cookie
  const logoutRes = await jsonRequest('/api/auth/logout', {
    method: 'POST',
    cookie: aliceCookie,
  });
  assert.equal(logoutRes.status, 200);
  assert.match(logoutRes.setCookieHeaders[0], /token=;/);

  bobSocket.close();
  charlieSocket.close();
});
