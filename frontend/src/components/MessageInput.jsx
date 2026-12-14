import { useState, useRef } from 'react';
import { Send } from 'lucide-react';

export default function MessageInput({ onSend, sending, disabled }) {
  const [text, setText] = useState('');
  const inputRef = useRef(null);

  const trimmed = text.trim();

  async function submit() {
    if (!trimmed || sending || disabled) return;
    const payload = trimmed;
    setText('');
    const success = await onSend(payload);
    if (!success) {
      setText(payload);
    } else {
      inputRef.current?.focus();
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    submit();
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex items-center gap-2 border-t border-gray-200 bg-white px-4 py-3"
    >
      <label htmlFor="message-input" className="sr-only">
        Type a message
      </label>
      <input
        id="message-input"
        ref={inputRef}
        type="text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Type a message..."
        autoComplete="off"
        disabled={disabled}
        className="flex-1 rounded-lg border border-gray-300 bg-gray-50 px-3.5 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-emerald-600 focus:bg-white focus:outline-none"
      />
      <button
        type="submit"
        disabled={!trimmed || sending || disabled}
        aria-label="Send message"
        className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 text-sm font-medium text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-400 transition-colors"
      >
        <Send className="h-4 w-4" />
        <span className="hidden sm:inline">Send</span>
      </button>
    </form>
  );
}
