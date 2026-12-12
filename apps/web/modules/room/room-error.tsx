import { Alert } from "../../components/alert";
import { useRoomStore } from "../../store/room";

export const RoomError = () => {
  const error = useRoomStore((state) => state.error);

  const device_error = error === "already loaded";
  const mic_error = error === "Permission denied";
  const device_missing_error = error === "Requested device not found";

  return (
    <Alert
      type="error"
      message={
        device_error
          ? "Please refresh the page"
          : mic_error
            ? "Microphone access is denied"
            : device_missing_error
              ? "No microphone(s) detected"
              : (error ?? "Could not join room")
      }
      wrap
    />
  );
};
