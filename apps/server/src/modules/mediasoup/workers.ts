import os from "node:os";
// biome-ignore lint/performance/noNamespaceImport: mediasoup
import * as mediasoup from "mediasoup";
import type { Worker } from "mediasoup/types";
import { logger } from "../../lib/logger.js";

class MediasoupWorkers {
  private workers: Worker[];

  private worker_idx = 0;

  constructor() {
    this.workers = [];
  }

  get name() {
    return "mediasoup";
  }

  async run(on_fatal: (error: Error) => void) {
    if (this.workers.length > 0)
      throw new Error("Workers are already running.");

    try {
      for (let i = 0; i < os.availableParallelism(); i++) {
        const worker = await mediasoup.createWorker({
          logLevel: "warn",
          logTags: [
            "info",
            "ice",
            "dtls",
            "rtp",
            "srtp",
            "rtcp",
            "rtx",
            "bwe",
            "score",
            "simulcast",
            "svc",
            "sctp"
          ]
        });

        worker.on("died", (error) => {
          // TODO
          // logger.error({
          //   error,
          //   message: `mediasoup worker died: ${error.message}`
          // });

          logger.error(error);

          on_fatal(error);
        });

        this.workers.push(worker);
      }
    } catch (error) {
      this.close();

      throw error;
    }
  }

  next() {
    if (this.workers.length === 0) throw new Error("Workers are not running");

    const worker = this.workers[this.worker_idx];
    if (++this.worker_idx === this.workers.length) this.worker_idx = 0;

    return worker;
  }

  close() {
    for (const worker of this.workers) worker.close();

    this.workers = [];
    this.worker_idx = 0;
  }
}

export const workers = new MediasoupWorkers();
