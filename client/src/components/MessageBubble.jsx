import { RotateCcw, X } from 'lucide-react';

function formatTime(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function MessageBubble({ message, isOwn, onRetry, onDismiss }) {
  const time = formatTime(message.createdAt);
  const isSending = message.status === 'sending';
  const isFailed = message.status === 'failed';

  return (
    <div className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'}`}>
      <div
        className={`max-w-[78%] sm:max-w-[68%] rounded-xl px-3.5 py-2 text-sm leading-relaxed break-words ${
          isFailed
            ? 'rounded-br-xs border border-red-200 bg-red-50 text-red-900'
            : isOwn
              ? `rounded-br-xs bg-emerald-600 text-white ${isSending ? 'opacity-75' : ''}`
              : 'rounded-bl-xs border border-gray-200 bg-white text-gray-900'
        }`}
      >
        <p className="whitespace-pre-wrap">{message.text}</p>
      </div>

      {isFailed ? (
        <div className="mt-1 flex items-center gap-2 px-1 text-[11px] text-red-600">
          <span>{message.error || 'Failed to send'}</span>
          <button
            type="button"
            onClick={() => onRetry?.(message)}
            className="inline-flex items-center gap-1 font-medium text-red-700 hover:underline"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Retry</span>
          </button>
          <button
            type="button"
            onClick={() => onDismiss?.(message)}
            aria-label="Dismiss failed message"
            className="text-gray-400 hover:text-gray-700"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      ) : (
        <div className="mt-1 flex items-center gap-1.5 px-1 text-[11px] tabular-nums text-gray-400">
          {isSending ? (
            <span>Sending...</span>
          ) : (
            time && <time dateTime={message.createdAt}>{time}</time>
          )}
        </div>
      )}
    </div>
  );
}
