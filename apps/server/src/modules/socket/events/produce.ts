import { NotAuthorizedError } from "@kamalyb/errors";
import { MediasoupRoom } from "../../mediasoup/room.js";
import { NoTransportFoundError, NotInRoomError } from "../errors.js";
import type { CallbackEvent } from "../types.js";

export const produce: CallbackEvent<"produce"> = {
  on: "produce",
  invoke: async ({
    peer,
    payload: { room_id, transport_id, kind, rtp_parameters, app_data },
    cb
  }) => {
    if (!peer.active_room_id) throw new NotInRoomError();

    const room = MediasoupRoom.find_by_id(room_id);

    if (!room.has(peer.user.id) || peer.active_room_id !== room.id)
      throw new NotInRoomError();

    if (room.role_of(peer.user.id) !== "speaker")
      throw new NotAuthorizedError("You need to be on stage to speak.");

    const transport = peer.transports.get(transport_id);

    if (!transport) throw new NoTransportFoundError();

    const producer = await transport.produce({
      kind,
      rtpParameters: rtp_parameters,
      appData: {
        ...app_data,
        peer_id: peer.user.id
      }
    });

    peer.producers.set(producer.id, producer);

    const peers = room.find_peers({ except: peer.user.id });

    for (const otherpeer of peers)
      await room.create_consumer({
        consumer_peer: otherpeer,
        producer_peer: peer,
        producer
      });

    cb({ id: producer.id });
  }
};
