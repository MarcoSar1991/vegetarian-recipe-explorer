import { searchSimilarRecipes } from "./rag.js";

export const tools = [
  {
    type: "function",
    function: {
      name: "searchRecipes",
      description: "Ricerca ricette vegane pertinenti nella knowledge base. Usalo solo se il messaggio corrente chiede esplicitamente un suggerimento concreto di ricetta; non usarlo per memorizzare preferenze o ingredienti.",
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

export const searchRecipes = async (query) => {
  return searchSimilarRecipes(query, 3);
};
