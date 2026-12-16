import {
  BadRequestError,
  NotAuthorizedError,
  NotFoundError
} from "@kamalyb/errors";
import type { Consumer, Producer, Router } from "mediasoup/types";
import type { RoomMode, RoomRole, Room as RoomType } from "types";
import { logger } from "../../lib/logger.js";
import { Room } from "../room/room.model.js";
import { NotInRoomError } from "../socket/errors.js";
import type { TypedIO } from "../socket/types.js";
import type { Peer } from "./peer.js";
import { check_stage_action, type StageAction } from "./stage-policy.js";
import { workers } from "./workers.js";

export class MediasoupRoom {
  public static rooms: Map<string, MediasoupRoom> = new Map();

  public id: string;
  public peers: Map<string, Peer>;
  public router: Router;
  public roles: Map<string, RoomRole>;
  public speak_requests: Map<string, { requested_at: number }>;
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
    this.roles = new Map<string, RoomRole>();
    this.speak_requests = new Map();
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

  get mode(): RoomMode {
    return this.#doc.mode;
  }

  get creator_id(): string {
    return this.#doc.creator.id;
  }

  get host_present(): boolean {
    return this.peers.has(this.creator_id);
  }

  is_host(peer_id: string): boolean {
    return peer_id === this.creator_id;
  }

  role_of(peer_id: string): RoomRole {
    if (this.#doc.mode === "open" || this.is_host(peer_id)) return "speaker";

    return this.roles.get(peer_id) ?? "listener";
  }

  request_speak(peer: Peer): void {
    if (peer.active_room_id !== this.id || !this.has(peer.user.id))
      throw new NotInRoomError();

    if (this.#doc.mode !== "stage")
      throw new BadRequestError("This room does not have a stage.");

    if (this.is_host(peer.user.id))
      throw new BadRequestError("You are already on stage.");

    if (this.role_of(peer.user.id) === "speaker")
      throw new BadRequestError("You are already on stage.");

    if (!this.host_present)
      throw new BadRequestError("The host is away right now.");

    if (this.speak_requests.has(peer.user.id))
      throw new BadRequestError("You already have a pending request.");

    this.speak_requests.set(peer.user.id, { requested_at: Date.now() });

    this.peers
      .get(this.creator_id)
      ?.notify("speak request", [{ peer: peer.user }]);
  }

  resolve_speak_request({
    actor_id,
    target_id,
    approve
  }: {
    actor_id: string;
    target_id: string;
    approve: boolean;
  }): void {
    if (!this.has(actor_id)) throw new NotInRoomError();

    if (!this.is_host(actor_id))
      throw new NotAuthorizedError("Only the host can do that.");

    if (!this.speak_requests.has(target_id))
      throw new BadRequestError("No pending request from that peer.");

    this.speak_requests.delete(target_id);

    const target = this.peers.get(target_id);

    if (!target) return;

    if (approve) this.set_role(target_id, "speaker");

    target.notify("speak request resolved", [
      { approved: approve, reason: approve ? "approved" : "denied" }
    ]);
  }

  invite_speak({
    actor_id,
    target_id
  }: {
    actor_id: string;
    target_id: string;
  }): void {
    this.#assert_stage_action("invite", actor_id, target_id);

    const target = this.peers.get(target_id);

    if (!target) return;

    // Direct promotion supersedes any pending request from the same peer.
    this.speak_requests.delete(target_id);

    this.set_role(target_id, "speaker");

    target.notify("speak request resolved", [
      { approved: true, reason: "invited" }
    ]);
  }

  remove_from_stage({
    actor_id,
    target_id
  }: {
    actor_id: string;
    target_id: string;
  }): void {
    this.#assert_stage_action("remove", actor_id, target_id);

    const target = this.peers.get(target_id);

    if (!target) return;

    this.close_producers(target);
    this.set_role(target_id, "listener");

    target.notify("removed from stage", []);
  }

  demote(peer: Peer): void {
    if (peer.active_room_id !== this.id || !this.has(peer.user.id))
      throw new NotInRoomError();

    if (this.is_host(peer.user.id))
      throw new BadRequestError("The host cannot leave the stage.");

    this.close_producers(peer);
    this.set_role(peer.user.id, "listener");
  }

  #assert_stage_action(
    action: StageAction,
    actor_id: string,
    target_id: string
  ): void {
    if (!this.has(actor_id)) throw new NotInRoomError();

    const violation = check_stage_action(action, {
      mode: this.mode,
      host_id: this.creator_id,
      actor_id,
      target_id,
      target_exists: this.has(target_id),
      target_role: this.role_of(target_id)
    });

    if (!violation) return;

    if (violation.kind === "not_authorized")
      throw new NotAuthorizedError(violation.message);

    throw new BadRequestError(violation.message);
  }

  private set_role(target_id: string, role: RoomRole): void {
    this.roles.set(target_id, role);

    this.#io
      .to(this.id)
      .emit("peer role changed", { peer_id: target_id, role });
  }

  private close_producers(peer: Peer): void {
    for (const producer of peer.producers.values()) producer.close();

    peer.producers.clear();
  }

  end(): void {
    const id = this.id;

    for (const peer of this.peers.values()) {
      // The host initiated this; telling them the host ended the room is noise.
      if (!this.is_host(peer.user.id))
        peer.notify("room ended", [{ room_id: id }]);

      peer.reset();
      peer.socket.leave(id);
    }

    this.peers.clear();
    this.roles.clear();
    this.speak_requests.clear();

    this.router.close();
    this.in_session_at = null;

    MediasoupRoom.remove(id);
    Room.delete(id);

    this.#io.emit("delete room", { room_id: id });
  }

  /**
   * Re-bind host ownership to a peer presenting the room's host key. Only
   * possible while the current host is gone; a live host keeps the room so two
   * tabs cannot fight over it. A host peer whose socket already closed (the
   * reload race) is evicted first.
   */
  reclaim_host(peer: Peer, host_key: string | undefined): boolean {
    if (!this.#doc.matches_host_key(host_key)) return false;

    const previous_id = this.creator_id;

    if (previous_id === peer.user.id) return false;

    const previous = this.peers.get(previous_id);

    if (previous) {
      if (previous.socket.connected) return false;

      previous.reset();
      previous.socket.leave(this.id);
      this.peers.delete(previous_id);

      this.#io.to(this.id).emit("peer left", { peer: previous.user });

      // The stale host never reviewed anything; release requesters.
      for (const requester_id of this.speak_requests.keys())
        this.peers
          .get(requester_id)
          ?.notify("speak request resolved", [
            { approved: false, reason: "host_left" }
          ]);

      this.speak_requests.clear();
    }

    this.roles.delete(previous_id);
    this.#doc.reassign_creator(peer.user);

    return true;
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

    if (!this.roles.has(peer.user.id))
      this.roles.set(
        peer.user.id,
        this.is_host(peer.user.id) ? "speaker" : "listener"
      );

    if (this.is_host(peer.user.id))
      peer.socket.to(this.id).emit("host presence", { present: true });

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
    consumer_peer,
    producer_peer,
    producer
  }: {
    consumer_peer: Peer;
    producer_peer: Peer;
    producer: Producer;
  }): Promise<void> {
    if (!consumer_peer.rtp_capabilities) return;

    if (
      !this.router.canConsume({
        producerId: producer.id,
        rtpCapabilities: consumer_peer.rtp_capabilities
      })
    ) {
      logger.debug({
        message: `[create_consumer] ${consumer_peer.user.display_name} cannot consume rtp capabilities in room ${this.id}`
      });

      return;
    }

    const transports = Array.from(consumer_peer.transports.values());
    const transport = transports.find((t) => t.appData.direction === "receive");

    if (!transport) return;

    let consumer: Consumer;

    try {
      consumer = await transport.consume({
        producerId: producer.id,
        rtpCapabilities: consumer_peer.rtp_capabilities,
        paused: true,
        enableRtx: true,
        ignoreDtx: true
      });
    } catch (e) {
      const reason = e instanceof Error ? e.message : String(e);

      logger.debug({
        message: `[create_consumer] ${consumer_peer.user.display_name} failed to consume in room ${this.id}. reason: ${reason}`
      });

      return;
    }

    consumer_peer.consumers.set(consumer.id, consumer);

    consumer.on("transportclose", () => {
      consumer_peer.consumers.delete(consumer.id);
    });

    consumer.on("producerclose", () => {
      consumer_peer.consumers.delete(consumer.id);
      consumer_peer.notify("consumer closed", [
        {
          consumer_id: consumer.id,
          peer_id: producer_peer.user.id
        }
      ]);
    });

    consumer.on("producerpause", () => {
      consumer_peer.notify("consumer paused", [
        {
          consumer_id: consumer.id,
          peer_id: producer_peer.user.id
        }
      ]);
    });

    consumer.on("producerresume", () => {
      consumer_peer.notify("consumer resumed", [
        {
          consumer_id: consumer.id,
          peer_id: producer_peer.user.id
        }
      ]);
    });

    consumer.on("score", (score) => {
      consumer_peer.notify("consumer score", [
        {
          consumer_id: consumer.id,
          peer_id: producer_peer.user.id,
          score
        }
      ]);
    });

    consumer_peer.notify("new consumer", [
      {
        peer_id: producer_peer.user.id,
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

    const was_host = this.is_host(peer.user.id);

    this.roles.delete(peer.user.id);
    this.speak_requests.delete(peer.user.id);

    // No host means nobody can approve requests, so drop the queue instead of
    // leaving requesters waiting forever. Their UI is notified via the resolved
    // event; approval is never implied.
    if (was_host) {
      for (const requester_id of this.speak_requests.keys())
        this.peers
          .get(requester_id)
          ?.notify("speak request resolved", [
            { approved: false, reason: "host_left" }
          ]);

      this.speak_requests.clear();

      peer.socket.to(this.id).emit("host presence", { present: false });
    }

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
