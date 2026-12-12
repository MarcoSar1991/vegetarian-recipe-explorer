import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import InputBox from "../components/chat/InputBox.jsx";
import MessageList from "../components/chat/MessageList.jsx";
import { sendChatMessage } from "../services/api.jsx";

const SESSION_KEY = "plantBasedChatSession";
const LEGACY_ID_KEY = "plantBasedChatConversationId";
const MESSAGES_KEY = "plantBasedChatMessages";
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const WELCOME_MESSAGE = {
  role: "assistant",
  text: "Hi! Tell me what you would like to cook, which ingredients you have, or any preferences I should consider."
};

const readMessages = () => {
  if (!readSession()) return [WELCOME_MESSAGE];
  try {
    const storedMessages = JSON.parse(sessionStorage.getItem(MESSAGES_KEY));
    if (!Array.isArray(storedMessages) || storedMessages.length === 0) {
      return [WELCOME_MESSAGE];
    }

    const validMessages = storedMessages.filter((message) => (
      ["user", "assistant"].includes(message?.role) &&
      typeof message?.text === "string" &&
      message.text.trim()
    ));

    return validMessages.length > 0 ? validMessages : [WELCOME_MESSAGE];
  } catch {
    return [WELCOME_MESSAGE];
  }
};

const readSession = () => {
  try {
    const session = JSON.parse(sessionStorage.getItem(SESSION_KEY));
    return UUID_PATTERN.test(session?.conversationId || "") &&
      /^[0-9a-f]{64}$/.test(session?.sessionToken || "")
      ? session : null;
  } catch {
    return null;
  }
};

export default function Chat() {
  const navigate = useNavigate();
  const [messages, setMessages] = useState(readMessages);
  const [session, setSession] = useState(readSession);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    sessionStorage.setItem(MESSAGES_KEY, JSON.stringify(messages));
  }, [messages]);

  useEffect(() => {
    sessionStorage.removeItem(LEGACY_ID_KEY);
    if (session) {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    } else {
      sessionStorage.removeItem(SESSION_KEY);
    }
  }, [session]);

  const handleSend = async (message) => {
    if (isLoading) return;

    setMessages((currentMessages) => [
      ...currentMessages,
      { role: "user", text: message }
    ]);
    setIsLoading(true);

    try {
      const response = await sendChatMessage(message, session?.conversationId, session?.sessionToken);
      setSession({
        conversationId: response.conversationId,
        sessionToken: response.sessionToken
      });
      setMessages((currentMessages) => [
        ...currentMessages,
        { role: "assistant", text: response.reply }
      ]);
    } catch (error) {
      if (error.response?.status === 403) {
        setSession(null);
        setMessages([WELCOME_MESSAGE, {
          role: "assistant",
          text: "This conversation is invalid or expired. Please start again.",
          isError: true
        }]);
        return;
      }
      const errorMessage = error.response?.status === 429
        ? "Too many requests. Please wait a minute and try again."
        : error.code === "ECONNABORTED"
          ? "The assistant took too long to respond. Please try again."
          : "The assistant is temporarily unavailable. Please try again.";

      setMessages((currentMessages) => [
        ...currentMessages,
        {
          role: "assistant",
          text: errorMessage,
          isError: true
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleNewChat = () => {
    if (isLoading) return;
    setSession(null);
    setMessages([WELCOME_MESSAGE]);
  };

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-gray-50">
      <header className="border-b border-gray-200 bg-white shadow-sm">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div>
            <h1 className="text-xl font-bold text-green-700 sm:text-2xl">
              Plant-Based Recipe Assistant
            </h1>
            <p className="mt-1 text-xs text-gray-500">
              Conversations are deleted after 30 days of inactivity (daily cleanup). Do not share personal or sensitive information.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleNewChat}
              disabled={isLoading}
              className="rounded-lg border border-green-600 px-3 py-2 text-sm font-medium text-green-700 transition hover:bg-green-50 disabled:cursor-not-allowed disabled:border-gray-300 disabled:text-gray-400"
              aria-label="Start a new chat"
            >
              New chat
            </button>
            <button
              type="button"
              onClick={() => navigate("/")}
              disabled={isLoading}
              className="text-sm font-medium text-blue-600 hover:underline disabled:cursor-not-allowed disabled:text-gray-400 disabled:no-underline"
              aria-label="Back to Home"
            >
              Back to Home
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex min-h-0 w-full max-w-5xl flex-1 px-0 py-0 sm:px-6 sm:py-6">
        <section className="flex h-full min-h-0 w-full flex-col overflow-hidden bg-white sm:rounded-2xl sm:border sm:border-gray-200 sm:shadow-sm">
          <MessageList messages={messages} isLoading={isLoading} />
          <InputBox onSend={handleSend} isLoading={isLoading} />
        </section>
      </main>
    </div>
  );
}
