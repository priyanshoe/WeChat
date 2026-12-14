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
  sending,
  onSendMessage,
  onRetryMessages,
  onBack,
}) {
  const bottomRef = useRef(null);

  useEffect(() => {
    if (bottomRef.current && typeof bottomRef.current.scrollIntoView === 'function') {
      bottomRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [selectedUser?._id, selectedUser?.id, messages.length]);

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

  const partnerName =
    selectedUser.fullName || selectedUser.name || 'Selected User';
  const partnerAvatar =
    selectedUser.profilePicture || selectedUser.avatar || '';
  const partnerSubtitle = selectedUser.email || selectedUser.username || '';

  return (
    <section
      aria-label={`Chat with ${partnerName}`}
      className="flex h-full flex-1 flex-col bg-gray-50 min-w-0"
    >
      {/* Selected user header */}
      <div className="flex h-16 shrink-0 items-center gap-3 border-b border-gray-200 bg-white px-4">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to users list"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100 md:hidden"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>

        {partnerAvatar ? (
          <img
            src={partnerAvatar}
            alt={partnerName}
            className="h-9 w-9 rounded-full object-cover border border-gray-200 shrink-0"
          />
        ) : (
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-100 text-xs font-semibold text-gray-700 border border-gray-200 shrink-0">
            {getInitials(partnerName)}
          </div>
        )}

        <div className="min-w-0">
          <h2 className="truncate text-sm font-semibold text-gray-900">
            {partnerName}
          </h2>
          {partnerSubtitle && (
            <p className="truncate text-xs text-gray-500">{partnerSubtitle}</p>
          )}
        </div>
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
            {messages.map((msg) => {
              const msgId = msg._id || msg.id;
              const senderId =
                typeof msg.senderId === 'object' ? msg.senderId?._id : msg.senderId;
              return (
                <MessageBubble
                  key={msgId}
                  message={msg}
                  isOwn={senderId === currentUserId}
                />
              );
            })}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      <MessageInput
        onSend={onSendMessage}
        sending={sending}
        disabled={loadingMessages}
      />
    </section>
  );
}
