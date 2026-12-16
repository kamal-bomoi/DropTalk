import {
  ActionIcon,
  Badge,
  Box,
  Button,
  Group,
  Modal,
  Notification,
  ScrollArea,
  SimpleGrid,
  Stack,
  Text
} from "@mantine/core";
import { useClipboard, useDisclosure, useHotkeys } from "@mantine/hooks";
import {
  IconCheck,
  IconInfoCircle,
  IconLogout,
  IconShare,
  IconX
} from "@tabler/icons-react";
import type { Room, RoomRole } from "types";
import { KeyboardShortcut } from "../../components/keyboard-shortcut";
import { useShallow } from "../../hooks/use-shallow";
import { usePeerStore } from "../../store/peer";
import { useRoomStore } from "../../store/room";
import { useStageStore } from "../../store/stage";
import { useUserStore } from "../../store/user";
import { ToggleMuteButton } from "../audio/toggle-mute-button";
import { PeerBadge } from "../user/peer-badge";
import { useRoomTimeElapsed } from "./use-room-time-elapsed";

interface Props {
  room: Room;
  actions: {
    leave: () => Promise<void>;
    toggle_mute: () => Promise<void>;
    request_to_speak: () => Promise<void>;
    respond: (peer_id: string, approve: boolean) => Promise<void>;
    invite: (peer_id: string) => Promise<void>;
    remove_from_stage: (peer_id: string) => Promise<void>;
    leave_stage: () => Promise<void>;
    end_room: () => Promise<void>;
  };
}

export const RoomPanel = ({ room, actions }: Props) => {
  const peers = usePeerStore((state) => state.peers);
  const user = useUserStore((state) => state.user);
  const clipboard = useClipboard({ timeout: 1500 });
  const elapsed = useRoomTimeElapsed();
  const [opened, { open, close }] = useDisclosure(false);
  const {
    mode,
    role,
    host_id,
    peer_roles,
    requesting,
    pending_requests,
    host_present
  } = useStageStore(
    useShallow((state) => ({
      mode: state.mode,
      role: state.role,
      host_id: state.host_id,
      peer_roles: state.peer_roles,
      requesting: state.requesting,
      pending_requests: state.pending_requests,
      host_present: state.host_present
    }))
  );
  const { active_speakers, room_state, set_room_store, warning } = useRoomStore(
    useShallow((state) => ({
      room_state: state.state,
      warning: state.warn_message,
      active_speakers: state.active_speakers,
      set_room_store: state.set
    }))
  );

  const leaving = room_state === "disconnecting";
  // `host_id` comes from the join response and reflects a reclaimed host; the
  // page's `room` prop still carries the creator id from when it loaded.
  const effective_host_id = host_id ?? room.creator.id;
  const is_host = user?.id === effective_host_id;
  const on_stage = role === "speaker";
  const stage_mode = mode === "stage";

  const members = user
    ? [
        { user, role: (is_host ? "speaker" : role) as RoomRole, me: true },
        ...Object.values(peers).map((peer) => ({
          user: peer,
          role: (peer.id === effective_host_id
            ? "speaker"
            : (peer_roles[peer.id] ?? "listener")) as RoomRole,
          me: false
        }))
      ]
    : [];

  const speakers = members.filter((member) => member.role === "speaker");
  const audience = members.filter((member) => member.role === "listener");

  useHotkeys([
    ["l", actions.leave],
    ["s", () => clipboard.copy(window.location)]
  ]);

  if (!user) return null;

  return (
    <>
      <Box
        style={{
          flex: 1,
          minWidth: 0,
          display: "flex",
          flexDirection: "column",
          borderRadius: "var(--radius-card)",
          backgroundColor: "var(--color-elevated)",
          border: "1px solid var(--color-shade)",
          boxShadow: "var(--shadow-card)",
          overflow: "hidden"
        }}
      >
        {!!warning && (
          <Notification
            color="yellow"
            onClose={() => set_room_store({ warn_message: "" })}
            style={{ borderRadius: 0 }}
          >
            {warning}
          </Notification>
        )}

        {stage_mode && !host_present && (
          <Notification
            color="yellow"
            withCloseButton={false}
            style={{ borderRadius: 0 }}
          >
            The host is away. Speaking requests are paused.
          </Notification>
        )}

        <Box
          p="lg"
          style={{
            borderBottom: "1px solid var(--color-shade)"
          }}
        >
          <Group
            justify="space-between"
            align="flex-start"
            wrap="wrap"
            gap="md"
          >
            <Box style={{ minWidth: 0 }}>
              <Group gap="xs" align="center">
                <Text fw={700} size="lg" style={{ letterSpacing: "-0.01em" }}>
                  {room.name}
                </Text>
                <Badge
                  size="xs"
                  variant="light"
                  color={stage_mode ? "grape" : "indigo"}
                >
                  {stage_mode ? "Stage" : "Open mic"}
                </Badge>
              </Group>
              {room.description ? (
                <Text size="sm" c="dimmed" mt={2}>
                  {room.description}
                </Text>
              ) : null}
            </Box>
            <Group gap="xs">
              <Text c="dimmed">{elapsed}</Text>
              <ActionIcon
                color="indigo"
                variant="subtle"
                onClick={open}
                aria-label="Keyboard shortcuts"
              >
                <IconInfoCircle size={18} />
              </ActionIcon>
            </Group>
          </Group>

          <Group
            justify="space-between"
            align="center"
            mt="lg"
            wrap="wrap"
            gap="sm"
          >
            <Group gap="sm">
              {!stage_mode || on_stage ? (
                <ToggleMuteButton toggle={actions.toggle_mute} />
              ) : (
                <Button
                  radius="md"
                  variant="light"
                  color="indigo"
                  onClick={() => void actions.request_to_speak()}
                  loading={requesting}
                  disabled={requesting || !host_present}
                >
                  {requesting
                    ? "Request sent"
                    : host_present
                      ? "Request to speak"
                      : "Host away"}
                </Button>
              )}
              {stage_mode && on_stage && !is_host && (
                <Button
                  radius="md"
                  variant="subtle"
                  color="gray"
                  onClick={() => void actions.leave_stage()}
                >
                  Leave stage
                </Button>
              )}
            </Group>
            <Group gap="sm">
              <Button
                radius="md"
                variant="subtle"
                color="gray"
                leftSection={<IconShare size={14} />}
                onClick={() => clipboard.copy(window.location)}
              >
                {clipboard.copied ? "Copied" : "Share link"}
              </Button>
              {is_host && (
                <Button
                  radius="md"
                  variant="subtle"
                  color="red"
                  onClick={() => {
                    if (window.confirm("End this room for everyone?"))
                      void actions.end_room();
                  }}
                >
                  End room
                </Button>
              )}
              <Button
                radius="md"
                variant="subtle"
                color="red"
                onClick={actions.leave}
                disabled={leaving}
                loading={leaving}
                leftSection={<IconLogout size={16} />}
              >
                Leave room
              </Button>
            </Group>
          </Group>
        </Box>

        <Box
          style={{
            flex: 1,
            minHeight: 0,
            display: "flex",
            flexDirection: "column"
          }}
        >
          <ScrollArea
            style={{ flex: 1 }}
            type="auto"
            offsetScrollbars
            styles={{
              root: { flex: 1 },
              thumb: { backgroundColor: "var(--color-primary)" }
            }}
          >
            {stage_mode && is_host && pending_requests.length > 0 && (
              <Box px="lg" pt="md">
                <Text fw={500} c="dimmed" pb="xs">
                  Speaking requests
                </Text>
                <Stack gap="xs">
                  {pending_requests.map((request) => (
                    <Group
                      key={request.id}
                      justify="space-between"
                      gap="sm"
                      p="sm"
                      style={{
                        borderRadius: "var(--radius-app)",
                        border: "1px solid var(--color-shade)",
                        backgroundColor: "var(--color-surface)"
                      }}
                    >
                      <Text fw={500} size="sm" truncate>
                        {request.display_name}
                      </Text>
                      <Group gap="xs">
                        <ActionIcon
                          color="green"
                          variant="light"
                          aria-label={`Approve ${request.display_name}`}
                          onClick={() => void actions.respond(request.id, true)}
                        >
                          <IconCheck size={16} />
                        </ActionIcon>
                        <ActionIcon
                          color="red"
                          variant="light"
                          aria-label={`Decline ${request.display_name}`}
                          onClick={() =>
                            void actions.respond(request.id, false)
                          }
                        >
                          <IconX size={16} />
                        </ActionIcon>
                      </Group>
                    </Group>
                  ))}
                </Stack>
              </Box>
            )}

            {stage_mode ? (
              <>
                <Box px="lg" pt="md">
                  <Text fw={500} c="dimmed" pb="xs">
                    On stage
                  </Text>
                  <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }} spacing="sm">
                    {speakers.map((member) => (
                      <PeerBadge
                        key={member.user.id}
                        peer={member.user}
                        speaker={Boolean(active_speakers[member.user.id])}
                        me={member.me}
                        stage_role={member.role}
                        host={member.user.id === effective_host_id}
                        action={
                          is_host &&
                          !member.me &&
                          member.user.id !== effective_host_id ? (
                            <Button
                              size="xs"
                              radius="md"
                              variant="light"
                              color="red"
                              onClick={() =>
                                void actions.remove_from_stage(member.user.id)
                              }
                            >
                              Remove from stage
                            </Button>
                          ) : null
                        }
                      />
                    ))}
                  </SimpleGrid>
                </Box>

                <Box px="lg" pt="lg" pb="md">
                  <Text fw={500} c="dimmed" pb="xs">
                    Audience ({audience.length})
                  </Text>
                  {audience.length ? (
                    <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }} spacing="sm">
                      {audience.map((member) => (
                        <PeerBadge
                          key={member.user.id}
                          peer={member.user}
                          speaker={false}
                          me={member.me}
                          stage_role={member.role}
                          host={false}
                          action={
                            is_host && !member.me ? (
                              <Button
                                size="xs"
                                radius="md"
                                variant="light"
                                color="indigo"
                                onClick={() =>
                                  void actions.invite(member.user.id)
                                }
                              >
                                Invite to speak
                              </Button>
                            ) : null
                          }
                        />
                      ))}
                    </SimpleGrid>
                  ) : (
                    <Text size="sm" c="dimmed">
                      No one is in the audience.
                    </Text>
                  )}
                </Box>
              </>
            ) : (
              <Box px="lg" pt="md" pb="md">
                <Text fw={500} c="dimmed" pb="xs">
                  In this room
                </Text>
                <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }} spacing="sm">
                  {members.map((member) => (
                    <PeerBadge
                      key={member.user.id}
                      peer={member.user}
                      speaker={Boolean(active_speakers[member.user.id])}
                      me={member.me}
                      host={member.user.id === effective_host_id}
                    />
                  ))}
                </SimpleGrid>
              </Box>
            )}
          </ScrollArea>
        </Box>
      </Box>

      <Modal
        opened={opened}
        onClose={close}
        title={
          <Text fw={600} size="lg">
            Keyboard shortcuts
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
        <Stack gap="sm">
          <KeyboardShortcut shortcut="m" label="Mute / unmute" />
          <KeyboardShortcut shortcut="s" label="Share room link" />
          <KeyboardShortcut shortcut="l" label="Leave room" />
          <KeyboardShortcut shortcut="c" label="Focus chat" />
        </Stack>
      </Modal>
    </>
  );
};
