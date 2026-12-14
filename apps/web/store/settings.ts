import { create_store, type Setter } from "../utils/store";

interface SettingsStore {
  auto_join_room: boolean;
  message_timestamp: boolean;
  toasts_enabled: boolean;
  set: Setter<SettingsStore>;
}

export const useSettingsStore = create_store<SettingsStore>(
  "Settings",
  (set) => ({
    auto_join_room: true,
    message_timestamp: true,
    toasts_enabled: true,
    set
  }),
  { persist: true }
);
