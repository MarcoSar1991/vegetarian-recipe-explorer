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

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), config.spoonacular.timeoutMs);

  try {
    const response = await fetch(url, { signal: controller.signal });

    if (!response.ok) {
      const error = new Error("Spoonacular returned an error");
      error.statusCode = response.status === 429 ? 429 : 502;
      throw error;
    }

    try {
      return await response.json();
    } catch {
      if (controller.signal.aborted) {
        const error = new Error("Spoonacular request timed out");
        error.statusCode = 504;
        throw error;
      }

      const error = new Error("Spoonacular returned an invalid response");
      error.statusCode = 502;
      throw error;
    }
  } catch (requestError) {
    if (requestError.statusCode) throw requestError;

    const error = new Error(
      controller.signal.aborted
        ? "Spoonacular request timed out"
        : "Spoonacular is temporarily unavailable"
    );
    error.statusCode = controller.signal.aborted ? 504 : 502;
    throw error;
  } finally {
    clearTimeout(timeout);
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
