import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../components/Sidebar.jsx';
import ChatWindow from '../components/ChatWindow.jsx';
import ProfileModal from '../components/ProfileModal.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { userService } from '../services/userService.js';
import { messageService } from '../services/messageService.js';
import { connectSocket, emitMessage } from '../services/socketService.js';
import { getApiErrorMessage } from '../services/api.js';

function createTempId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `tmp_${crypto.randomUUID()}`;
  }
  return `tmp_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Merges incoming server message(s) into a thread, deduplicating by DB _id
 * and replacing any matching optimistic message with the same clientTempId.
 */
function mergeMessageList(existing, incomingList) {
  const next = [...existing];

  for (const incoming of incomingList) {
    if (!incoming) continue;

    const existingById = incoming._id
      ? next.findIndex((item) => item._id === incoming._id)
      : -1;
    if (existingById !== -1) {
      next[existingById] = { ...incoming, status: 'sent' };
      continue;
    }

    const existingByTemp = incoming.clientTempId
      ? next.findIndex((item) => item.clientTempId === incoming.clientTempId)
      : -1;
    if (existingByTemp !== -1) {
      next[existingByTemp] = { ...incoming, status: 'sent' };
      continue;
    }

    next.push({ ...incoming, status: incoming.status || 'sent' });
  }

  return next.sort((a, b) => {
    const timeA = new Date(a.createdAt || 0).getTime();
    const timeB = new Date(b.createdAt || 0).getTime();
    if (timeA !== timeB) return timeA - timeB;
    return String(a._id || a.clientTempId || '').localeCompare(
      String(b._id || b.clientTempId || '')
    );
  });
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { user, updateProfile, logout } = useAuth();

  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [usersError, setUsersError] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUserId, setSelectedUserId] = useState(null);

  const [messages, setMessages] = useState([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [messagesError, setMessagesError] = useState('');

  const [connectionState, setConnectionState] = useState('connecting');
  const [profileOpen, setProfileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const currentUserId = user?._id;
  const selectedUserIdRef = useRef(selectedUserId);
  const hasConnectedOnceRef = useRef(false);

  useEffect(() => {
    selectedUserIdRef.current = selectedUserId;
  }, [selectedUserId]);

  const fetchUsers = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setLoadingUsers(true);
    }
    setUsersError('');
    try {
      const data = await userService.getUsers();
      setUsers(data.filter((item) => item._id !== currentUserId));
    } catch (error) {
      setUsersError(getApiErrorMessage(error, 'Failed to load users.'));
    } finally {
      if (!silent) {
        setLoadingUsers(false);
      }
    }
  }, [currentUserId]);

  const fetchMessages = useCallback(async (partnerId, { silent = false } = {}) => {
    if (!partnerId) return;
    if (!silent) {
      setLoadingMessages(true);
    }
    setMessagesError('');

    try {
      const [history, latestPartner] = await Promise.allSettled([
        messageService.getMessages(partnerId),
        userService.getUserById(partnerId),
      ]);

      if (selectedUserIdRef.current !== partnerId) return;

      if (history.status === 'fulfilled') {
        setMessages((prev) => {
          // Keep unsent local failed/sending messages scoped to this conversation
          const localPending = silent
            ? prev.filter(
                (m) =>
                  (m.status === 'sending' || m.status === 'failed') &&
                  m.receiverId === partnerId
              )
            : [];
          return mergeMessageList(localPending, history.value);
        });
      } else {
        throw history.reason;
      }

      if (latestPartner.status === 'fulfilled' && latestPartner.value) {
        setUsers((prev) =>
          prev.map((u) =>
            u._id === latestPartner.value._id
              ? { ...u, ...latestPartner.value, latestMessage: u.latestMessage }
              : u
          )
        );
      }
    } catch (error) {
      if (selectedUserIdRef.current === partnerId) {
        setMessagesError(getApiErrorMessage(error, 'Failed to load messages.'));
        if (!silent) {
          setMessages([]);
        }
      }
    } finally {
      if (!silent && selectedUserIdRef.current === partnerId) {
        setLoadingMessages(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!currentUserId) return;
    fetchUsers();
  }, [currentUserId, fetchUsers]);

  // Attach real-time Socket.IO listeners on the single reusable connection
  useEffect(() => {
    if (!currentUserId) return undefined;

    const socket = connectSocket();
    setConnectionState(socket.connected ? 'connected' : 'connecting');

    function handleConnect() {
      setConnectionState('connected');
      if (hasConnectedOnceRef.current) {
        // Reconnected after drop: refresh users presence and active thread missed messages
        fetchUsers({ silent: true });
        if (selectedUserIdRef.current) {
          fetchMessages(selectedUserIdRef.current, { silent: true });
        }
      } else {
        hasConnectedOnceRef.current = true;
      }
    }

    function handleDisconnect() {
      setConnectionState('reconnecting');
    }

    function handleConnectError() {
      setConnectionState('reconnecting');
    }

    function handlePresenceSnapshot(payload) {
      const onlineSet = new Set(payload?.onlineUserIds || []);
      setUsers((prev) =>
        prev.map((u) => ({
          ...u,
          isOnline: onlineSet.has(u._id),
        }))
      );
    }

    function handlePresenceUpdate({ userId, isOnline, lastSeenAt }) {
      setUsers((prev) =>
        prev.map((u) =>
          u._id === userId
            ? {
                ...u,
                isOnline: Boolean(isOnline),
                lastSeenAt: lastSeenAt ?? u.lastSeenAt,
              }
            : u
        )
      );
    }

    function handleUserUpdated(updatedUser) {
      if (!updatedUser?._id || updatedUser._id === currentUserId) return;
      setUsers((prev) => {
        const exists = prev.some((u) => u._id === updatedUser._id);
        if (!exists) {
          return [...prev, updatedUser].sort((a, b) =>
            (a.fullName || '').localeCompare(b.fullName || '')
          );
        }
        return prev.map((u) =>
          u._id === updatedUser._id
            ? { ...u, ...updatedUser, latestMessage: u.latestMessage }
            : u
        );
      });
    }

    function handleNewMessage(incoming) {
      if (!incoming?._id) return;
      const partnerId =
        incoming.senderId === currentUserId
          ? incoming.receiverId
          : incoming.senderId;

      if (!partnerId) return;

      // Update sidebar latestMessage preview (or fetch users if a brand-new user messaged us)
      setUsers((prev) => {
        const exists = prev.some((u) => u._id === partnerId);
        if (!exists) {
          fetchUsers({ silent: true });
          return prev;
        }
        return prev.map((u) =>
          u._id === partnerId ? { ...u, latestMessage: incoming } : u
        );
      });

      // Only append if this message belongs to the currently open conversation
      if (selectedUserIdRef.current === partnerId) {
        setMessages((prev) => mergeMessageList(prev, [incoming]));
      }
    }

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('connect_error', handleConnectError);
    socket.on('presence:snapshot', handlePresenceSnapshot);
    socket.on('presence:update', handlePresenceUpdate);
    socket.on('user:updated', handleUserUpdated);
    socket.on('message:new', handleNewMessage);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('connect_error', handleConnectError);
      socket.off('presence:snapshot', handlePresenceSnapshot);
      socket.off('presence:update', handlePresenceUpdate);
      socket.off('user:updated', handleUserUpdated);
      socket.off('message:new', handleNewMessage);
    };
  }, [currentUserId, fetchUsers, fetchMessages]);

  function handleSelectUser(contact) {
    setSelectedUserId(contact._id);
    setMessages([]);
    fetchMessages(contact._id);
  }

  async function dispatchMessage({ receiverId, text, clientTempId }) {
    try {
      const saved = await emitMessage({ receiverId, text, clientTempId });
      setUsers((prev) =>
        prev.map((u) =>
          u._id === receiverId ? { ...u, latestMessage: saved } : u
        )
      );
      if (selectedUserIdRef.current === receiverId) {
        setMessages((prev) => mergeMessageList(prev, [saved]));
      }
    } catch (error) {
      if (selectedUserIdRef.current === receiverId) {
        setMessages((prev) =>
          prev.map((item) =>
            item.clientTempId === clientTempId
              ? {
                  ...item,
                  status: 'failed',
                  error: error?.message || 'Failed to send message.',
                }
              : item
          )
        );
      }
    }
  }

  function handleSendMessage(text) {
    const receiverId = selectedUserId;
    if (!receiverId || !currentUserId) return;

    const clientTempId = createTempId();
    const optimistic = {
      _id: null,
      clientTempId,
      senderId: currentUserId,
      receiverId,
      text,
      createdAt: new Date().toISOString(),
      status: 'sending',
    };

    setMessages((prev) => [...prev, optimistic]);
    dispatchMessage({ receiverId, text, clientTempId });
  }

  function handleRetryMessage(failedMsg) {
    if (!failedMsg?.receiverId || !failedMsg?.text) return;
    const clientTempId = failedMsg.clientTempId || createTempId();
    setMessages((prev) =>
      prev.map((item) =>
        item.clientTempId === clientTempId
          ? { ...item, status: 'sending', error: '' }
          : item
      )
    );
    dispatchMessage({
      receiverId: failedMsg.receiverId,
      text: failedMsg.text,
      clientTempId,
    });
  }

  function handleDismissMessage(failedMsg) {
    setMessages((prev) =>
      prev.filter((item) => item.clientTempId !== failedMsg.clientTempId)
    );
  }

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } catch (error) {
      setUsersError(error.message || 'Failed to log out.');
    } finally {
      setLoggingOut(false);
    }
  }

  const filteredUsers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const sorted = [...users].sort((a, b) => {
      const timeA = a.latestMessage?.createdAt
        ? new Date(a.latestMessage.createdAt).getTime()
        : 0;
      const timeB = b.latestMessage?.createdAt
        ? new Date(b.latestMessage.createdAt).getTime()
        : 0;
      if (timeA !== timeB) return timeB - timeA;
      if (a.isOnline !== b.isOnline) return a.isOnline ? -1 : 1;
      return (a.fullName || '').localeCompare(b.fullName || '');
    });

    if (!query) return sorted;
    return sorted.filter((u) => {
      const name = (u.fullName || '').toLowerCase();
      const email = (u.email || '').toLowerCase();
      return name.includes(query) || email.includes(query);
    });
  }, [users, searchQuery]);

  const selectedUser = useMemo(
    () => users.find((u) => u._id === selectedUserId) || null,
    [users, selectedUserId]
  );

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-gray-50">
      <div
        className={`${
          selectedUser ? 'hidden md:flex' : 'flex'
        } h-full w-full md:w-auto shrink-0`}
      >
        <Sidebar
          currentUser={user}
          users={filteredUsers}
          selectedUserId={selectedUserId}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          loadingUsers={loadingUsers}
          usersError={usersError}
          onSelectUser={handleSelectUser}
          onRetryUsers={() => fetchUsers()}
          onEditProfile={() => setProfileOpen(true)}
          onLogout={handleLogout}
          loggingOut={loggingOut}
        />
      </div>

      <div
        className={`${
          selectedUser ? 'flex' : 'hidden md:flex'
        } h-full min-w-0 flex-1`}
      >
        <ChatWindow
          currentUserId={currentUserId}
          selectedUser={selectedUser}
          messages={messages}
          loadingMessages={loadingMessages}
          messagesError={messagesError}
          connectionState={connectionState}
          onSendMessage={handleSendMessage}
          onRetryMessage={handleRetryMessage}
          onDismissMessage={handleDismissMessage}
          onRetryMessages={() => fetchMessages(selectedUserId)}
          onBack={() => {
            setSelectedUserId(null);
            setMessages([]);
          }}
        />
      </div>

      <ProfileModal
        isOpen={profileOpen}
        user={user}
        onClose={() => setProfileOpen(false)}
        onSave={updateProfile}
      />
    </div>
  );
}
