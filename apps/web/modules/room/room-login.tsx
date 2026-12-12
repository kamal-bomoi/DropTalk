import {
  Box,
  Button,
  PasswordInput,
  Stack,
  Text,
  ThemeIcon,
  Title
} from "@mantine/core";
import { IconLock } from "@tabler/icons-react";
import { useState } from "react";
import { toast } from "react-toastify";
import type { Room } from "types";
import { Layout } from "../../components/layout";
import { request } from "../../utils/request";
import { useSocket } from "../socket/socket-provider";

interface Props {
  room: Room;
  on_ok: (ok: boolean) => void;
}

export const RoomLogin = ({ room, on_ok }: Props) => {
  const { socket } = useSocket();
  const [password, set_password] = useState("");
  const [oking, set_oking] = useState(false);

  return (
    <Layout>
      <Box
        style={{
          maxWidth: 400,
          margin: "0 auto",
          paddingTop: "clamp(3rem, 12vh, 6rem)"
        }}
      >
        <Box
          p="xl"
          style={{
            borderRadius: "var(--radius-card)",
            backgroundColor: "var(--color-elevated)",
            border: "1px solid var(--color-shade)",
            boxShadow: "var(--shadow-card)"
          }}
        >
          <Stack gap="xl">
            <Box ta="center">
              <ThemeIcon
                size={56}
                radius="xl"
                color="yellow"
                variant="light"
                style={{ margin: "0 auto" }}
              >
                <IconLock size={28} />
              </ThemeIcon>
              <Title order={3} fw={700} mt="md">
                This room is protected
              </Title>
              <Text size="sm" c="dimmed" mt="xs">
                Enter the password to join
              </Text>
            </Box>

            <form
              onSubmit={async (event) => {
                event.preventDefault();
                if (!socket) return toast.error("Web server is down");
                set_oking(true);
                try {
                  const { ok } = await request({
                    socket,
                    event: "room login",
                    payload: { room_id: room.id, password }
                  });
                  on_ok(ok);
                } catch (e) {
                  void e;
                } finally {
                  set_oking(false);
                }
              }}
            >
              <Stack gap="md">
                <PasswordInput
                  label={<Text component="span">Password</Text>}
                  placeholder="Enter password"
                  required
                  autoFocus
                  autoComplete="current-password"
                  maxLength={128}
                  value={password}
                  onChange={(e) => set_password(e.currentTarget.value)}
                  size="md"
                  radius="md"
                />
                <Button
                  type="submit"
                  size="md"
                  radius="md"
                  fullWidth
                  loading={oking}
                  disabled={oking}
                >
                  Join room
                </Button>
              </Stack>
            </form>
          </Stack>
        </Box>
      </Box>
    </Layout>
  );
};
