import { NoProducerFoundError, NotInRoomError } from "../errors.js";
import type { CallbackEvent } from "../types.js";

export const resume_producer: CallbackEvent<"resume producer"> = {
  on: "resume producer",
  invoke: async ({ peer, payload, cb }) => {
    if (!peer.active_room_id) throw new NotInRoomError();

    const producer = peer.producers.get(payload.producer_id);

    if (!producer) throw new NoProducerFoundError();

    await producer.resume();

    cb();
  }
};
