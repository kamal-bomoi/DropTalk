import { Button, Center, Loader, Select, Stack, Text } from "@mantine/core";
import { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { useShallow } from "../../hooks/use-shallow";
import { useMicStore } from "../../store/mic";
import { sleep } from "../../utils/sleep";

export const DefaultMicSelector = () => {
  const [mics, setmics] = useState<{ id: string; label: string }[]>([]);
  const [enumerating, setenumerating] = useState(true);
  const [needs_permission, set_needs_permission] = useState(false);
  const [refreshing, set_refreshing] = useState(false);
  const { micid, setdefaultmic } = useMicStore(
    useShallow((state) => ({
      micid: state.id,
      setdefaultmic: state.setdefaultmicid
    }))
  );

  const enumerate = useCallback(async () => {
    try {
      const info = await navigator.mediaDevices.enumerateDevices();
      const inputs = info.filter((d) => d.kind === "audioinput");

      // Empty labels on every input = permission not granted yet
      set_needs_permission(inputs.length > 0 && inputs.every((d) => !d.label));

      setmics(
        inputs
          .filter((d) => d.deviceId)
          .map((d, i) => ({
            id: d.deviceId,
            label: d.label || `Microphone ${i + 1}`
          }))
      );
    } catch (e) {
      toast.error(
        e instanceof Error ? e.message : "Failed to retrieve devices."
      );
    } finally {
      setenumerating(false);
    }
  }, []);

  useEffect(() => {
    enumerate();

    const handler = () => enumerate();

    navigator.mediaDevices.addEventListener("devicechange", handler);

    return () => {
      navigator.mediaDevices.removeEventListener("devicechange", handler);
    };
  }, [enumerate]);

  const request_access = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => void t.stop());
      await enumerate();
    } catch {
      toast.error("Microphone access was denied.");
    }
  };

  // Stored id may point to an unplugged device; avoid a blank Select
  const selected =
    micid === "-" || mics.some((m) => m.id === micid) ? micid : null;

  const refresh = async () => {
    set_refreshing(true);
    await Promise.all([enumerate(), sleep(250)]);
    set_refreshing(false);
  };

  const RefreshButton = (
    <Button
      variant="subtle"
      color="gray"
      size="xs"
      radius="md"
      loading={refreshing}
      onClick={refresh}
    >
      Refresh list
    </Button>
  );

  if (enumerating)
    return (
      <Center>
        <Loader size="sm" />
      </Center>
    );

  if (needs_permission)
    return (
      <Stack gap="sm">
        <Text size="sm">
          Allow microphone access to see your available devices.
        </Text>
        <Button size="xs" radius="md" onClick={request_access}>
          Allow microphone access
        </Button>
      </Stack>
    );

  if (!mics.length)
    return (
      <Stack gap="sm">
        <Text c="red">No microphone(s) detected</Text>
        {RefreshButton}
      </Stack>
    );

  return (
    <Stack gap="sm">
      <Select
        label={<Text component="span">Default microphone</Text>}
        placeholder="Select"
        size="xs"
        radius="md"
        data={[
          ...mics.map((mic) => ({ value: mic.id, label: mic.label })),
          { value: "-", label: "—" }
        ]}
        value={selected}
        onChange={(value) => {
          if (!value) return;
          setdefaultmic(value);
          toast.success("Saved");
        }}
      />
      {RefreshButton}
    </Stack>
  );
};
