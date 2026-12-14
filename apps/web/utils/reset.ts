import { useMicStore } from "../store/mic";
import { usePeerStore } from "../store/peer";
import { useProducerStore } from "../store/producer";
import { type RoomStore, useRoomStore } from "../store/room";
import { useRoomChatStore } from "../store/room-chat";
import { useRoomChatCompose } from "../store/room-chat-compose";
import { useStageStore } from "../store/stage";
import { useTransportStore } from "../store/transport";
import type { State } from "../types";

export const reset = (state: { room?: State<RoomStore> } = {}): void => {
  useMicStore.getState().reset();
  useTransportStore.getState().reset();
  useProducerStore.getState().reset();
  usePeerStore.getState().reset();
  useStageStore.getState().reset();
  useRoomStore.getState().reset(state.room);
  useRoomChatStore.getState().reset();
  useRoomChatCompose.getState().reset();
};
