import OpenAI from "openai";
import { config } from "./config.js";
import { systemPrompt } from "./systemPrompt.js";

export const askAI = async (message) => {
  if (!config.openai.apiKey) {
    const error = new Error("OpenAI is not configured");
    error.statusCode = 503;
    error.publicMessage = "AI service is not configured";
    throw error;
  }

  const client = new OpenAI({
    apiKey: config.openai.apiKey
  });

  try {
    const response = await client.chat.completions.create({
      model: config.openai.model,
      reasoning_effort: "none",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: message }
      ]
    });

    const reply = response.choices[0]?.message?.content?.trim();
    if (!reply) {
      throw new Error("OpenAI returned an empty response");
    }

    return reply;
  } catch {
    const error = new Error("OpenAI request failed");
    error.statusCode = 502;
    error.publicMessage = "AI service is temporarily unavailable";
    throw error;
  }
};
