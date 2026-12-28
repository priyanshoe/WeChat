import { useEffect, useRef } from 'react';
import { ArrowLeft, MessageSquare, RefreshCw } from 'lucide-react';
import MessageBubble from './MessageBubble.jsx';
import MessageInput from './MessageInput.jsx';

function getInitials(name) {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function ChatWindow({
  currentUserId,
  selectedUser,
  messages,
  loadingMessages,
  messagesError,
  connectionState,
  onSendMessage,
  onRetryMessage,
  onDismissMessage,
  onRetryMessages,
  onBack,
}) {
  const bottomRef = useRef(null);

  useEffect(() => {
    if (bottomRef.current && typeof bottomRef.current.scrollIntoView === 'function') {
      bottomRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [selectedUser?._id, messages.length]);

  if (!selectedUser) {
    return (
      <section
        aria-label="Chat workspace"
        className="flex h-full flex-1 flex-col items-center justify-center bg-gray-50 px-6 text-center"
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-full border border-gray-200 bg-white text-emerald-600">
          <MessageSquare className="h-5 w-5" />
        </div>
        <p className="mt-4 text-base font-medium text-gray-800">
          Select a user to start chatting.
        </p>
      </section>
    );
  }

  const partnerName = selectedUser.fullName || 'Selected User';
  const partnerAvatar = selectedUser.profilePicture || '';
  const isOnline = Boolean(selectedUser.isOnline);

  return (
    <section
      aria-label={`Chat with ${partnerName}`}
      className="flex h-full flex-1 flex-col bg-gray-50 min-w-0"
    >
      {/* Selected user header */}
      <div className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-gray-200 bg-white px-4">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to users list"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100 md:hidden"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          <div className="relative shrink-0">
            {partnerAvatar ? (
              <img
                src={partnerAvatar}
                alt={partnerName}
                referrerPolicy="no-referrer"
                className="h-9 w-9 rounded-full object-cover border border-gray-200"
              />
            ) : (
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-100 text-xs font-semibold text-gray-700 border border-gray-200">
                {getInitials(partnerName)}
              </div>
            )}
            <span
              aria-hidden="true"
              className={`absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full ring-2 ring-white ${
                isOnline ? 'bg-emerald-500' : 'bg-gray-300'
              }`}
            />
          </div>

          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold text-gray-900">
              {partnerName}
            </h2>
            <p className="truncate text-xs text-gray-500">
              <span className={isOnline ? 'font-medium text-emerald-700' : 'text-gray-400'}>
                {isOnline ? 'Online' : 'Offline'}
              </span>
              {selectedUser.email && (
                <>
                  <span aria-hidden="true" className="mx-1.5 text-gray-300">
                    ·
                  </span>
                  <span>{selectedUser.email}</span>
                </>
              )}
            </p>
          </div>
        </div>

        {connectionState === 'reconnecting' && (
          <span className="shrink-0 text-xs font-medium text-amber-700">
            Reconnecting...
          </span>
        )}
      </div>

      {/* Messages area */}
      <div className="chat-scroll flex-1 overflow-y-auto px-4 py-4 sm:px-6">
        {loadingMessages ? (
          <div className="space-y-3" aria-label="Loading messages">
            <div className="h-10 w-48 rounded-xl bg-gray-200 animate-pulse" />
            <div className="ml-auto h-10 w-56 rounded-xl bg-emerald-100 animate-pulse" />
            <div className="h-12 w-64 rounded-xl bg-gray-200 animate-pulse" />
          </div>
        ) : messagesError ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <p className="text-sm text-red-600">{messagesError}</p>
            <button
              type="button"
              onClick={onRetryMessages}
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Retry</span>
            </button>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <p className="text-sm font-medium text-gray-700">No messages yet</p>
            <p className="mt-1 text-xs text-gray-500">
              Send a message below to start chatting with {partnerName}.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {messages.map((msg) => (
              <MessageBubble
                key={msg._id || msg.clientTempId}
                message={msg}
                isOwn={msg.senderId === currentUserId}
                onRetry={onRetryMessage}
                onDismiss={onDismissMessage}
              />
            ))}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      <MessageInput onSend={onSendMessage} disabled={loadingMessages} />
    </section>
  );
}
