import { NotFoundError } from "@kamalyb/errors";
import type { Consumer, Producer, Router } from "mediasoup/types";
import type { Room as RoomType } from "types";
import { logger } from "../../lib/logger.js";
import { Room } from "../room/room.model.js";
import type { TypedIO } from "../socket/types.js";
import type { Peer } from "./peer.js";
import { workers } from "./workers.js";

export class MediasoupRoom {
  public static rooms: Map<string, MediasoupRoom> = new Map();

  public id: string;
  public peers: Map<string, Peer>;
  public router: Router;
  public in_session_at?: Date | null;

  readonly #io: TypedIO;
  readonly #doc: Room;

  private constructor({
    router,
    io,
    doc
  }: {
    router: Router;
    io: TypedIO;
    doc: Room;
  }) {
    this.id = doc.id;
    this.router = router;
    this.#io = io;
    this.#doc = doc;

    this.peers = new Map<string, Peer>();
  }

  static async create({ io, doc }: { io: TypedIO; doc: Room }) {
    const worker = workers.next();

    if (!worker) throw new Error("Unable to get next worker");

    const router = await worker.createRouter({
      mediaCodecs: [
        {
          kind: "audio",
          mimeType: "audio/opus",
          clockRate: 48_000,
          channels: 2
        }
      ]
    });

    const room = new MediasoupRoom({
      router,
      io,
      doc
    });

    this.rooms.set(room.id, room);

    return room;
  }

  static cleanup() {
    for (const room of MediasoupRoom.rooms.values())
      if (room.is_stale()) room.cleanup();
  }

  static find_by_id(room_id: string): MediasoupRoom {
    const room = this.rooms.get(room_id);

    if (!room) throw new NotFoundError("Mediasoup room does not exist");

    return room;
  }

  static find_by_id_safe(room_id: string): MediasoupRoom | undefined {
    return this.rooms.get(room_id);
  }

  static async find_or_create(io: TypedIO, doc: Room): Promise<MediasoupRoom> {
    const room = this.rooms.get(doc.id);

    if (room) return room;

    return this.create({ io, doc });
  }

  static remove(room_id: string): boolean {
    return this.rooms.delete(room_id);
  }

  get rtp_capabilities() {
    return this.router.rtpCapabilities;
  }

  get members_count() {
    return this.peers.size;
  }

  get info(): Omit<RoomType, "members_count"> {
    return this.#doc.json();
  }

  join(peer: Peer): void {
    const existing = this.peers.get(peer.user.id);

    // A reconnect can arrive before the previous socket's cleanup has run.
    // The newest connection wins; release the stale peer's media resources.
    if (existing && existing !== peer) existing.reset();

    if (!this.members_count) this.in_session_at = new Date();

    peer.notify("room session at", [
      {
        in_session_at: this.in_session_at?.toISOString() ?? ""
      }
    ]);

    this.peers.set(peer.user.id, peer);

    if (this.#doc.is_public())
      this.#io.emit("update room members count", {
        room_id: this.id,
        members_count: this.members_count
      });
  }

  find_peers({ except }: { except?: string } = { except: undefined }): Peer[] {
    return Array.from(this.peers.values()).filter(
      (peer) => peer.user.id !== except
    );
  }

  has(peer_id: string): boolean {
    return this.peers.has(peer_id);
  }

  async create_consumer({
    consumer_peer: consumerpeer,
    producer_peer: producerpeer,
    producer
  }: {
    consumer_peer: Peer;
    producer_peer: Peer;
    producer: Producer;
  }): Promise<void> {
    if (!consumerpeer.rtp_capabilities) return;

    if (
      !this.router.canConsume({
        producerId: producer.id,
        rtpCapabilities: consumerpeer.rtp_capabilities
      })
    ) {
      logger.debug({
        message: `[create_consumer] ${consumerpeer.user.display_name} cannot consume rtp capabilities in room ${this.id}`
      });

      return;
    }

    const transports = Array.from(consumerpeer.transports.values());
    const transport = transports.find((t) => t.appData.direction === "receive");

    if (!transport) return;

    let consumer: Consumer;

    try {
      consumer = await transport.consume({
        producerId: producer.id,
        rtpCapabilities: consumerpeer.rtp_capabilities,
        paused: true,
        enableRtx: true,
        ignoreDtx: true
      });
    } catch (e) {
      const reason = e instanceof Error ? e.message : String(e);

      logger.debug({
        message: `[create_consumer] ${consumerpeer.user.display_name} failed to consume in room ${this.id}. reason: ${reason}`
      });

      return;
    }

    consumerpeer.consumers.set(consumer.id, consumer);

    consumer.on("transportclose", () => {
      consumerpeer.consumers.delete(consumer.id);
    });

    consumer.on("producerclose", () => {
      consumerpeer.consumers.delete(consumer.id);
      consumerpeer.notify("consumer closed", [
        {
          consumer_id: consumer.id,
          peer_id: producerpeer.user.id
        }
      ]);
    });

    consumer.on("producerpause", () => {
      consumerpeer.notify("consumer paused", [
        {
          consumer_id: consumer.id,
          peer_id: producerpeer.user.id
        }
      ]);
    });

    consumer.on("producerresume", () => {
      consumerpeer.notify("consumer resumed", [
        {
          consumer_id: consumer.id,
          peer_id: producerpeer.user.id
        }
      ]);
    });

    consumer.on("score", (score) => {
      consumerpeer.notify("consumer score", [
        {
          consumer_id: consumer.id,
          peer_id: producerpeer.user.id,
          score
        }
      ]);
    });

    consumerpeer.notify("new consumer", [
      {
        peer_id: producerpeer.user.id,
        producer_id: producer.id,
        id: consumer.id,
        kind: consumer.kind,
        rtp_parameters: consumer.rtpParameters,
        type: consumer.type,
        app_data: producer.appData,
        producer_paused: consumer.producerPaused
      }
    ]);

    // await consumer.resume(); // moved to "consumer consumed" event
  }

  leave(peer: Peer): void {
    if (!peer.active_room_id || peer.active_room_id !== this.id) return;

    const current = this.peers.get(peer.user.id);

    // A newer connection has taken over this identity. Free this peer's own
    // resources but leave the room membership to the current peer.
    if (current !== peer) {
      peer.reset();
      return;
    }

    peer.reset();
    this.peers.delete(peer.user.id);

    if (this.#doc.is_public())
      this.#io.emit("update room members count", {
        room_id: this.id,
        members_count: this.members_count
      });

    if (this.members_count === 0) {
      this.router.close();
      this.in_session_at = null;

      const deleted = Room.delete(this.id);

      if (deleted) {
        if (this.#doc.is_public())
          this.#io.emit("delete room", { room_id: this.id });
        else peer.socket.emit("delete room", { room_id: this.id });
      }

      MediasoupRoom.remove(this.id);
    } else if (
      this.#doc.visibility === "private" &&
      this.#doc.creator.id === peer.user.id
    )
      peer.socket.emit("delete room", { room_id: this.id });

    peer.socket.leave(this.id);
    peer.socket.to(this.id).emit("peer left", { peer: peer.user });
  }

  cleanup(): void {
    const id = this.id;

    this.router.close();
    MediasoupRoom.remove(id);
    Room.delete(id);

    this.#io.emit("delete room", { room_id: id });
  }

  is_stale(): boolean {
    const tenminutes = 10 * 60 * 1000;

    const now = Date.now();

    return (
      now - this.#doc.created_at.getTime() >= tenminutes &&
      this.peers.size === 0
    );
  }
}
