import "dotenv/config";

const positiveNumberOrDefault = (value, fallback) => {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : fallback;
};

const nonNegativeNumberOrDefault = (value, fallback) => {
  const number = Number(value);
  return Number.isInteger(number) && number >= 0 ? number : fallback;
};

const corsOrigins = (process.env.CORS_ORIGINS || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const ragMinSimilarity = Number(process.env.RAG_MIN_SIMILARITY ?? "0.4");
if (!Number.isFinite(ragMinSimilarity) || ragMinSimilarity < 0 || ragMinSimilarity > 1 ||
    process.env.RAG_MIN_SIMILARITY?.trim() === "") {
  throw new Error("RAG_MIN_SIMILARITY must be a number between 0 and 1");
}

export const config = {
  demoPassword: process.env.DEMO_PASSWORD,
  host: process.env.HOST || "127.0.0.1",
  port: positiveNumberOrDefault(process.env.PORT, 3000),
  corsOrigins,
  openai: {
    apiKey: process.env.OPENAI_API_KEY,
    model: process.env.OPENAI_MODEL || "gpt-6-luna",
    embeddingModel: process.env.OPENAI_EMBEDDING_MODEL || "text-embedding-3-small",
    timeoutMs: positiveNumberOrDefault(process.env.OPENAI_TIMEOUT_MS, 10000),
    maxRetries: nonNegativeNumberOrDefault(process.env.OPENAI_MAX_RETRIES, 1),
    chatMaxTokens: positiveNumberOrDefault(process.env.OPENAI_CHAT_MAX_TOKENS, 800),
    characteristicMaxTokens: positiveNumberOrDefault(
      process.env.OPENAI_CHARACTERISTIC_MAX_TOKENS,
      120
    ),
    summaryMaxTokens: positiveNumberOrDefault(process.env.OPENAI_SUMMARY_MAX_TOKENS, 500)
  },
  supabase: {
    url: process.env.SUPABASE_URL,
    secretKey: process.env.SUPABASE_SECRET_KEY
  },
  rag: {
    minSimilarity: ragMinSimilarity
  },
  spoonacular: {
    apiKey: process.env.SPOONACULAR_API_KEY,
    baseUrl: "https://api.spoonacular.com",
    diet: "vegetarian",
    resultLimit: 10,
    timeoutMs: 10000
  },
  rateLimit: {
    windowMs: positiveNumberOrDefault(process.env.RATE_LIMIT_WINDOW_MS, 60000),
    chatMax: positiveNumberOrDefault(process.env.CHAT_RATE_LIMIT_MAX, 10),
    recipeMax: positiveNumberOrDefault(process.env.RECIPE_RATE_LIMIT_MAX, 30)
  }
};
