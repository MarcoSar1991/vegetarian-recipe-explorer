import { buildApp } from "./app.js";
import { config } from "./config.js";

const app = buildApp();

const stopServer = async () => {
  await app.close();
  process.exit(0);
};

process.on("SIGINT", stopServer);
process.on("SIGTERM", stopServer);

try {
  await app.listen({ host: config.host, port: config.port });
} catch (error) {
  app.log.error({ message: error.message }, "Unable to start server");
  process.exit(1);
}
