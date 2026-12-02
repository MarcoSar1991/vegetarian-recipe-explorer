import ReactMarkdown from "react-markdown";

const markdownComponents = {
  p: ({ children }) => <p className="mb-2 whitespace-pre-wrap last:mb-0">{children}</p>,
  strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
  em: ({ children }) => <em className="italic">{children}</em>,
  ul: ({ children }) => <ul className="mb-2 list-disc space-y-1 pl-5 last:mb-0">{children}</ul>,
  ol: ({ children }) => <ol className="mb-2 list-decimal space-y-1 pl-5 last:mb-0">{children}</ol>,
  li: ({ children }) => <li>{children}</li>
};

export default function MessageBubble({ role, text, isError = false }) {
  const isUser = role === "user";

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm sm:max-w-[75%] ${
          isUser
            ? "whitespace-pre-wrap rounded-br-md bg-green-600 text-white"
            : isError
              ? "whitespace-pre-wrap rounded-bl-md border border-red-200 bg-red-50 text-red-700"
              : "rounded-bl-md border border-gray-200 bg-white text-gray-800"
        }`}
      >
        {isUser || isError ? (
          text
        ) : (
          <ReactMarkdown
            allowedElements={["p", "strong", "em", "ul", "ol", "li", "br"]}
            components={markdownComponents}
            unwrapDisallowed
          >
            {text}
          </ReactMarkdown>
        )}
      </div>
    </div>
  );
}
