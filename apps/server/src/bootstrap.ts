import type { Server } from "node:http";
import { logger } from "./lib/logger.js";
import { MediasoupRoom } from "./modules/mediasoup/room.js";
import { workers } from "./modules/mediasoup/workers.js";
import { io } from "./modules/socket/io.js";

export const bootstrap = async ({
  server,
  on_fatal
}: {
  server: Server;
  on_fatal: (error: Error) => void;
}) => {
  await workers.run(on_fatal);

  try {
    io.initialize(server);
  } catch (error) {
    workers.close();
    throw error;
  }

  setInterval(
    () => {
      try {
        MediasoupRoom.cleanup();
      } catch (error) {
        logger.error({ error, message: "mediasoup cleanup failed" });
      }
    },
    10 * 60 * 1000
  ).unref();
};
