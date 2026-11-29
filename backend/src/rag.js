import { fileURLToPath } from "node:url";
import { createDatabaseClient } from "./database.js";
import { generateEmbedding } from "./embeddings.js";

export const searchSimilarRecipes = async (query, limit = 3) => {
  if (typeof query !== "string" || !query.trim()) {
    throw new Error("Search query is required");
  }

  const safeLimit = Math.max(1, Math.min(Number(limit) || 3, 10));
  const queryEmbedding = await generateEmbedding(query);
  const supabase = createDatabaseClient();

  const { data, error } = await supabase.rpc("match_recipes", {
    query_embedding: queryEmbedding,
    match_limit: safeLimit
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
