import Fastify from "fastify";
import cors from "@fastify/cors";
import { config } from "./config.js";
import { getRecipeDetails, searchRecipes } from "./spoonacular.js";

export const buildApp = () => {
  const app = Fastify({ logger: true });

  app.register(cors, {
    origin: config.corsOrigins
  });

  app.get("/api/health", async () => ({ status: "ok" }));

  app.get(
    "/api/recipes/search",
    {
      schema: {
        querystring: {
          type: "object",
          required: ["query"],
          additionalProperties: false,
          properties: {
            query: { type: "string", minLength: 1, maxLength: 100 }
          }
        }
      }
    },
    async (request) => {
      const query = request.query.query.trim();
      if (!query) {
        const error = new Error("Invalid request");
        error.statusCode = 400;
        throw error;
      }

      const results = await searchRecipes(query);
      return { results };
    }
  );

  app.get(
    "/api/recipes/:id",
    {
      schema: {
        params: {
          type: "object",
          required: ["id"],
          properties: {
            id: { type: "string", pattern: "^[0-9]+$" }
          }
        }
      }
    },
    async (request) => getRecipeDetails(request.params.id)
  );

  app.setErrorHandler((error, request, reply) => {
    if (error.validation) {
      return reply.status(400).send({ error: "Invalid request" });
    }

    const statusCode = error.statusCode || 500;
    if (statusCode >= 500) {
      request.log.error({ statusCode }, "Request failed");
    }

    const message = statusCode >= 500 ? "Recipe service unavailable" : "Invalid request";
    return reply.status(statusCode).send({ error: message });
  });

  return app;
};
