import { Box, Group, Stack, Text, ThemeIcon } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { IconMicrophone, IconSettings, IconUsers } from "@tabler/icons-react";
import Link from "next/link";
import { useRouter } from "next/router";
import { useRoomStore } from "../store/room";
import { useUserStore } from "../store/user";
import { ThemeToggle } from "./theme-toggle";

const nav_items = [
  { href: "/app/rooms", label: "Rooms", icon: IconUsers },
  { href: "/app/settings", label: "Settings", icon: IconSettings }
] as const;

export function AppSidebar() {
  const router = useRouter();
  const pathname = router.pathname;
  const user = useUserStore((state) => state.user);
  const room_state = useRoomStore((state) => state.state);
  const in_room = room_state === "connected";

  const matches = useMediaQuery("(max-width: 768px)", true, {
    getInitialValueInEffect: false
  });

  return (
    <Box
      component="aside"
      style={{
        width: matches ? "100%" : "var(--sidebar-width)",
        minWidth: matches ? "100%" : "var(--sidebar-width)",
        height: "100%",
        borderRight: "1px solid var(--color-shade)",
        backgroundColor: "var(--color-surface)",
        display: "flex",
        flexDirection: "column",
        flexShrink: 0
      }}
    >
      <Box p="md" style={{ borderBottom: "1px solid var(--color-shade)" }}>
        <Group justify="space-between" wrap="nowrap" gap="xs">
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
          <ThemeToggle />
        </Group>
      </Box>

      <Stack gap={4} p="sm" style={{ flex: 1 }}>
        {nav_items.map(({ href, label, icon: Icon }) => {
          const active = pathname === href;

          return (
            <Box
              key={href}
              component={Link}
              href={href}
              style={{
                pointerEvents: in_room ? "none" : undefined,
                borderRadius: "var(--radius-app)",
                padding: "10px 12px",
                textDecoration: "none",
                backgroundColor: active
                  ? "var(--color-primary-muted)"
                  : "transparent"
              }}
              onMouseEnter={(e) => {
                if (!in_room && !active) {
                  e.currentTarget.style.backgroundColor = "var(--color-shade)";
                }
              }}
              onMouseLeave={(e) => {
                if (!active)
                  e.currentTarget.style.backgroundColor = "transparent";
              }}
              aria-disabled={in_room}
              tabIndex={in_room ? -1 : 0}
            >
              <Group gap="sm">
                <ThemeIcon
                  size="md"
                  radius="md"
                  variant={active ? "light" : "subtle"}
                  color="indigo"
                >
                  <Icon size={18} />
                </ThemeIcon>
                <Text
                  size="sm"
                  fw={active ? 600 : 500}
                  c={active ? undefined : "dimmed"}
                >
                  {label}
                </Text>
              </Group>
            </Box>
          );
        })}
      </Stack>

      {!!user && (
        <Box p="md" style={{ borderTop: "1px solid var(--color-shade)" }}>
          <Box
            component="button"
            type="button"
            onClick={() => !in_room && router.push("/app/settings")}
            style={{
              width: "100%",
              border: "none",
              background: "none",
              borderRadius: "var(--radius-app)",
              padding: "10px 12px",
              textAlign: "left",
              pointerEvents: in_room ? "none" : undefined
            }}
            disabled={in_room}
          >
            <Group gap="sm">
              <ThemeIcon size="md" radius="xl" color="indigo" variant="light">
                <Text size="xs" fw={700}>
                  {user.display_name.slice(0, 1).toUpperCase()}
                </Text>
              </ThemeIcon>
              <Box style={{ minWidth: 0, flex: 1 }}>
                <Text size="xs" c="dimmed" truncate>
                  Signed in as
                </Text>
                <Text size="sm" fw={500} truncate>
                  {user.display_name}
                </Text>
              </Box>
            </Group>
          </Box>
        </Box>
      )}
    </Box>
  );
}
