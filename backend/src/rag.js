import { fileURLToPath } from "node:url";
import { supabase } from "./database.js";
import { config } from "./config.js";
import { generateEmbedding } from "./embeddings.js";

export const searchSimilarRecipes = async (query, limit = 3, logger) => {
  if (typeof query !== "string" || !query.trim()) {
    throw new Error("Search query is required");
  }

  const safeLimit = Math.max(1, Math.min(Number(limit) || 3, 10));
  const queryEmbedding = await generateEmbedding(query, logger);

  const { data, error } = await supabase.rpc("match_recipes", {
    query_embedding: queryEmbedding,
    match_limit: safeLimit,
    min_similarity: config.rag.minSimilarity
  });

  if (error) {
    throw new Error(`Unable to search recipes: ${error.message}`);
  }

  return data || [];
};

const runSearch = async () => {
  const query = process.argv.slice(2).join(" ").trim();
  const recipes = await searchSimilarRecipes(query);

  if (recipes.length === 0) {
    console.log("No similar recipes found.");
    return;
  }

  recipes.forEach((recipe) => {
    console.log(`${recipe.title} - similarity: ${Number(recipe.similarity).toFixed(3)}`);
    console.log(recipe.characteristic_text);
  });
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  runSearch().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
