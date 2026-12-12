import { MediasoupRoom } from "../../mediasoup/room.js";
import { require_access } from "../../room/access.js";
import { Room } from "../../room/room.model.js";
import type { CallbackEvent } from "../types.js";

export const rtp_capabilities: CallbackEvent<"rtp capabilities"> = {
  on: "rtp capabilities",
  invoke: async ({ payload, cb, io, peer }) => {
    const doc = Room.find_by_id_or_fail(payload.room_id);

    require_access(peer, doc);

    const msr = await MediasoupRoom.find_or_create(io, doc);

    cb({
      rtp_capabilities: msr.rtp_capabilities
    });
  }
};
