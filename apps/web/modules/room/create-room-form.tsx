import {
  Box,
  Button,
  Checkbox,
  Group,
  PasswordInput,
  SegmentedControl,
  Stack,
  Text,
  TextInput,
  Title
} from "@mantine/core";
import { useRouter } from "next/router";
import { useState } from "react";
import { toast } from "react-toastify";
import type { RoomMode } from "types";
import { useUpdateSocketQuery } from "../../hooks/use-update-socket-query";
import { useSettingsStore } from "../../store/settings";
import { set_host_key } from "../../utils/host-key";
import { request } from "../../utils/request";
import { useSocket } from "../socket/socket-provider";

interface Props {
  on_cancel: () => void;
}

export const CreateRoomForm = ({ on_cancel }: Props) => {
  const { socket } = useSocket();
  const router = useRouter();
  const [creating, set_creating] = useState(false);
  const auto_join = useSettingsStore((state) => state.auto_join_room);
  const update = useUpdateSocketQuery();
  const [form, set_form] = useState({
    name: "",
    description: "",
    private: false,
    require_password: false,
    password: "",
    mode: "open" as RoomMode
  });

  const on_change = (event: React.ChangeEvent<HTMLInputElement>) => {
    set_form((prev) => ({
      ...prev,
      [event.target.name]: ["private", "require_password"].includes(
        event.target.name
      )
        ? event.target.checked
        : event.target.value
    }));
  };

  const on_submit = async (event: React.ChangeEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!socket) return toast.error("Web server is down");

    const password = form.password.trim();

    if (form.require_password && (password.length < 5 || password.length > 128))
      return toast.error("Password must be between 5 and 128 characters.");

    set_creating(true);

    try {
      const { room, host_key } = await request({
        socket,
        event: "create room",
        payload: {
          name: form.name,
          description: form.description,
          password: form.require_password ? password : undefined,
          visibility: form.private ? "private" : "public",
          mode: form.mode
        }
      });
      set_host_key(room.id, host_key);
      on_cancel();
      update("rooms", (draft) => {
        draft.rooms.unshift(room);
      });

      await router[
        auto_join || room.visibility === "private" ? "push" : "prefetch"
      ](`/app/rooms/${room.id}`);
    } catch (e) {
      void e;
    } finally {
      set_creating(false);
    }
  };

  return (
    <form onSubmit={on_submit}>
      <Text c="dimmed" mb="lg">
        Rooms are deleted when everyone leaves.
      </Text>

      <Stack gap="lg">
        <Box>
          <Stack gap="sm">
            <TextInput
              name="name"
              label={<Text component="span">Room name</Text>}
              placeholder="e.g. Team standup"
              required
              data-autofocus
              autoComplete="off"
              radius="md"
              size="sm"
              onChange={on_change}
            />
            <TextInput
              name="description"
              label={<Text component="span">Description (optional)</Text>}
              placeholder="What's this room for?"
              autoComplete="off"
              radius="md"
              size="sm"
              onChange={on_change}
            />
          </Stack>
        </Box>

        <Box>
          <Title order={4} mb="sm">
            Mode
          </Title>
          <SegmentedControl
            fullWidth
            value={form.mode}
            onChange={(value) =>
              set_form((prev) => ({ ...prev, mode: value as RoomMode }))
            }
            data={[
              { label: "Open mic", value: "open" },
              { label: "Stage", value: "stage" }
            ]}
          />
          <Text size="xs" c="dimmed" mt="xs">
            {form.mode === "open"
              ? "Everyone who joins can speak."
              : "Joiners listen until you approve their request to speak."}
          </Text>
        </Box>

        <Box>
          <Title order={4} mb="sm">
            Privacy
          </Title>
          <Stack gap="xs">
            <Checkbox
              name="private"
              label={<Text component="span">Private room</Text>}
              size="sm"
              onChange={on_change}
            />
            <Checkbox
              name="require_password"
              label={<Text component="span">Require password to join</Text>}
              size="sm"
              onChange={on_change}
            />
            {form.require_password && (
              <PasswordInput
                name="password"
                placeholder="Password"
                required={form.require_password}
                minLength={5}
                maxLength={128}
                autoComplete="new-password"
                description="At least 5 characters"
                radius="md"
                size="sm"
                onChange={on_change}
              />
            )}
          </Stack>
        </Box>

        <Group justify="flex-end" gap="sm" mt="md">
          <Button variant="subtle" color="gray" radius="md" onClick={on_cancel}>
            Cancel
          </Button>
          <Button
            type="submit"
            loading={creating}
            disabled={creating || !form.name.trim()}
            radius="md"
          >
            Create room
          </Button>
        </Group>
      </Stack>
    </form>
  );
};
