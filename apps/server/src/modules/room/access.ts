import { NotAuthorizedError } from "@kamalyb/errors";
import type { RoomStatus } from "types";
import type { Peer } from "../mediasoup/peer.js";

interface AccessRoom {
  id: string;
  status: RoomStatus;
}

export const grant_access = (peer: Peer, room: AccessRoom): void => {
  peer.verified_rooms.add(room.id);
};

export const require_access = (peer: Peer, room: AccessRoom): void => {
  if (room.status === "protected" && !peer.verified_rooms.has(room.id))
    throw new NotAuthorizedError("Password required.");
};
