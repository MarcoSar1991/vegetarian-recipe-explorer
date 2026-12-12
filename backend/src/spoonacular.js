import { config } from "./config.js";

const SEARCH_CACHE_TTL_MS = 5 * 60 * 1000;
const SEARCH_CACHE_MAX = 100;
const searchCache = new Map();

const mapRecipe = ({ id, title, image }) => ({ id, title, image });

const requestSpoonacular = async (path, params = {}) => {
  if (!config.spoonacular.apiKey) {
    const error = new Error("Spoonacular is not configured");
    error.statusCode = 500;
    throw error;
  }

  const url = new URL(path, config.spoonacular.baseUrl);
  Object.entries(params).forEach(([name, value]) => {
    url.searchParams.set(name, String(value));
  });
  url.searchParams.set("apiKey", config.spoonacular.apiKey);

  const signal = AbortSignal.timeout(config.spoonacular.timeoutMs);

  try {
    const response = await fetch(url, { signal });

    if (!response.ok) {
      const error = new Error("Spoonacular returned an error");
      if (response.status === 404 && /^\/recipes\/\d+\/information$/.test(path)) {
        error.statusCode = 404;
        error.publicMessage = "Recipe not found";
      } else if (response.status === 402 || response.status === 429) {
        error.statusCode = 429;
      } else {
        error.statusCode = 502;
        error.publicMessage = "Recipe service is temporarily unavailable";
      }
      throw error;
    }

    return await response.json();
  } catch (requestError) {
    if (requestError.statusCode) throw requestError;

    const error = new Error(signal.aborted
      ? "Spoonacular request timed out"
      : "Spoonacular is temporarily unavailable");
    error.statusCode = signal.aborted ? 504 : 502;
    throw error;
  }
};

export const searchRecipes = async (query) => {
  const key = query.trim();
  const now = Date.now();

  for (const [cachedKey, entry] of searchCache) {
    if (entry.expiresAt <= now) searchCache.delete(cachedKey);
  }

  const cached = searchCache.get(key);
  if (cached) return cached.results;

  const data = await requestSpoonacular("/recipes/complexSearch", {
    query: key,
    diet: config.spoonacular.diet,
    number: config.spoonacular.resultLimit
  });

  // Only ID, title and image URL are retained in the cache.
  const results = (data.results || []).map(mapRecipe);
  if (searchCache.size >= SEARCH_CACHE_MAX) {
    searchCache.delete(searchCache.keys().next().value);
  }
  searchCache.set(key, { results, expiresAt: Date.now() + SEARCH_CACHE_TTL_MS });
  return results;
};

export const getRecipeDetails = async (id) => {
  const recipe = await requestSpoonacular(`/recipes/${id}/information`);
  const steps = recipe.analyzedInstructions?.[0]?.steps || [];

  return {
    ...mapRecipe(recipe),
    readyInMinutes: recipe.readyInMinutes,
    servings: recipe.servings,
    summary: recipe.summary || "",
    extendedIngredients: (recipe.extendedIngredients || []).map(({ id, original }) => ({
      id, original
    })),
    analyzedInstructions: [{
      steps: steps.map(({ number, step }) => ({ number, step }))
    }]
  };
};

export const searchVeganRecipes = async (limit = 10) => {
  const data = await requestSpoonacular("/recipes/complexSearch", {
    diet: "vegan",
    number: limit,
    addRecipeInformation: true,
    fillIngredients: true
  });

  return (data.results || []).filter((recipe) => recipe.vegan === true);
};
