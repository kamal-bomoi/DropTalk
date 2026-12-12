import { ActionIcon, Badge, Box, Drawer, Loader } from "@mantine/core";
import { useHotkeys, useMounted } from "@mantine/hooks";
import { IconMessage } from "@tabler/icons-react";
import { useRouter } from "next/router";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import type { Room } from "types";
import { AbsoluteCenter } from "../../components/absolute-center";
import { Alert } from "../../components/alert";
import { Layout } from "../../components/layout";
import { useActiveSpeaker } from "../../hooks/use-active-speaker";
import { useSmallLayout } from "../../hooks/use-small-layout";
import { useRoomStore } from "../../store/room";
import { useRoomChatDrawer } from "../../store/room-chat-drawer";
import type { PageComponent } from "../../types";
import { request } from "../../utils/request";
import { useSocket } from "../socket/socket-provider";
import { Chat } from "./chat/chat";
import { RoomError } from "./room-error";
import { RoomLogin } from "./room-login";
import { RoomPanel } from "./room-panel";
import { useRoom } from "./use-room";

interface Props {
  room: Room;
}

export const RoomPage: PageComponent<Props> = ({ room }) => {
  useActiveSpeaker();
  const mounted = useMounted();
  const { join, leave, toggle_mute } = useRoom(room);
  const room_state = useRoomStore((state) => state.state);
  const { socket, state } = useSocket();
  const [ok, set_ok] = useState(false);
  const called = useRef(false);
  const { replace, events } = useRouter();
  const matches = useSmallLayout();
  const { opened, open, close, unread } = useRoomChatDrawer();
  const left = useRef(false);

  const locked = room.status === "protected";
  const [checking, set_checking] = useState(locked);

  useEffect(() => {
    if (!locked || !socket || state !== "connected") return;

    let cancelled = false;

    set_checking(true);

    request({
      socket,
      event: "room access",
      payload: { room_id: room.id }
    })
      .then(({ granted }) => {
        if (!cancelled) set_ok(granted);
      })
      .catch(() => {
        if (!cancelled) set_ok(false);
      })
      .finally(() => {
        if (!cancelled) set_checking(false);
      });

    return () => {
      cancelled = true;
    };
  }, [locked, socket, state, room.id]);

  useEffect(() => {
    if (
      ((locked && ok) || !locked) &&
      state === "connected" &&
      !called.current
    ) {
      called.current = true;

      join();
    }
  }, [state, ok, locked, join]);

  useEffect(() => {
    if (room_state !== "closed") return;

    toast.error("Audio connection lost");
    replace("/app/rooms");
  }, [room_state, replace]);

  const safe_leave = useCallback(async () => {
    if (left.current) return;

    left.current = true;
    await leave();
  }, [leave]);

  const exit = useCallback(async () => {
    await safe_leave();
    await replace("/app/rooms");
  }, [safe_leave, replace]);

  useEffect(() => {
    const listener = async () => {
      await safe_leave();
    };

    events.on("routeChangeStart", listener);

    return () => {
      events.off("routeChangeStart", listener);
    };
  }, [events, safe_leave]);

  useHotkeys([["m", toggle_mute]]);

  if (!mounted) return null;

  if (state === "connecting")
    return (
      <AbsoluteCenter>
        <Loader size="lg" />
      </AbsoluteCenter>
    );

  if (state !== "connected")
    return (
      <Alert
        type="error"
        message="Connection failed. Try refreshing the page."
        wrap
      />
    );

  if (locked && checking)
    return (
      <AbsoluteCenter>
        <Loader size="lg" />
      </AbsoluteCenter>
    );

  if (locked && !ok) return <RoomLogin room={room} on_ok={set_ok} />;

  if (room_state === "error") return <RoomError />;

  if (room_state === "closed") return null;

  if (room_state === "connected")
    return (
      <Layout title={`${room.name} | DropTalk`}>
        <Box
          style={{
            display: "flex",
            gap: "var(--mantine-spacing-lg)",
            alignItems: "stretch",
            height: "calc(100vh - var(--mantine-spacing-xl) * 4)",
            width: "100%",
            overflow: "hidden"
          }}
        >
          <RoomPanel room={room} actions={{ leave: exit, toggle_mute }} />
          {matches ? (
            <>
              <Box
                style={{
                  position: "fixed",
                  bottom: 24,
                  right: 24,
                  zIndex: 50,
                  display: "inline-block"
                }}
              >
                <Box style={{ position: "relative", display: "inline-block" }}>
                  <ActionIcon
                    variant="light"
                    color="indigo"
                    size="lg"
                    radius="xl"
                    aria-label="Open chat"
                    onClick={open}
                    style={{ boxShadow: "var(--shadow-card)" }}
                  >
                    <IconMessage size={22} stroke={1.5} />
                  </ActionIcon>
                  {unread && (
                    <Badge
                      color="red"
                      size="xs"
                      circle
                      style={{ position: "absolute", top: -4, right: -4 }}
                    >
                      !
                    </Badge>
                  )}
                </Box>
              </Box>
              <Drawer
                opened={opened}
                onClose={close}
                size="100%"
                styles={{
                  content: { backgroundColor: "var(--color-background)" },
                  header: {
                    backgroundColor: "var(--color-surface)",
                    borderBottom: "1px solid var(--color-shade)"
                  },
                  body: { height: "90%" }
                }}
              >
                <Chat drawer />
              </Drawer>
            </>
          ) : (
            <Chat />
          )}
        </Box>
      </Layout>
    );

  return null;
};

RoomPage.authenticate = "yes";
