import { config } from "./config.js";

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
      error.statusCode = response.status === 429 ? 429 : 502;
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
  const data = await requestSpoonacular("/recipes/complexSearch", {
    query,
    diet: config.spoonacular.diet,
    number: config.spoonacular.resultLimit
  });

  return data.results || [];
};

export const getRecipeDetails = (id) => {
  return requestSpoonacular(`/recipes/${id}/information`);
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
