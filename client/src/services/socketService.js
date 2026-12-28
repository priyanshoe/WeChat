import { io } from 'socket.io-client';
import { getSocketUrl } from './api.js';

let socketInstance = null;

/**
 * Returns the single reusable Socket.IO connection for the current authenticated session.
 */
export function connectSocket() {
  if (socketInstance) {
    if (!socketInstance.connected && !socketInstance.active) {
      socketInstance.connect();
    }
    return socketInstance;
  }

  const url = getSocketUrl();
  const options = {
    withCredentials: true,
    autoConnect: true,
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
  };

  socketInstance = url ? io(url, options) : io(options);
  return socketInstance;
}

export function getSocket() {
  return socketInstance;
}

export function disconnectSocket() {
  if (socketInstance) {
    socketInstance.removeAllListeners();
    socketInstance.disconnect();
    socketInstance = null;
  }
}

/**
 * Sends a chat message over Socket.IO and resolves with the saved DB message.
 * Rejects on timeout, disconnect, or server validation error.
 */
export function emitMessage({ receiverId, text, clientTempId, timeoutMs = 8000 }) {
  return new Promise((resolve, reject) => {
    const socket = socketInstance;
    if (!socket || !socket.connected) {
      reject(new Error('You are currently offline. Reconnecting...'));
      return;
    }

    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        reject(new Error('Message timed out. Please retry.'));
      }
    }, timeoutMs);

    socket.emit('message:send', { receiverId, text, clientTempId }, (response) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);

      if (response?.ok && response.message) {
        resolve(response.message);
      } else {
        reject(new Error(response?.error || 'Failed to send message.'));
      }
    });
  });
}
