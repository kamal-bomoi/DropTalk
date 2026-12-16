import { useEffect } from "react";
import { toast } from "react-toastify";
import { useShallow } from "../../hooks/use-shallow";
import { SMALL_LAYOUT } from "../../hooks/use-small-layout";
import { useUpdateSocketQuery } from "../../hooks/use-update-socket-query";
import { useConsumerStore } from "../../store/consumer";
import { useMicStore } from "../../store/mic";
import { usePeerStore } from "../../store/peer";
import { useProducerStore } from "../../store/producer";
import { useRoomStore } from "../../store/room";
import { useRoomChatStore } from "../../store/room-chat";
import { useRoomChatDrawer } from "../../store/room-chat-drawer";
import { useStageStore } from "../../store/stage";
import { useTransportStore } from "../../store/transport";
import { useUserStore } from "../../store/user";
import { clear_host_key } from "../../utils/host-key";
import { notify } from "../../utils/notify";
import { reset } from "../../utils/reset";
import { useSocket } from "./socket-provider";
import type { SocketEventHandler } from "./types";

export const SocketHandler = () => {
  const { socket } = useSocket();
  const update_query = useUpdateSocketQuery();
  const add_chat = useRoomChatStore((state) => state.add);
  const { set_active_speaker, set_room_store } = useRoomStore(
    useShallow((state) => ({
      set_active_speaker: state.set_active_speaker,
      set_room_store: state.set
    }))
  );
  const { add_peer, remove_peer } = usePeerStore(
    useShallow((state) => ({
      add_peer: state.add,
      remove_peer: state.remove
    }))
  );
  const consumer_store = useConsumerStore(
    useShallow((state) => ({
      add: state.add,
      remove: state.remove,
      pause: state.pause,
      resume: state.resume
    }))
  );

  // biome-ignore lint/correctness/useExhaustiveDependencies: add_chat and consumer_store.add are stable
  useEffect(() => {
    if (!socket) return;

    const on_error: SocketEventHandler<"error"> = (error) => {
      error.errors.forEach((e) => void toast.error(e.message));
    };

    const on_new_consumer: SocketEventHandler<"new consumer"> = async ({
      peer_id,
      producer_id,
      id,
      kind,
      rtp_parameters,
      app_data,
      producer_paused
    }) => {
      const receive_transport = useTransportStore.getState().receive_transport;

      if (!receive_transport) return;

      try {
        const consumer = await receive_transport.consume({
          id,
          producerId: producer_id,
          kind,
          rtpParameters: rtp_parameters,
          appData: {
            ...app_data,
            peer_id
          }
        });

        consumer_store.add({
          consumer,
          paused: producer_paused,
          peer_id
        });

        socket.emit("consumer consumed", {
          consumer_id: consumer.id
        });
      } catch (e) {
        const error = e as Error;
        console.error(error);
        toast.error("Failed to receive remote audio stream.");
      }
    };

    const on_new_peer: SocketEventHandler<"new peer"> = ({ peer, role }) => {
      add_peer(peer);
      useStageStore.getState().set_role(peer.id, role);

      notify.info(`${peer.display_name} has joined the room`);
    };

    const on_consumer_closed: SocketEventHandler<"consumer closed"> = ({
      peer_id
    }) => {
      consumer_store.remove(peer_id);
    };

    const on_consumer_paused: SocketEventHandler<"consumer paused"> = ({
      peer_id
    }) => {
      consumer_store.pause(peer_id);
    };

    const on_consumer_resumed: SocketEventHandler<"consumer resumed"> = ({
      peer_id
    }) => {
      consumer_store.resume(peer_id);
    };

    const on_peer_left: SocketEventHandler<"peer left"> = ({ peer }) => {
      remove_peer(peer.id);
      useStageStore.getState().remove_request(peer.id);
    };

    const on_speak_request: SocketEventHandler<"speak request"> = ({
      peer
    }) => {
      useStageStore.getState().add_request(peer);

      notify.info(`${peer.display_name} wants to speak`);
    };

    const on_speak_request_resolved: SocketEventHandler<
      "speak request resolved"
    > = ({ approved, reason }) => {
      useStageStore.getState().set({ requesting: false });

      if (reason === "invited")
        notify.success("The host invited you to speak. Unmute when ready.");
      else if (approved)
        notify.success("You are on stage. Unmute when you are ready.");
      else if (reason === "denied")
        notify.warn("The host declined your request to speak.");
      else notify.info("Speaking requests are paused because the host left.");
    };

    const on_removed_from_stage: SocketEventHandler<
      "removed from stage"
    > = () => {
      notify.warn("The host removed you from the stage.");
    };

    const on_peer_role_changed: SocketEventHandler<"peer role changed"> = ({
      peer_id,
      role
    }) => {
      const stage = useStageStore.getState();

      stage.set_role(peer_id, role);

      if (peer_id === useUserStore.getState().user?.id) {
        stage.set_self_role(role);

        if (role === "listener") {
          // The server closed this peer's producers; mirror that locally so the
          // mic track is released and a later promotion republishes cleanly.
          // The toast lives with the action that caused it (self leave or host
          // removal) so it is not shown twice.
          useProducerStore.getState().reset();
          useMicStore.getState().reset();
        }
      }
    };

    const on_host_presence: SocketEventHandler<"host presence"> = ({
      present
    }) => {
      const stage = useStageStore.getState();

      stage.set({
        host_present: present,
        ...(present ? {} : { requesting: false })
      });

      if (present) notify.info("The host is back.");
      else notify.warn("The host left. Speaking requests are paused.");
    };

    const on_room_ended: SocketEventHandler<"room ended"> = () => {
      reset({
        room: {
          state: "closed",
          warn_message: "The host ended this room."
        }
      });
    };

    const on_active_speaker: SocketEventHandler<"active speaker"> = ({
      peer_id,
      speaking
    }) => {
      set_active_speaker(peer_id, speaking);
    };

    const on_peer_updated: SocketEventHandler<"peer updated"> = ({ peer }) => {
      update_query("rooms", (draft) => {
        draft.rooms.forEach((room) => {
          if (room.creator.id === peer.id)
            room.creator.display_name = peer.display_name;
        });
      });
    };

    const on_delete_room: SocketEventHandler<"delete room"> = ({ room_id }) => {
      clear_host_key(room_id);

      update_query("rooms", (draft) => {
        const index = draft.rooms.findIndex((room) => room.id === room_id);

        if (index > -1) draft.rooms.splice(index, 1);
      });
    };

    const on_create_room: SocketEventHandler<"create room"> = ({ room }) => {
      update_query("rooms", (draft) => {
        draft.rooms.unshift(room);
      });
    };

    const on_chat_message: SocketEventHandler<"chat message"> = ({
      message
    }) => {
      const { opened, unread, set_unread } = useRoomChatDrawer.getState();
      const user_id = useUserStore.getState().user?.id;
      const matches = window.matchMedia(SMALL_LAYOUT).matches;

      if (!opened && matches && message.creator.id !== user_id && !unread)
        set_unread(true);

      add_chat(message);
    };

    const on_update_room_members_count: SocketEventHandler<
      "update room members count"
    > = ({ room_id, members_count }) => {
      update_query("rooms", (draft) => {
        const room = draft.rooms.find((room) => room.id === room_id);

        if (room) room.members_count = members_count;
      });
    };

    const on_room_session_at: SocketEventHandler<"room session at"> = ({
      in_session_at
    }) => {
      set_room_store({ in_session_at });
    };

    const on_transport_closed: SocketEventHandler<"transport closed"> = () => {
      reset({
        room: {
          state: "closed"
        }
      });
    };

    socket.on("error", on_error);
    socket.on("new consumer", on_new_consumer);
    socket.on("new peer", on_new_peer);
    socket.on("consumer closed", on_consumer_closed);
    socket.on("consumer paused", on_consumer_paused);
    socket.on("consumer resumed", on_consumer_resumed);
    socket.on("peer left", on_peer_left);
    socket.on("active speaker", on_active_speaker);
    socket.on("peer updated", on_peer_updated);
    socket.on("delete room", on_delete_room);
    socket.on("create room", on_create_room);
    socket.on("chat message", on_chat_message);
    socket.on("update room members count", on_update_room_members_count);
    socket.on("room session at", on_room_session_at);
    socket.on("transport closed", on_transport_closed);
    socket.on("speak request", on_speak_request);
    socket.on("speak request resolved", on_speak_request_resolved);
    socket.on("peer role changed", on_peer_role_changed);
    socket.on("removed from stage", on_removed_from_stage);
    socket.on("host presence", on_host_presence);
    socket.on("room ended", on_room_ended);

    return () => {
      socket.off("error", on_error);
      socket.off("new consumer", on_new_consumer);
      socket.off("new peer", on_new_peer);
      socket.off("consumer closed", on_consumer_closed);
      socket.off("consumer paused", on_consumer_paused);
      socket.off("consumer resumed", on_consumer_resumed);
      socket.off("peer left", on_peer_left);
      socket.off("active speaker", on_active_speaker);
      socket.off("peer updated", on_peer_updated);
      socket.off("delete room", on_delete_room);
      socket.off("create room", on_create_room);
      socket.off("chat message", on_chat_message);
      socket.off("update room members count", on_update_room_members_count);
      socket.off("room session at", on_room_session_at);
      socket.off("transport closed", on_transport_closed);
      socket.off("speak request", on_speak_request);
      socket.off("speak request resolved", on_speak_request_resolved);
      socket.off("peer role changed", on_peer_role_changed);
      socket.off("removed from stage", on_removed_from_stage);
      socket.off("host presence", on_host_presence);
      socket.off("room ended", on_room_ended);
    };
  }, [socket]);

  return null;
};
