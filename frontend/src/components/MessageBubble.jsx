function formatTime(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function MessageBubble({ message, isOwn }) {
  const time = formatTime(message.createdAt);

  return (
    <div className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'}`}>
      <div
        className={`max-w-[78%] sm:max-w-[68%] rounded-xl px-3.5 py-2 text-sm leading-relaxed break-words ${
          isOwn
            ? 'rounded-br-xs bg-emerald-600 text-white'
            : 'rounded-bl-xs border border-gray-200 bg-white text-gray-900'
        }`}
      >
        <p className="whitespace-pre-wrap">{message.text}</p>
      </div>
      {time && (
        <time
          dateTime={message.createdAt}
          className="mt-1 px-1 text-[11px] tabular-nums text-gray-400"
        >
          {time}
        </time>
      )}
    </div>
  );
}
