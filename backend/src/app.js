import Fastify from "fastify";
import cors from "@fastify/cors";
import rateLimit from "@fastify/rate-limit";
import { timingSafeEqual, createHash } from "node:crypto";
import { config } from "./config.js";
import { askAI } from "./ai.js";
import {
  createConversation,
  verifyConversation,
  getConversationHistory,
  getConversationSummary,
  saveConversationMessages,
  updateConversationSummary
} from "./memory.js";
import { getRecipeDetails, searchRecipes } from "./spoonacular.js";

export const buildApp = () => {
  if ((process.env.RENDER === "true" || process.env.NODE_ENV === "production") && !config.demoPassword) {
    throw new Error("DEMO_PASSWORD is required in production");
  }

  const app = Fastify({ logger: true });
  const digest = (value) => createHash("sha256").update(value).digest();

  const requirePassword = async (request, reply) => {
    if (!config.demoPassword) return;
    const password = request.headers["x-demo-password"];
    if (typeof password !== "string" ||
        !timingSafeEqual(digest(password), digest(config.demoPassword))) {
      return reply.code(401).send({ error: "Invalid demo password" });
    }
  };

  app.register(cors, {
    origin: config.corsOrigins
  });

  app.register(rateLimit, {
    global: false,
    max: config.rateLimit.recipeMax,
    timeWindow: config.rateLimit.windowMs
  });

  app.register(async (routes) => {
    routes.get(
      "/api/health",
      async () => ({ status: "ok" })
    );

    routes.get("/api/access", {
      config: { rateLimit: { max: config.rateLimit.chatMax } },
      preHandler: requirePassword
    }, async () => ({ status: "ok" }));

    routes.get(
      "/api/recipes/search",
      {
        preHandler: requirePassword,
        config: {
          rateLimit: {}
        },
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

    routes.get(
      "/api/recipes/:id",
      {
        preHandler: requirePassword,
        config: {
          rateLimit: {}
        },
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

    routes.post(
      "/api/chat",
      {
        preHandler: requirePassword,
        config: {
          rateLimit: {
            max: config.rateLimit.chatMax
          }
        },
        schema: {
          body: {
            type: "object",
            required: ["message"],
            additionalProperties: false,
            properties: {
              message: { type: "string", minLength: 1, maxLength: 2000 },
              conversationId: { type: "string", format: "uuid" },
              sessionToken: { type: "string", pattern: "^[0-9a-f]{64}$" }
            }
          }
        }
      },
      async (request, response) => {
        const message = request.body.message.trim();
        if (!message) {
          const error = new Error("Invalid request");
          error.statusCode = 400;
          throw error;
        }

        let { conversationId, sessionToken } = request.body;
        if (Boolean(conversationId) !== Boolean(sessionToken)) {
          return response.code(403).send({ error: "Invalid or expired conversation" });
        }
        if (!conversationId) {
          ({ conversationId, sessionToken } = await createConversation());
        } else if (!(await verifyConversation(conversationId, sessionToken))) {
          return response.code(403).send({ error: "Invalid or expired conversation" });
        }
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

        return { reply, conversationId, sessionToken };
      }
    );
  });

  app.setErrorHandler((error, request, reply) => {
    if (error.statusCode === 429) {
      return reply.status(429).send({
        error: "Too many requests. Please wait before trying again."
      });
    }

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
