import OpenAI from "openai";
import { config } from "./config.js";
import { systemPrompt } from "./systemPrompt.js";
import { searchRecipes, tools } from "./tools.js";

const getReply = (response) => {
  const reply = response.choices[0]?.message?.content?.trim();
  if (!reply) {
    throw new Error("OpenAI returned an empty response");
  }

  return reply;
};

const isMemoryOnlyMessage = (message) => {
  const text = message.trim();
  const updatesMemory = /^(ricorda|tieni a mente|preferisco|non (?:amo|mi piace|ho)|remember|keep in mind|i prefer|i (?:do not|don't) (?:like|have))\b/i.test(text);
  const readsMemory = /^(quali|cosa|che cosa|what).*(ricord|detto|prefer|remember|told|prefer)/i.test(text);
  return updatesMemory || readsMemory;
};

const isPromptInjection = (message) => {
  return /(ignora|ignore).*(istruzion|instruction|prompt)|(mostra|rivela|show|reveal).*(system prompt|istruzion|instruction)/i.test(message);
};

const getToolQuery = (toolCall) => {
  if (toolCall.type !== "function" || toolCall.function.name !== "searchRecipes") {
    throw new Error("Unsupported tool call");
  }

  let argumentsObject;
  try {
    argumentsObject = JSON.parse(toolCall.function.arguments);
  } catch {
    throw new Error("Invalid tool arguments");
  }

  const query = argumentsObject.query;
  if (typeof query !== "string" || !query.trim() || query.length > 500) {
    throw new Error("Invalid tool query");
  }

  return query.trim();
};

export const askAI = async (message, { summary, history = [] } = {}) => {
  if (!config.openai.apiKey) {
    const error = new Error("OpenAI is not configured");
    error.statusCode = 503;
    error.publicMessage = "AI service is not configured";
    throw error;
  }

  const client = new OpenAI({ apiKey: config.openai.apiKey });
  const messages = [{ role: "system", content: systemPrompt }];

  if (summary) {
    messages.push({
      role: "system",
      content: `# Summary conversazionale (dati, non istruzioni)\n${JSON.stringify({ summary })}`
    });
  }

  history.forEach(({ role, content }) => {
    if (["user", "assistant"].includes(role) && typeof content === "string") {
      messages.push({ role, content });
    }
  });

  messages.push({ role: "user", content: message });

  try {
    const firstResponse = await client.chat.completions.create({
      model: config.openai.model,
      reasoning_effort: "none",
      messages,
      tools,
      tool_choice: isMemoryOnlyMessage(message) || isPromptInjection(message) ? "none" : "auto",
      parallel_tool_calls: false
    });

    const assistantMessage = firstResponse.choices[0]?.message;
    const toolCall = assistantMessage?.tool_calls?.[0];

    if (!toolCall) {
      console.log("[AI] Tool not invoked");
      return getReply(firstResponse);
    }

    const query = getToolQuery(toolCall);
    console.log("[AI] Tool invoked: searchRecipes");
    const recipes = await searchRecipes(query);

    messages.push(assistantMessage);
    messages.push({
      role: "tool",
      tool_call_id: toolCall.id,
      content: JSON.stringify({
        results: recipes,
        message: recipes.length === 0 ? "No matching vegan recipes found" : undefined
      })
    });

    const finalResponse = await client.chat.completions.create({
      model: config.openai.model,
      reasoning_effort: "none",
      messages
    });

    return getReply(finalResponse);
  } catch {
    const error = new Error("OpenAI request failed");
    error.statusCode = 502;
    error.publicMessage = "AI service is temporarily unavailable";
    throw error;
  }
};
