import {
  Box,
  Button,
  Checkbox,
  Stack,
  Text,
  TextInput,
  ThemeIcon,
  Title
} from "@mantine/core";
import { IconUserCircle } from "@tabler/icons-react";
import { useRouter } from "next/router";
import { useState } from "react";
import { Layout } from "../../components/layout";
import { useUserStore } from "../../store/user";
import type { PageComponent } from "../../types";
import { DISPLAY_NAME_MAX_LENGTH } from "../../utils/constants";
import {
  generate_display_name,
  validate_display_name
} from "../../utils/display-name";

const AppEntryPage: PageComponent = () => {
  const router = useRouter();
  const [name, set_name] = useState(generate_display_name());
  const [remember, set_remember] = useState(false);
  const load = useUserStore((state) => state.load);

  return (
    <Layout title="DropTalk">
      <Box
        style={{
          maxWidth: 420,
          width: "100%",
          margin: "0 auto",
          paddingTop: "clamp(2rem, 8vh, 4rem)"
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
                color="indigo"
                variant="light"
                style={{ margin: "0 auto" }}
              >
                <IconUserCircle size={32} />
              </ThemeIcon>
              <Title
                order={2}
                fw={700}
                mt="md"
                style={{ letterSpacing: "-0.02em" }}
              >
                Welcome back
              </Title>
              <Text c="dimmed" mt="xs">
                Enter your display name to continue to the app
              </Text>
            </Box>

            <form
              onSubmit={(event) => {
                event.preventDefault();
                const display_name = name.trim();

                if (!validate_display_name(display_name)) return;

                load(display_name, remember);
                router.push("/app/rooms");
              }}
            >
              <Stack gap="md">
                <TextInput
                  placeholder="Display name"
                  label={<Text component="span">Display name</Text>}
                  required
                  value={name}
                  onChange={(e) => set_name(e.currentTarget.value)}
                  size="md"
                  radius="md"
                  autoFocus
                  maxLength={DISPLAY_NAME_MAX_LENGTH}
                />
                <Checkbox
                  label={
                    <Text component="span">Remember me on this browser</Text>
                  }
                  size="sm"
                  checked={remember}
                  onChange={(e) => set_remember(e.currentTarget.checked)}
                />
                <Button
                  type="submit"
                  size="md"
                  radius="md"
                  fullWidth
                  disabled={!name.trim()}
                >
                  Continue
                </Button>
              </Stack>
            </form>
          </Stack>
        </Box>
      </Box>
    </Layout>
  );
};

AppEntryPage.authenticate = "not";

export default AppEntryPage;
