export default function MessageBubble({ role, text, isError = false }) {
  const isUser = role === "user";

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm sm:max-w-[75%] ${
          isUser
            ? "rounded-br-md bg-green-600 text-white"
            : isError
              ? "rounded-bl-md border border-red-200 bg-red-50 text-red-700"
              : "rounded-bl-md border border-gray-200 bg-white text-gray-800"
        }`}
      >
        {text}
      </div>
    </div>
  );
}
