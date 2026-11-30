import { useEffect, useRef } from "react";
import MessageBubble from "./MessageBubble.jsx";

export default function MessageList({ messages, isLoading }) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  return (
    <div
      className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-gray-50 p-4 sm:p-6"
      aria-live="polite"
      aria-label="Conversation messages"
    >
      {messages.map((message, index) => (
        <MessageBubble
          key={`${message.role}-${index}`}
          role={message.role}
          text={message.text}
          isError={message.isError}
        />
      ))}

      {isLoading && (
        <MessageBubble role="assistant" text="Thinking..." />
      )}

      <div ref={bottomRef} />
    </div>
  );
}
