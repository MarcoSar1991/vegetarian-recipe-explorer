import "dotenv/config";

const toPositiveNumber = (value, fallback) => {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : fallback;
};

const corsOrigins = (process.env.CORS_ORIGINS || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

export const config = {
  host: process.env.HOST || "127.0.0.1",
  port: toPositiveNumber(process.env.PORT, 3000),
  corsOrigins,
  openai: {
    apiKey: process.env.OPENAI_API_KEY,
    model: process.env.OPENAI_MODEL || "gpt-6-luna",
    embeddingModel: process.env.OPENAI_EMBEDDING_MODEL || "text-embedding-3-small"
  },
  supabase: {
    url: process.env.SUPABASE_URL,
    secretKey: process.env.SUPABASE_SECRET_KEY
  },
  spoonacular: {
    apiKey: process.env.SPOONACULAR_API_KEY,
    baseUrl: "https://api.spoonacular.com",
    diet: "vegetarian",
    resultLimit: 10,
    timeoutMs: 10000
  }
};
