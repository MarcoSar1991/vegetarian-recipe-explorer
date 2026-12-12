import { searchSimilarRecipes } from "./rag.js";

export const tools = [
  {
    type: "function",
    function: {
      name: "searchRecipes",
      description: "Cerca ricette vegane nella knowledge base quando l'intera conversazione contiene una richiesta concreta e informazioni sufficienti per la ricerca.",
      strict: true,
      parameters: {
        type: "object",
        properties: {
          query: {
            type: "string",
            description: "Descrizione della ricetta desiderata dall'utente.",
            minLength: 1,
            maxLength: 500
          }
        },
        required: ["query"],
        additionalProperties: false
      }
    }
  }
];

export const searchRecipes = async (query, logger) => {
  return searchSimilarRecipes(query, 3, logger);
};
