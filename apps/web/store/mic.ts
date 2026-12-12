import { create_store } from "../utils/store";

const DEFAULT_MIC_ID_KEY = "default_mic_id";

interface MicStore {
  track: MediaStreamTrack | null;
  stream: MediaStream | null;
  id: string | null;
  set_track: (track: MediaStreamTrack) => void;
  set_stream: (stream: MediaStream) => void;
  set_default_mic_id: (id: string) => void;
  reset: () => void;
}

export const useMicStore = create_store<MicStore>("Mic", (set) => ({
  id: initial(),
  track: null,
  stream: null,
  set_track: (track) => set({ track }),
  set_stream: (stream) => set({ stream }),

  set_default_mic_id: (id: string) => {
    if (id === "-") {
      localStorage.removeItem(DEFAULT_MIC_ID_KEY);

      return set({ id: null });
    }

    try {
      localStorage.setItem(DEFAULT_MIC_ID_KEY, id);
    } catch {}

    set({ id });
  },

  reset: () =>
    set((state) => {
      state.track?.stop();

      return {
        track: null,
        stream: null
      };
    })
}));

function initial(): string | null {
  try {
    return localStorage.getItem(DEFAULT_MIC_ID_KEY) ?? null;
  } catch {
    return null;
  }
}
