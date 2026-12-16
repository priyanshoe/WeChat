import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../components/Sidebar.jsx';
import ChatWindow from '../components/ChatWindow.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { userService } from '../services/userService.js';
import { messageService } from '../services/messageService.js';
import { getApiErrorMessage } from '../services/api.js';
import Chat from '../socket/Chat.jsx';

export default function Dashboard() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [users, setUsers] = useState([]);
  console.log(users);
  
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [usersError, setUsersError] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);

  const [messages, setMessages] = useState([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [messagesError, setMessagesError] = useState('');

  const [sending, setSending] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const currentUserId = user?._id || user?.id;

  const fetchUsers = useCallback(async () => {
    setLoadingUsers(true);
    setUsersError('');
    try {
      const data = await userService.getUsers();
      const filtered = data.filter((item) => {
        const itemId = item._id || item.id;
        return itemId !== currentUserId;
      });
      setUsers(filtered);
    } catch (error) {
      setUsersError(getApiErrorMessage(error, 'Failed to load users.'));
    } finally {
      setLoadingUsers(false);
    }
  }, [currentUserId]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const fetchMessages = useCallback(async (userId) => {
    if (!userId) return;
    setLoadingMessages(true);
    setMessagesError('');
    try {
      const [messagesRes, userRes] = await Promise.allSettled([
        messageService.getMessages(userId),
        userService.getUserById(userId),
      ]);

      if (messagesRes.status === 'fulfilled') {
        setMessages(messagesRes.value);
      } else {
        throw messagesRes.reason;
      }

      if (userRes.status === 'fulfilled' && userRes.value) {
        setSelectedUser(userRes.value);
      }
    } catch (error) {
      setMessagesError(getApiErrorMessage(error, 'Failed to load messages.'));
      setMessages([]);
    } finally {
      setLoadingMessages(false);
    }
  }, []);

  function handleSelectUser(contact) {
    setSelectedUser(contact);
    const contactId = contact._id || contact.id;
    fetchMessages(contactId);
  }

  async function handleSendMessage(text) {
    const receiverId = selectedUser?._id || selectedUser?.id;
    if (!receiverId) return false;

    setSending(true);
    setMessagesError('');
    try {
      const createdMessage = await messageService.sendMessage({
        receiverId,
        text,
      });
      setMessages((prev) => [...prev, createdMessage]);
      return true;
    } catch (error) {
      setMessagesError(getApiErrorMessage(error, 'Failed to send message.'));
      return false;
    } finally {
      setSending(false);
    }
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
    if (!query) return users;
    return users.filter((u) => {
      const name = (u.fullName || u.name || '').toLowerCase();
      const email = (u.email || '').toLowerCase();
      const username = (u.username || '').toLowerCase();
      return (
        name.includes(query) || email.includes(query) || username.includes(query)
      );
    });
  }, [users, searchQuery]);

  const selectedUserId = selectedUser?._id || selectedUser?.id || null;

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-gray-50">
      <Chat setMessages={setMessages} setUsers={setUsers}/>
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
          onRetryUsers={fetchUsers}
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
          sending={sending}
          onSendMessage={handleSendMessage}
          onRetryMessages={() => fetchMessages(selectedUserId)}
          onBack={() => setSelectedUser(null)}
        />
      </div>
    </div>
  );
}
