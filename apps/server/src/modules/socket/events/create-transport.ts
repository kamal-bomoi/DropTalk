import { env } from "../../../lib/env.js";
import { MediasoupRoom } from "../../mediasoup/room.js";
import type { AppData } from "../../mediasoup/types.js";
import { require_access } from "../../room/access.js";
import { Room } from "../../room/room.model.js";
import type { CallbackEvent } from "../types.js";

export const create_transport: CallbackEvent<"create transport"> = {
  on: "create transport",
  invoke: async ({ peer, socket, payload: { room_id, direction }, cb }) => {
    const doc = Room.find_by_id_or_fail(room_id);

    require_access(peer, doc);

    const room = MediasoupRoom.find_by_id(room_id);

    const transport = await room.router.createWebRtcTransport<AppData>({
      listenInfos: [
        {
          protocol: "udp",
          ip: env.LISTEN_IP,
          announcedAddress: env.ANNOUNCED_IP,
          portRange: {
            min: env.MEDIASOUP_MIN_PORT,
            max: env.MEDIASOUP_MAX_PORT
          }
        },
        {
          protocol: "tcp",
          ip: env.LISTEN_IP,
          announcedAddress: env.ANNOUNCED_IP,
          portRange: {
            min: env.MEDIASOUP_MIN_PORT,
            max: env.MEDIASOUP_MAX_PORT
          }
        }
      ],
      initialAvailableOutgoingBitrate: 1_000_000,
      enableUdp: true,
      enableTcp: true,
      preferUdp: true,
      iceConsentTimeout: 20,
      appData: {
        peer_id: peer.user.id,
        direction
      }
    });

    transport.on("icestatechange", (state) => {
      if (state === "disconnected" || state === "closed") {
        if (room.has(peer.user.id)) room.leave(peer);
        else peer.reset();

        socket.emit("transport closed", { room_id: room.id });
      }
    });

    transport.on("dtlsstatechange", (state) => {
      if (state === "failed" || state === "closed") {
        if (room.has(peer.user.id)) room.leave(peer);
        else peer.reset();

        socket.emit("transport closed", { room_id: room.id });
      }
    });

    peer.transports.set(transport.id, transport);

    await transport.setMaxIncomingBitrate(1_500_000);

    cb({
      transport_options: {
        id: transport.id,
        ice_parameters: transport.iceParameters,
        ice_candidates: transport.iceCandidates,
        dtls_parameters: transport.dtlsParameters,
        sctp_parameters: transport.sctpParameters
      }
    });
  }
};
