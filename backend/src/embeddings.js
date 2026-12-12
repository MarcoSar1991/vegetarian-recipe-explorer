import { config } from "./config.js";
import { logOpenAIUsage, openaiClient } from "./openaiClient.js";

const EMBEDDING_DIMENSIONS = 1536;

export const generateEmbedding = async (text, logger) => {
  if (typeof text !== "string" || !text.trim()) {
    throw new Error("Text is required to generate an embedding");
  }

  if (!openaiClient) {
    throw new Error("OpenAI is not configured");
  }

  try {
    const response = await openaiClient.embeddings.create({
      model: config.openai.embeddingModel,
      input: text.trim(),
      dimensions: EMBEDDING_DIMENSIONS
    });
    logOpenAIUsage("embedding", response.usage, logger);

    const embedding = response.data[0]?.embedding;
    if (!embedding || embedding.length !== EMBEDDING_DIMENSIONS) {
      throw new Error("OpenAI returned an invalid embedding");
    }

    return embedding;
  } catch {
    throw new Error("Unable to generate embedding");
  }
};
