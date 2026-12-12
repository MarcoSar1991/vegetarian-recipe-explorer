import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:3000",
  timeout: 15000
});

// DEMO ACCESS
export const verifyDemoPassword = async (password) => {
  await api.get("/api/access", {
    headers: { "X-Demo-Password": password },
    timeout: 120000
  });
  api.defaults.headers.common["X-Demo-Password"] = password;
};

// SEARCH RECIPES
export const searchRecipes = async (query) => {
  const response = await api.get("/api/recipes/search", {
    params: { query }
  });

  return response.data.results;
};

// RECIPE DETAILS
export const getRecipeDetails = async (id, signal) => {
  const response = await api.get(`/api/recipes/${id}`, { signal });
  return response.data;
};

// CHAT
export const sendChatMessage = async (message, conversationId, sessionToken) => {
  const payload = { message };

  if (conversationId) {
    payload.conversationId = conversationId;
    payload.sessionToken = sessionToken;
  }

  const response = await api.post("/api/chat", payload, {
    timeout: 60000
  });

  if (
    typeof response.data?.reply !== "string" ||
    typeof response.data?.conversationId !== "string" ||
    typeof response.data?.sessionToken !== "string"
  ) {
    throw new Error("Invalid chat response");
  }

  return response.data;
};
