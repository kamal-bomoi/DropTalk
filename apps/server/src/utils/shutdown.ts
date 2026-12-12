/** biome-ignore-all lint/suspicious/noConsole: Shutdown exception */
import type { Server } from "node:http";

export type StepFn = (
  name: string,
  fn: () => void | Promise<void>
) => Promise<void>;

export interface Closable {
  readonly name: string;
  close(): void | Promise<void>;
}

const FORCE_EXIT_MS = 8000;

let shutting_down = false;

export const shutdown = async ({
  code,
  server,
  closables = [],
  cleanup
}: {
  code: number;
  server?: Server;
  closables?: Closable[];
  cleanup?: (step: StepFn) => void | Promise<void>;
}) => {
  if (shutting_down) return;

  shutting_down = true;

  const force = setTimeout(() => {
    console.error(`Shutdown didn't finish in ${FORCE_EXIT_MS}ms; forcing exit`);

    process.exit(1);
  }, FORCE_EXIT_MS);
  force.unref();

  const step: StepFn = async (name, fn) => {
    try {
      await fn();
    } catch (e) {
      console.error(`Failed to close ${name}`, e);
      code = 1;
    }
  };

  // 1. Realtime first: io terminates sockets (firing disconnect handlers
  //    while workers are still alive), then mediasoup closes.
  for (const c of closables) await step(c.name, () => c.close());

  if (server?.listening)
    await step(
      "http",
      () =>
        new Promise<void>((resolve, reject) => {
          server.close((error) => (error ? reject(error) : resolve()));
          server.closeIdleConnections?.();
        })
    );

  try {
    await cleanup?.(step);
  } catch (e) {
    console.error("Cleanup failed", e);
    code = 1;
  }

  process.exit(code);
};
