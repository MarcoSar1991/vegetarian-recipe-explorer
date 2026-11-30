import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:3000",
  timeout: 15000
});

// SEARCH RECIPES
export const searchRecipes = async (query) => {
  const response = await api.get("/api/recipes/search", {
    params: { query }
  });

  return response.data.results;
};

// RECIPE DETAILS
export const getRecipeDetails = async (id) => {
  const response = await api.get(`/api/recipes/${id}`);
  return response.data;
};

// CHAT
export const sendChatMessage = async (message, conversationId) => {
  const payload = { message };

  if (conversationId) {
    payload.conversationId = conversationId;
  }

  const response = await api.post("/api/chat", payload, {
    timeout: 60000
  });

  if (
    typeof response.data?.reply !== "string" ||
    typeof response.data?.conversationId !== "string"
  ) {
    throw new Error("Invalid chat response");
  }

  return response.data;
};
