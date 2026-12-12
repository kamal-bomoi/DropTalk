import type { Producer } from "mediasoup-client/types";
import { create_store, type Setter } from "../utils/store";

interface ProducerStore {
  producer: Producer | null;
  paused: boolean;
  add: (producer: Producer) => void;
  set_paused: (paused: boolean) => void;
  remove: () => void;
  reset: () => void;
  set: Setter<ProducerStore>;
}

export const useProducerStore = create_store<ProducerStore>(
  "Producer",
  (set) => ({
    producer: null,
    paused: false,
    set,
    add: (producer) =>
      set((state) => {
        if (state.producer && !state.producer.closed) state.producer.close();

        return { producer };
      }),

    set_paused: (paused) => set({ paused }),
    remove: () => set({ producer: null, paused: false }),

    reset: () =>
      set((state) => {
        state.producer?.close();

        return { producer: null, paused: false };
      })
  })
);
