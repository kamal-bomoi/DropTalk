import { create_store, type Setter } from "../utils/store";

interface SettingsStore {
  auto_join_room: boolean;
  notify_on_join: boolean;
  message_timestamp: boolean;
  set: Setter<SettingsStore>;
}

export const useSettingsStore = create_store<SettingsStore>(
  "Settings",
  (set) => ({
    auto_join_room: true,
    notify_on_join: true,
    message_timestamp: true,
    set
  }),
  { persist: true }
);
