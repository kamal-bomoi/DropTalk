import { createServer, type Server } from "node:http";
import { app } from "./app.js";
import { bootstrap } from "./bootstrap.js";
import { env } from "./lib/env.js";
import { logger } from "./lib/logger.js";
import { workers } from "./modules/mediasoup/workers.js";
import { io } from "./modules/socket/io.js";
import { shutdown } from "./utils/shutdown.js";

let server: Server | undefined;
let stopping = false;

void start();

process.on("SIGINT", () => void stop(0));
process.on("SIGTERM", () => void stop(0));

process.on("uncaughtException", (error) => {
  logger.fatal({ error });
  void stop(1);
});

process.on("unhandledRejection", (error) => {
  logger.fatal({ error });
  void stop(1);
});

async function start() {
  try {
    const instance = createServer(app);

    server = instance;

    await bootstrap({
      server: instance,
      on_fatal: (error) => {
        logger.fatal({ error, message: "mediasoup worker died" });
        void stop(1);
      }
    });

    if (stopping) return;

    await listen(instance);
  } catch (error) {
    logger.fatal({ error, message: "Startup failed" });

    await stop(1);
  }
}

function listen(server: Server): Promise<Server> {
  return new Promise((resolve, reject) => {
    server.once("error", reject);

    server.listen(env.PORT, () => {
      logger.info({ message: `Server on http://localhost:${env.PORT}` });

      resolve(server);
    });
  });
}

function stop(code: number) {
  stopping = true;

  return shutdown({ code, server, closables: [io, workers] });
}
