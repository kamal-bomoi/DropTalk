import { Box, Modal, Slider, Stack, Text, ThemeIcon } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { IconMicrophoneOff } from "@tabler/icons-react";
import type { ReactNode } from "react";
import type { RoomRole, User } from "types";
import { useShallow } from "../../hooks/use-shallow";
import { useConsumerStore } from "../../store/consumer";
import { Audio } from "../audio/audio";

export const PeerBadge = ({
  peer,
  speaker,
  me,
  stage_role,
  host,
  action
}: {
  peer: User;
  speaker: boolean;
  me: boolean;
  stage_role?: RoomRole;
  host?: boolean;
  action?: ReactNode;
}) => {
  const [opened, { open, close }] = useDisclosure(false);
  const { consumers, set_volume } = useConsumerStore(
    useShallow((state) => ({
      consumers: state.consumers,
      set_volume: state.set_volume
    }))
  );

  const paused = consumers[peer.id]?.paused;
  const volume = consumers[peer.id]?.volume;
  const consumer = consumers[peer.id]?.consumer;
  const initial = peer.display_name.slice(0, 1).toUpperCase();

  const card = (
    <Box
      component="button"
      type="button"
      onClick={() => !me && open()}
      disabled={me}
      style={{
        width: "100%",
        border: "none",
        cursor: me ? "default" : "pointer",
        textAlign: "left",
        padding: "var(--mantine-spacing-md)",
        borderRadius: "var(--radius-app)",
        backgroundColor: "var(--color-surface)",
        borderWidth: 2,
        borderStyle: "solid",
        borderColor: speaker
          ? me
            ? "var(--color-danger)"
            : "var(--color-primary)"
          : "var(--color-shade)",
        transition: "border-color 0.15s ease, background-color 0.15s ease"
      }}
      onMouseEnter={(e) => {
        if (!me)
          e.currentTarget.style.backgroundColor = "var(--color-elevated)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.backgroundColor = "var(--color-surface)";
      }}
    >
      <Stack gap="xs" align="center">
        <ThemeIcon
          size={48}
          radius="xl"
          color={me ? "red" : "indigo"}
          variant="light"
        >
          {paused ? (
            <IconMicrophoneOff size={24} />
          ) : (
            <Text fw={700} size="lg">
              {initial}
            </Text>
          )}
        </ThemeIcon>
        <Text
          size="sm"
          fw={500}
          truncate
          style={{ width: "100%", textAlign: "center" }}
        >
          {me ? "You" : peer.display_name}
        </Text>
        {speaker ? (
          <Text size="xs" c={me ? "red" : "indigo"}>
            Speaking
          </Text>
        ) : host || stage_role ? (
          <Text size="xs" c="dimmed">
            {host ? "Host" : stage_role === "speaker" ? "On stage" : "Listener"}
          </Text>
        ) : null}
      </Stack>
    </Box>
  );

  return (
    <>
      <Stack gap={6}>
        {card}
        {action}
      </Stack>
      {!me && consumer ? (
        <Audio consumer={consumer} volume={volume ?? 100} />
      ) : null}
      <Modal
        opened={opened}
        onClose={close}
        title={
          <Text fw={600} size="lg">
            {peer.display_name} — Volume
          </Text>
        }
        radius="var(--radius-card)"
        styles={{
          content: {
            backgroundColor: "var(--color-elevated)",
            border: "1px solid var(--color-shade)"
          },
          header: {
            backgroundColor: "var(--color-elevated)",
            borderBottom: "1px solid var(--color-shade)"
          }
        }}
      >
        <Slider
          value={volume ?? 100}
          onChange={(value) => set_volume(peer.id, value)}
          label={(v) => `${v}%`}
        />
      </Modal>
    </>
  );
};
