import { Device, detectDeviceAsync } from "mediasoup-client";
import { useRouter } from "next/router";
import { useCallback, useRef } from "react";
import { toast } from "react-toastify";
import type { EventError, Room } from "types";
import { useShallow } from "../../hooks/use-shallow";
import { useMicStore } from "../../store/mic";
import { usePeerStore } from "../../store/peer";
import { useProducerStore } from "../../store/producer";
import { useRoomStore } from "../../store/room";
import { useStageStore } from "../../store/stage";
import { useTransportStore } from "../../store/transport";
import { clear_host_key, get_host_key } from "../../utils/host-key";
import { notify } from "../../utils/notify";
import { request } from "../../utils/request";
import { reset } from "../../utils/reset";
import { useSocket } from "../socket/socket-provider";

export const useRoom = (room: Room) => {
  const { socket } = useSocket();
  const device_ref = useRef<Device | null>(null);
  const router = useRouter();
  const set_room_store = useRoomStore((state) => state.set);
  const peer_store = usePeerStore(
    useShallow((state) => ({
      reset: state.reset,
      peers: state.peers,
      add: state.add
    }))
  );

  // biome-ignore lint/correctness/useExhaustiveDependencies: set_room_store is stable
  const leave = useCallback(async () => {
    if (!socket) return;

    set_room_store({ state: "disconnecting" });

    await request({
      socket,
      event: "leave",
      payload: {}
    });

    reset();
  }, [socket]);

  const start_producing = useCallback(
    async ({ mute }: { mute: boolean }) => {
      if (!socket) return;

      const producer_store = useProducerStore.getState();
      const send_transport = useTransportStore.getState().send_transport;

      if (!send_transport) return;
      if (producer_store.producer && !producer_store.producer.closed) return;

      const mic_store = useMicStore.getState();

      let track = mic_store.track;

      if (track?.readyState !== "live") {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: mic_store.id ? { deviceId: mic_store.id } : true
        });

        track = stream.getAudioTracks()[0]!;

        mic_store.set_stream(stream);
        mic_store.set_track(track);
      }

      const producer = await send_transport.produce({
        track,
        codecOptions: {
          opusStereo: true,
          opusDtx: true
        }
      });

      producer.on("transportclose", () => {
        producer_store.set({ producer: null, paused: false });
      });

      producer.on("trackended", async () => {
        toast.warn("Microphone disconnected");

        await leave();

        await router.replace("/app/rooms");
      });

      producer_store.add(producer);

      if (!mute) return;

      // Granted stage speakers land muted; the user explicitly unmutes when ready.
      producer.pause();
      producer_store.set_paused(true);

      try {
        await request({
          socket,
          event: "pause producer",
          payload: {
            producer_id: producer.id
          }
        });
      } catch {
        // The local track is already paused; nothing else to do.
      }
    },
    [socket, leave, router]
  );

  // biome-ignore lint/correctness/useExhaustiveDependencies: peerstore is stable
  const join = useCallback(async () => {
    if (!socket) return;

    set_room_store({ state: "connecting" });

    // A reconnect re-runs this; drop any stale room state before rebuilding it
    // from the join response.
    peer_store.reset();
    useStageStore.getState().reset();

    const producer_store = useProducerStore.getState();

    const transport_store = useTransportStore.getState();

    if (producer_store.producer) producer_store.reset();

    if (transport_store.send_transport) transport_store.reset_send_transport();

    if (transport_store.receive_transport)
      transport_store.reset_receive_transport();

    try {
      const { rtp_capabilities } = await request({
        socket,
        event: "rtp capabilities",
        payload: {
          room_id: room.id
        }
      });

      if (!device_ref.current) {
        let handlername = await detectDeviceAsync();

        if (!handlername) handlername = "Chrome74";

        device_ref.current = new Device({ handlerName: handlername });
      }

      const device = device_ref.current;

      if (!device.loaded)
        await device.load({ routerRtpCapabilities: rtp_capabilities });

      const { transport_options: sendtransportoptions } = await request({
        socket,
        event: "create transport",
        payload: {
          room_id: room.id,
          direction: "send"
        }
      });

      const send_transport = device.createSendTransport({
        id: sendtransportoptions.id,
        iceParameters: sendtransportoptions.ice_parameters,
        iceCandidates: sendtransportoptions.ice_candidates,
        dtlsParameters: {
          ...sendtransportoptions.dtls_parameters,
          role: "auto"
        },
        iceServers: []
      });

      send_transport.on(
        "connect",
        ({ dtlsParameters: dtls_parameters }, callback, error_back) => {
          request({
            socket,
            event: "connect transport",
            payload: {
              room_id: room.id,
              transport_id: send_transport.id,
              dtls_parameters
            }
          })
            .then(callback)
            .catch(error_back);
        }
      );

      send_transport.on(
        "produce",
        async (
          { kind, rtpParameters: rtp_parameters, appData: app_data },
          callback,
          error_back
        ) => {
          try {
            const { id } = await request({
              socket,
              event: "produce",
              payload: {
                room_id: room.id,
                transport_id: send_transport.id,
                kind,
                rtp_parameters,
                app_data: app_data as Record<string, string>
              }
            });

            callback({ id });
          } catch (e) {
            error_back(e as Error);
          }
        }
      );

      transport_store.set_send_transport(send_transport);

      const { transport_options: receivetransportoptions } = await request({
        socket,
        event: "create transport",
        payload: {
          room_id: room.id,
          direction: "receive"
        }
      });

      const receive_transport = device.createRecvTransport({
        id: receivetransportoptions.id,
        iceParameters: receivetransportoptions.ice_parameters,
        iceCandidates: receivetransportoptions.ice_candidates,
        dtlsParameters: {
          ...receivetransportoptions.dtls_parameters,
          role: "auto"
        },
        iceServers: []
      });

      transport_store.set_receive_transport(receive_transport);

      receive_transport.on(
        "connect",
        ({ dtlsParameters: dtls_parameters }, callback, error_back) => {
          request({
            socket,
            event: "connect transport",
            payload: {
              room_id: room.id,
              transport_id: receive_transport.id,
              dtls_parameters
            }
          })
            .then(callback)
            .catch(error_back);
        }
      );

      const { peers, role, host_id, host_present, requests, reclaimed } =
        await request({
          socket,
          event: "join",
          payload: {
            room_id: room.id,
            rtp_capabilities: device.rtpCapabilities,
            host_key: get_host_key(room.id)
          }
        });

      for (const peer of peers) peer_store.add(peer.user);

      useStageStore.getState().set({
        mode: room.mode,
        role,
        host_id,
        peer_roles: Object.fromEntries(
          peers.map((peer) => [peer.user.id, peer.role])
        ),
        requesting: false,
        pending_requests: requests ?? [],
        host_present
      });

      if (reclaimed) notify.success("You are hosting this room again.");

      if (role === "speaker" && !device.canProduce("audio")) {
        set_room_store({
          state: "connected",
          warn_message: "Cannot consume your audio due to some unknown error"
        });

        notify.info("connected");

        return;
      }

      set_room_store({ state: "connected" });
    } catch (e) {
      const error = e as Error;
      console.error("[useRoom.join()] error", error);

      reset({
        room: {
          state: "error",
          error: "errors" in error ? (error as EventError) : error.message
        }
      });
    }
  }, [socket, leave, room.id, room.mode]);

  const request_to_speak = useCallback(async () => {
    if (!socket) return;

    const stage = useStageStore.getState();

    if (stage.requesting) return;

    stage.set({ requesting: true });

    try {
      await request({
        socket,
        event: "request to speak",
        payload: {
          room_id: room.id
        }
      });
    } catch {
      stage.set({ requesting: false });
    }
  }, [socket, room.id]);

  const respond = useCallback(
    async (peer_id: string, approve: boolean) => {
      if (!socket) return;

      const stage = useStageStore.getState();

      try {
        await request({
          socket,
          event: "respond to speak request",
          payload: {
            room_id: room.id,
            peer_id,
            approve
          }
        });

        stage.remove_request(peer_id);
      } catch {
        // The request error is surfaced by `request`.
      }
    },
    [socket, room.id]
  );

  const invite = useCallback(
    async (peer_id: string) => {
      if (!socket) return;

      const stage = useStageStore.getState();

      try {
        await request({
          socket,
          event: "invite to speak",
          payload: {
            room_id: room.id,
            peer_id
          }
        });

        // The server cleared any pending request from this peer; mirror it in
        // the host's tray because no request-resolved event comes back here.
        stage.remove_request(peer_id);
      } catch {
        // The request error is surfaced by `request`.
      }
    },
    [socket, room.id]
  );

  const remove_from_stage = useCallback(
    async (peer_id: string) => {
      if (!socket) return;

      try {
        await request({
          socket,
          event: "remove from stage",
          payload: {
            room_id: room.id,
            peer_id
          }
        });
      } catch {
        // The request error is surfaced by `request`.
      }
    },
    [socket, room.id]
  );

  const leave_stage = useCallback(async () => {
    if (!socket) return;

    useStageStore.getState().set_self_role("listener");
    useProducerStore.getState().reset();
    useMicStore.getState().reset();

    try {
      await request({
        socket,
        event: "leave stage",
        payload: {
          room_id: room.id
        }
      });

      notify.info("You are back in the audience.");
    } catch {
      // The request error is surfaced by `request`.
    }
  }, [socket, room.id]);

  const end_room = useCallback(async () => {
    if (!socket) return;

    try {
      await request({
        socket,
        event: "end room",
        payload: {
          room_id: room.id
        }
      });
    } catch {
      // The request error is surfaced by `request`.
      return;
    }

    // The server tears the room down for everyone else. The host just leaves
    // quietly; no "the host ended this room" toast for the person who did it.
    clear_host_key(room.id);

    await leave().catch(() => undefined);

    await router.replace("/app/rooms");
  }, [socket, room.id, leave, router]);

  const mute = useCallback(async () => {
    if (!socket) return;

    const producer_store = useProducerStore.getState();

    if (!producer_store.producer) return;

    producer_store.producer.pause();

    try {
      await request({
        socket,
        event: "pause producer",
        payload: {
          producer_id: producer_store.producer.id
        }
      });

      producer_store.set_paused(true);
    } catch (e) {
      console.error("[useRoom.mute()] error", e);
      producer_store.producer.resume();

      toast.error("Failed to mute");
    }
  }, [socket]);

  const unmute = useCallback(async () => {
    if (!socket) return;

    const producer_store = useProducerStore.getState();

    if (!producer_store.producer) return;

    producer_store.producer.resume();

    try {
      await request({
        socket,
        event: "resume producer",
        payload: {
          producer_id: producer_store.producer.id
        }
      });

      producer_store.set_paused(false);
    } catch (e) {
      console.error("[useRoom.unmute()] error", e);
      producer_store.producer.pause();

      toast.error("Failed to unmute");
    }
  }, [socket]);

  const disable = useCallback(async () => {
    if (!socket) return;

    const producer_store = useProducerStore.getState();

    if (!producer_store.producer) return;

    producer_store.producer.close();

    await request({
      socket,
      event: "close producer",
      payload: {
        producer_id: producer_store.producer.id
      }
    });

    producer_store.remove();
  }, [socket]);

  const toggle_mute = useCallback(async () => {
    const { producer } = useProducerStore.getState();

    if (!producer) return;

    if (producer.paused) await unmute();
    else await mute();
  }, [mute, unmute]);

  return {
    join,
    leave,
    start_producing,
    request_to_speak,
    respond,
    invite,
    remove_from_stage,
    leave_stage,
    end_room,
    mute,
    unmute,
    disable,
    toggle_mute
  };
};
