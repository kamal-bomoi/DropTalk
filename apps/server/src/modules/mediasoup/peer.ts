import type {
  Consumer,
  Producer,
  RtpCapabilities,
  Transport
} from "mediasoup/types";
import type { User } from "types";
import type { ServerToClientEvents, TypedSocket } from "../socket/types.js";
import type { AppData } from "./types.js";

export class Peer {
  private static readonly PEERS: Map<string, Peer> = new Map();

  public user: User;
  public active_room_id?: string;
  public rtp_capabilities?: RtpCapabilities;
  public producers: Map<string, Producer>;
  public consumers: Map<string, Consumer>;
  public transports: Map<string, Transport<AppData>>;
  public socket: TypedSocket;
  public verified_rooms: Set<string>;

  private constructor({ user, socket }: { user: User; socket: TypedSocket }) {
    this.user = user;
    this.socket = socket;

    this.producers = new Map();
    this.consumers = new Map();
    this.transports = new Map();
    this.verified_rooms = new Set();
  }

  static register(t: { user: User; socket: TypedSocket }): Peer {
    const previous = this.PEERS.get(t.user.id);

    // The newest connection always wins. Disconnecting the previous socket
    // triggers its normal cleanup; `remove` below is identity-safe, so a late
    // cleanup can never evict the peer that replaced it.
    if (previous && previous.socket !== t.socket)
      previous.socket.disconnect(true);

    const peer = new Peer(t);

    this.PEERS.set(peer.user.id, peer);

    return peer;
  }

  static find_by_id(id: string): Peer | undefined {
    return this.PEERS.get(id);
  }

  static remove(peer: Peer): boolean {
    if (this.PEERS.get(peer.user.id) !== peer) return false;

    return this.PEERS.delete(peer.user.id);
  }

  private close_producers(): void {
    for (const producer of this.producers.values()) producer.close();

    this.producers.clear();
  }

  private close_transports(): void {
    for (const transport of this.transports.values()) transport.close();

    this.transports.clear();
  }

  private close_consumers(): void {
    for (const consumer of this.consumers.values()) consumer.close();

    this.consumers.clear();
  }

  notify<T extends keyof ServerToClientEvents>(
    event: T,
    data: Parameters<ServerToClientEvents[T]>
  ): void {
    this.socket.emit(event, ...data);
  }

  reset(): void {
    this.close_producers();
    this.close_transports();
    this.close_consumers();

    this.active_room_id = undefined;
    this.rtp_capabilities = undefined;
  }
}
