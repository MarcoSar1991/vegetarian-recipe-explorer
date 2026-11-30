import OpenAI from "openai";
import { config } from "./config.js";

const EMBEDDING_DIMENSIONS = 1536;

export const generateEmbedding = async (text) => {
  if (typeof text !== "string" || !text.trim()) {
    throw new Error("Text is required to generate an embedding");
  }

  if (!config.openai.apiKey) {
    throw new Error("OpenAI is not configured");
  }

  const client = new OpenAI({
    apiKey: config.openai.apiKey,
    timeout: config.openai.timeoutMs,
    maxRetries: config.openai.maxRetries
  });

  try {
    const response = await client.embeddings.create({
      model: config.openai.embeddingModel,
      input: text.trim(),
      dimensions: EMBEDDING_DIMENSIONS
    });

    const embedding = response.data[0]?.embedding;
    if (!embedding || embedding.length !== EMBEDDING_DIMENSIONS) {
      throw new Error("OpenAI returned an invalid embedding");
    }

    return embedding;
  } catch {
    throw new Error("Unable to generate embedding");
  }
};
