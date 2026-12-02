import OpenAI from "openai";
import { config } from "./config.js";

export const openaiClient = config.openai.apiKey
  ? new OpenAI({
      apiKey: config.openai.apiKey,
      timeout: config.openai.timeoutMs,
      maxRetries: config.openai.maxRetries
    })
  : null;

export const logOpenAIUsage = (operation, usage) => {
  console.log(
    `[OpenAI usage] ${operation}: input=${usage?.prompt_tokens ?? "n/a"}, ` +
      `output=${usage?.completion_tokens ?? "n/a"}, total=${usage?.total_tokens ?? "n/a"}`
  );
};
