import type { ErrorProps } from "./error.js";
import type { Anything } from "./misc.js";
import type {
  ChatMessage,
  Room,
  RoomMember,
  RoomMode,
  RoomRole,
  RoomVisibility,
  SpeakRequestReason
} from "./room.js";
import type { User } from "./user.js";

type Cb<T> = (t: T) => void;

type VCb = () => void;

export type Direction = "send" | "receive";

export type EventError = {
  event?: Exclude<
    keyof ClientToServerEvents<{}, {}, {}, {}, {}>,
    "request error"
  >;
  errors: Omit<ErrorProps, "location">[];
  request_id?: string;
};

export interface ServerToClientEvents<
  RtpCapabilities,
  OutgoingTransport,
  MediaKind,
  RtpParameters,
  ConsumerType
> {
  "request error": (t: EventError) => void;

  error: (t: EventError) => void;

  "rtp capabilities": (t: { rtp_capabilities: RtpCapabilities }) => void;

  "create transport": (t: { transport: OutgoingTransport }) => void;

  "connect transport": () => void;

  produce: (t: { id: string }) => void;

  join: (t: { peers: RoomMember[] }) => void;

  rooms: (t: { rooms: Room[] }) => void;

  "create room": (t: { room: Room }) => void;

  "close producer": () => void;

  "pause producer": () => void;

  "resume producer": () => void;

  "new peer": (t: { peer: User; role: RoomRole }) => void;

  "speak request": (t: { peer: User }) => void;

  "speak request resolved": (t: {
    approved: boolean;
    reason: SpeakRequestReason;
  }) => void;

  "peer role changed": (t: { peer_id: string; role: RoomRole }) => void;

  "removed from stage": () => void;

  "host presence": (t: { present: boolean }) => void;

  "room ended": (t: { room_id: string }) => void;

  "new consumer": (t: {
    peer_id: string;
    producer_id: string;
    id: string;
    kind: MediaKind;
    rtp_parameters: RtpParameters;
    type: ConsumerType;
    producer_paused: boolean;
    app_data: Record<string, unknown>;
  }) => void;

  "consumer closed": (t: { consumer_id: string; peer_id: string }) => void;

  "consumer paused": (t: { consumer_id: string; peer_id: string }) => void;

  "consumer resumed": (t: { consumer_id: string; peer_id: string }) => void;

  "consumer score": (t: {
    consumer_id: string;
    score: Anything;
    peer_id: string;
  }) => void;

  "consumer layers changed": () => void;

  leave: () => void;

  "peer left": (t: { peer: User }) => void;

  "active speaker": (t: { peer_id: string; speaking: boolean }) => void;

  "peer updated": (t: { peer: User }) => void;

  "delete room": (t: { room_id: string }) => void;

  "consumer consumed": () => void;

  "chat message": (t: { message: ChatMessage }) => void;

  "update display name": () => void;

  "update room members count": (t: {
    room_id: string;
    members_count: number;
  }) => void;

  "room login": (t: { ok: boolean }) => void;

  "room access": (t: { granted: boolean }) => void;

  "room session at": (t: { in_session_at: string }) => void;

  "transport closed": (t: { room_id: string }) => void;
}

export interface ClientToServerEvents<
  RtpCapabilities,
  DtlsParameters,
  MediaKind,
  RtpParameters,
  TransportOptions
> {
  "rtp capabilities": (
    t: { room_id: string },
    cb: Cb<{ rtp_capabilities: RtpCapabilities }>
  ) => void;

  "create transport": (
    t: {
      room_id: string;
      direction: Direction;
    },
    cb: Cb<{ transport_options: TransportOptions }>
  ) => void;

  "connect transport": (
    t: {
      room_id: string;
      transport_id: string;
      dtls_parameters: DtlsParameters;
    },
    cb: VCb
  ) => void;

  produce: (
    t: {
      room_id: string;
      transport_id: string;
      kind: MediaKind;
      rtp_parameters: RtpParameters;
      app_data: Record<string, string>;
    },
    cb: Cb<{ id: string }>
  ) => void;

  join: (
    t: {
      room_id: string;
      rtp_capabilities: RtpCapabilities; // only if we want to consume
      /** Proof that this browser created the room; lets a reloaded host reclaim it. */
      host_key?: string;
    },
    cb: Cb<{
      peers: RoomMember[];
      role: RoomRole;
      host_id: string;
      host_present: boolean;
      requests?: User[];
      /** True when this join re-bound host ownership to this browser. */
      reclaimed: boolean;
    }>
  ) => void;

  rooms: (cb: Cb<{ rooms: Room[] }>) => void;

  "create room": (
    t: {
      name: string;
      description?: string;
      visibility: RoomVisibility;
      mode?: RoomMode;
      password?: string;
    },
    cb: Cb<{ room: Room; host_key: string }>
  ) => void;

  "close producer": (t: { producer_id: string }, cb: VCb) => void;

  "pause producer": (t: { producer_id: string }, cb: VCb) => void;

  "resume producer": (t: { producer_id: string }, cb: VCb) => void;

  leave: (cb: VCb) => void;

  "active speaker": (t: { speaking: boolean }) => void;

  "consumer consumed": (t: { consumer_id: string }) => void;

  "chat message": (t: { content: string; whisper_to?: string[] }) => void;

  "update display name": (
    t: { new_display_name: string },
    cb: Cb<{ ok: false } | { ok: true; peer: User }>
  ) => void;

  "room access": (t: { room_id: string }, cb: Cb<{ granted: boolean }>) => void;

  "room login": (
    t: { room_id: string; password: string },
    cb: Cb<{ ok: boolean }>
  ) => void;

  "request to speak": (t: { room_id: string }, cb: VCb) => void;

  "respond to speak request": (
    t: { room_id: string; peer_id: string; approve: boolean },
    cb: VCb
  ) => void;

  "leave stage": (t: { room_id: string }, cb: VCb) => void;

  "invite to speak": (t: { room_id: string; peer_id: string }, cb: VCb) => void;

  "remove from stage": (
    t: { room_id: string; peer_id: string },
    cb: VCb
  ) => void;

  "end room": (t: { room_id: string }, cb: VCb) => void;
}

export interface InterServerEvents {
  ping: () => void;
}
