import { Box, Button, Container, Group, Text, ThemeIcon } from "@mantine/core";
import { IconMicrophone } from "@tabler/icons-react";
import Link from "next/link";
import { ThemeToggle } from "./theme-toggle";

export const Header = () => {
  return (
    <Box
      component="header"
      py="md"
      style={{
        borderBottom: "1px solid var(--color-shade)",
        position: "sticky",
        top: 0,
        zIndex: 10,
        backgroundColor: "var(--color-background)"
      }}
    >
      <Container size="lg">
        <Group justify="space-between" align="center">
          <Link href="/" style={{ textDecoration: "none", color: "inherit" }}>
            <Group gap="xs">
              <ThemeIcon variant="transparent">
                <IconMicrophone />
              </ThemeIcon>
              <Text size="xl" fw={700}>
                DropTalk
              </Text>
            </Group>
          </Link>
          <Group gap="xs">
            <ThemeToggle />
            <Button
              component={Link}
              href="/app"
              variant="filled"
              color="indigo"
              size="sm"
              radius="md"
            >
              Open app
            </Button>
          </Group>
        </Group>
      </Container>
    </Box>
  );
};
