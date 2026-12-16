import type { User } from "./user.js";

export interface Room {
  id: string;
  name: string;
  description?: string;
  created_at: string;
  updated_at: string;
  members_count: number;
  visibility: RoomVisibility;
  mode: RoomMode;
  creator: User;
  status: RoomStatus;
}

export type RoomMode = "open" | "stage";

export type RoomRole = "speaker" | "listener";

/**
 * Why a pending request to speak stopped being pending.
 * `approved`/`denied` are host decisions on a request; `invited` means the
 * host promoted the peer directly without a request; `host_left` means the
 * queue was dropped because no host remained to review it.
 */
export type SpeakRequestReason =
  "approved" | "denied" | "invited" | "host_left";

export interface RoomMember {
  user: User;
  role: RoomRole;
}

export interface ChatMessage {
  id: string;
  content: string;
  creator: User;
  created_at: string;
  mentions: User[];
  whisper_to?: User[];
}

export type RoomVisibility = "private" | "public";

export type RoomStatus = "protected" | "unprotected";
