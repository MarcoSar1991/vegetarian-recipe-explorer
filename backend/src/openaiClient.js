import OpenAI from "openai";
import { config } from "./config.js";

export const openaiClient = config.openai.apiKey
  ? new OpenAI({
      apiKey: config.openai.apiKey,
      timeout: config.openai.timeoutMs,
      maxRetries: config.openai.maxRetries
    })
  : null;

export const logOpenAIUsage = (operation, usage, logger) => {
  const tokens = {
    operation,
    inputTokens: usage?.prompt_tokens ?? null,
    outputTokens: usage?.completion_tokens ?? null,
    totalTokens: usage?.total_tokens ?? null
  };

  if (logger) {
    logger.info(tokens, "OpenAI usage");
  } else {
    // Standalone CLI scripts have no HTTP request logger.
    console.log("[OpenAI usage]", tokens);
  }
};
