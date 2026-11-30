import { useState } from "react";

const MAX_MESSAGE_LENGTH = 2000;

export default function InputBox({ onSend, isLoading }) {
  const [text, setText] = useState("");

  const handleSubmit = (event) => {
    event.preventDefault();
    const message = text.trim();

    if (!message || isLoading) return;

    onSend(message);
    setText("");
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  };

  return (
    <form onSubmit={handleSubmit} className="border-t border-gray-200 bg-white p-4">
      <label htmlFor="chat-message" className="sr-only">
        Message
      </label>

      <div className="flex items-end gap-3">
        <div className="min-w-0 flex-1">
          <textarea
            id="chat-message"
            value={text}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isLoading}
            maxLength={MAX_MESSAGE_LENGTH}
            rows="2"
            placeholder="Ask for a plant-based recipe..."
            className="block w-full resize-none rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none transition focus:border-green-500 focus:ring-2 focus:ring-green-100 disabled:bg-gray-100"
          />
          <p className="mt-1 text-right text-xs text-gray-400">
            {text.length}/{MAX_MESSAGE_LENGTH}
          </p>
        </div>

        <button
          type="submit"
          disabled={isLoading || !text.trim()}
          className="mb-5 rounded-xl bg-green-600 px-5 py-2.5 font-medium text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:bg-gray-300"
          aria-label="Send message"
        >
          Send
        </button>
      </div>
    </form>
  );
}
