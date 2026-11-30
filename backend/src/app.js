import Fastify from "fastify";
import cors from "@fastify/cors";
import { randomUUID } from "node:crypto";
import { config } from "./config.js";
import { askAI } from "./ai.js";
import {
  getConversationHistory,
  getConversationSummary,
  saveConversationMessages,
  updateConversationSummary
} from "./memory.js";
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

  app.post(
    "/api/chat",
    {
      schema: {
        body: {
          type: "object",
          required: ["message"],
          additionalProperties: false,
          properties: {
            message: { type: "string", minLength: 1, maxLength: 2000 },
            conversationId: { type: "string", format: "uuid" }
          }
        }
      }
    },
    async (request) => {
      const message = request.body.message.trim();
      if (!message) {
        const error = new Error("Invalid request");
        error.statusCode = 400;
        throw error;
      }

      const conversationId = request.body.conversationId || randomUUID();
      const [summary, history] = await Promise.all([
        getConversationSummary(conversationId),
        getConversationHistory(conversationId)
      ]);

      const reply = await askAI(message, {
        summary: summary?.summary,
        history
      });

      await saveConversationMessages(conversationId, message, reply);

      try {
        await updateConversationSummary(conversationId);
      } catch {
        request.log.error("Conversation summary update failed");
      }

      return { reply, conversationId };
    }
  );

  app.setErrorHandler((error, request, reply) => {
    if (error.validation) {
      return reply.status(400).send({ error: "Invalid request" });
    }

    const statusCode = error.statusCode || 500;
    if (statusCode >= 500) {
      request.log.error({ statusCode }, "Request failed");
    }

    const message = statusCode >= 500
      ? error.publicMessage || "Service unavailable"
      : "Invalid request";
    return reply.status(statusCode).send({ error: message });
  });

  return app;
};
