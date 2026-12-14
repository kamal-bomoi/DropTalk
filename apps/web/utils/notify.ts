import { toast } from "react-toastify";
import { useSettingsStore } from "../store/settings";

/**
 * Informational room toasts (joins, speaking requests, host/stage updates).
 * Errors and warnings about actual failures still use `toast` directly so a
 * muted user never misses something actionable.
 */
const enabled = () => useSettingsStore.getState().toasts_enabled;

export const notify = {
  info: (message: string) => {
    if (enabled()) toast.info(message);
  },
  success: (message: string) => {
    if (enabled()) toast.success(message);
  },
  warn: (message: string) => {
    if (enabled()) toast.warn(message);
  }
};
