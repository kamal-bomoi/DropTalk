import { createServer, type Server } from "node:http";
import { app } from "./app.js";
import { bootstrap } from "./bootstrap.js";
import { env } from "./lib/env.js";
import { logger } from "./lib/logger.js";
import { workers } from "./modules/mediasoup/workers.js";
import { io } from "./modules/socket/io.js";
import { to_error } from "./utils/error.js";
import { shutdown } from "./utils/shutdown.js";

let server: Server | undefined;
let stopping = false;

void start();

process.on("SIGINT", () => void stop(0));
process.on("SIGTERM", () => void stop(0));

process.on("uncaughtException", (error) => {
  // TODO
  // logger.fatal({ error });
  logger.error(error);
  void stop(1);
});

process.on("unhandledRejection", (error) => {
  // TODO
  // logger.fatal({ error });
  logger.error(to_error(error));
  void stop(1);
});

async function start() {
  try {
    const instance = createServer(app);

    server = instance;

    await bootstrap({
      server: instance,
      on_fatal: (error) => {
        // TODO
        // logger.fatal({ error, message: "mediasoup worker died" });
        logger.error(error);
        void stop(1);
      }
    });

    if (stopping) return;

    await listen(instance);
  } catch (error) {
    // TODO
    // logger.fatal({ error, message: "Startup failed" });
    logger.error(to_error(error));

    await stop(1);
  }
}

function listen(server: Server): Promise<Server> {
  return new Promise((resolve, reject) => {
    server.once("error", reject);

    server.listen(env.PORT, () => {
      // TODO
      // logger.info({ message: `App on http://localhost:${PORT}` });
      logger.info(`Server on http://localhost:${env.PORT}`);

      resolve(server);
    });
  });
}

function stop(code: number) {
  stopping = true;

  return shutdown({ code, server, closables: [io, workers] });
}
