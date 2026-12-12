import type { Transport } from "mediasoup-client/types";
import { create_store } from "../utils/store";

interface TransportStore {
  send_transport: Transport | null;
  receive_transport: Transport | null;
  set_send_transport: (transport: Transport) => void;
  set_receive_transport: (transport: Transport) => void;
  reset_send_transport: () => void;
  reset_receive_transport: () => void;
  reset: () => void;
}

export const useTransportStore = create_store<TransportStore>(
  "Transport",
  (set) => ({
    send_transport: null,
    receive_transport: null,

    set_send_transport: (transport) => set({ send_transport: transport }),

    set_receive_transport: (transport) => set({ receive_transport: transport }),

    reset_send_transport: () =>
      set((state) => {
        state.send_transport?.close();

        return { send_transport: null };
      }),

    reset_receive_transport: () =>
      set((state) => {
        state.receive_transport?.close();

        return { receive_transport: null };
      }),

    reset: () =>
      set((state) => {
        state.send_transport?.close();
        state.receive_transport?.close();

        return { send_transport: null, receive_transport: null };
      })
  })
);
