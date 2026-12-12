import { Box, Burger, Drawer, Group, Text, ThemeIcon } from "@mantine/core";
import { useDisclosure, useMediaQuery } from "@mantine/hooks";
import { IconMicrophone } from "@tabler/icons-react";
import Head from "next/head";
import Link from "next/link";
import type { PropsWithChildren } from "react";
import { useRoomStore } from "../store/room";
import { AppSidebar } from "./app-sidebar";

interface Props {
  title?: string;
}

export const Layout = ({ children, title }: PropsWithChildren<Props>) => {
  const [opened, { toggle, close }] = useDisclosure(false);
  const is_mobile = useMediaQuery("(max-width: 768px)", true, {
    getInitialValueInEffect: false
  });
  const room_state = useRoomStore((state) => state.state);
  const in_room = room_state === "connected";

  return (
    <>
      {title ? (
        <Head>
          <title>{title}</title>
        </Head>
      ) : null}

      <Group gap={0} style={{ height: "100vh", overflow: "hidden" }}>
        {is_mobile ? (
          <Drawer
            opened={opened}
            onClose={close}
            size="75%"
            padding={0}
            withCloseButton={false}
            styles={{
              content: {
                backgroundColor: "var(--color-surface)",
                display: "flex",
                flexDirection: "column"
              },
              body: {
                flex: 1,
                padding: 0,
                display: "flex",
                flexDirection: "column"
              }
            }}
          >
            <AppSidebar />
          </Drawer>
        ) : (
          <AppSidebar />
        )}

        <Box
          style={{
            flex: 1,
            height: "100%",
            display: "flex",
            flexDirection: "column",
            backgroundColor: "var(--color-background)",
            overflow: "hidden"
          }}
        >
          {is_mobile && (
            <Box
              p="md"
              style={{
                borderBottom: "1px solid var(--color-shade)",
                backgroundColor: "var(--color-surface)"
              }}
            >
              <Group>
                <Burger opened={opened} onClick={toggle} size="sm" />
                <Link
                  href="/app/rooms"
                  style={{
                    textDecoration: "none",
                    color: "inherit",
                    pointerEvents: in_room ? "none" : undefined
                  }}
                  aria-disabled={in_room}
                  tabIndex={in_room ? -1 : 0}
                >
                  <Group gap="xs">
                    <ThemeIcon variant="transparent">
                      <IconMicrophone />
                    </ThemeIcon>
                    <Text size="xl" fw={700}>
                      DropTalk
                    </Text>
                  </Group>
                </Link>
              </Group>
            </Box>
          )}

          <Box
            style={{
              flex: 1,
              overflow: "auto",
              scrollbarGutter: "stable",
              padding: is_mobile
                ? "var(--mantine-spacing-md)"
                : "var(--mantine-spacing-lg)"
            }}
          >
            {children}
          </Box>
        </Box>
      </Group>
    </>
  );
};
