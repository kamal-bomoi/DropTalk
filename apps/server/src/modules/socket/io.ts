import type { Server } from "node:http";
import consola from "consola";
import { Server as SocketServer } from "socket.io";
import { env } from "../../lib/env.js";
import { s } from "../../utils/schema.js";
import { Peer } from "../mediasoup/peer.js";
import { on_disconnect } from "./events/disconnect.js";
import { handlers } from "./events/index.js";
import type {
  E,
  EventCb,
  EventPayload,
  ServerEvent,
  TypedIO,
  TypedSocket
} from "./types.js";
import { authenticate, on_error, validate_args } from "./utils.js";

class SocketIO {
  #io?: TypedIO;

  public events = new Map<ServerEvent, E>();

  get name() {
    return "socket.io";
  }

  initialize(server: Server): void {
    if (this.#io) throw new Error("Socket.IO is already initialized.");

    this.#io = new SocketServer(server, {
      cors: {
        origin: env.WEB_URL.split(",").filter(Boolean),
        credentials: true
      },
      serveClient: false,
      pingTimeout: 60_000,
      pingInterval: 15_000,
      path: "/ws",
      transports: ["websocket", "polling"]
    });

    for (const event of handlers) {
      if (this.events.has(event.on))
        throw new Error(`Duplicate handler for "${event.on}".`);

      this.events.set(event.on, event);
    }

    this.#io.use(authenticate);

    this.#io.on("connection", (socket) => this.#on_connection(socket));
  }

  #on_connection(socket: TypedSocket) {
    const user = socket.data.user;
    const peer = Peer.create({ user, socket });

    if (env.isDevelopment) consola.info(`${peer.user.display_name} connected.`);

    socket.join(peer.user.id);

    for (const event of this.events.values()) {
      socket.on(event.on, async (...args: unknown[]) => {
        if (!this.#io) throw new Error("IO is not initialized.");

        // Optional so the catch can still settle the ack when
        // validate_args() itself throws.
        let t: ReturnType<typeof validate_args> | undefined;

        try {
          t = validate_args(...args);

          let event_payload = t.event_payload;

          if (event.input && t.event_payload)
            event_payload = await s.validate_async(
              s.object(event.input(s)),
              t.event_payload
            );

          await event.invoke({
            io: this.#io,
            socket,
            payload: event_payload as EventPayload<ServerEvent>,
            cb: t.cb as EventCb<ServerEvent>,
            event: event.on,
            peer
          });
        } catch (e) {
          on_error({
            error: e as Error,
            peer,
            socket,
            event,
            cb: t?.cb,
            __request__: t?.__request__ ?? false,
            request_id: t?.request_id
          });
        }
      });
    }

    socket.on("disconnect", on_disconnect(peer));
  }

  async close() {
    const io = this.#io;

    this.#io = undefined;

    if (!io) return;

    await new Promise<void>((resolve) => io.close(() => resolve()));
  }
}

export const io = new SocketIO();
