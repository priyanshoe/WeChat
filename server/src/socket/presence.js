/**
 * Tracks active Socket.IO connection IDs per authenticated user.
 * A user remains online as long as at least one tab/connection is open.
 */
export class PresenceTracker {
  constructor() {
    this.connectionsByUser = new Map();
  }

  addConnection(userId, socketId) {
    const id = String(userId);
    let sockets = this.connectionsByUser.get(id);
    const wasOffline = !sockets || sockets.size === 0;
    if (!sockets) {
      sockets = new Set();
      this.connectionsByUser.set(id, sockets);
    }
    sockets.add(socketId);
    return { becameOnline: wasOffline, connectionCount: sockets.size };
  }

  removeConnection(userId, socketId) {
    const id = String(userId);
    const sockets = this.connectionsByUser.get(id);
    if (!sockets) {
      return { becameOffline: false, connectionCount: 0 };
    }
    sockets.delete(socketId);
    if (sockets.size === 0) {
      this.connectionsByUser.delete(id);
      return { becameOffline: true, connectionCount: 0 };
    }
    return { becameOffline: false, connectionCount: sockets.size };
  }

  isOnline(userId) {
    const sockets = this.connectionsByUser.get(String(userId));
    return Boolean(sockets && sockets.size > 0);
  }

  getOnlineUserIds() {
    return [...this.connectionsByUser.keys()];
  }

  clear() {
    this.connectionsByUser.clear();
  }
}
