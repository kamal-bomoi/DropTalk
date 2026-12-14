import {
  Button,
  Checkbox,
  Paper,
  Stack,
  Switch,
  Text,
  TextInput,
  Title
} from "@mantine/core";
import { useState } from "react";
import { toast } from "react-toastify";
import { Layout } from "../../components/layout";
import { PageContainer } from "../../components/page-container";
import { useShallow } from "../../hooks/use-shallow";
import { useSettingsStore } from "../../store/settings";
import { REMEMBER_ME_KEY, useUserStore } from "../../store/user";
import type { PageComponent } from "../../types";
import { DISPLAY_NAME_MAX_LENGTH } from "../../utils/constants";
import { validate_display_name } from "../../utils/display-name";
import { request } from "../../utils/request";
import { DefaultMicSelector } from "../audio/default-mic-selector";
import { useSocket } from "../socket/socket-provider";

export const SettingsPage: PageComponent = () => {
  const { update, user } = useUserStore(
    useShallow((state) => ({ user: state.user!, update: state.update }))
  );
  const [name, set_name] = useState(user.display_name);
  const { socket } = useSocket();
  const { auto_join, set_settings, timestamp, toasts_enabled } =
    useSettingsStore(
      useShallow((state) => ({
        auto_join: state.auto_join_room,
        timestamp: state.message_timestamp,
        toasts_enabled: state.toasts_enabled,
        set_settings: state.set
      }))
    );
  const [remember, set_remember] = useState(
    localStorage.getItem(REMEMBER_ME_KEY) === "true"
  );

  const on_submit = async () => {
    const new_display_name = name.trim();

    if (!socket) return toast.error("Web server is down");

    if (!validate_display_name(new_display_name)) return;

    const res = await request({
      socket,
      event: "update display name",
      payload: { new_display_name }
    });

    if (!res.ok) return;

    update(res.peer.display_name, remember);
    toast.success("Saved");
  };

  return (
    <Layout title="Settings | DropTalk">
      <PageContainer>
        <Title order={1} fw={700} mb="xl" style={{ letterSpacing: "-0.02em" }}>
          Settings
        </Title>

        <Stack gap="lg" maw={560}>
          <Paper
            p="xl"
            radius="var(--radius-card)"
            style={{
              backgroundColor: "var(--color-elevated)",
              border: "1px solid var(--color-shade)",
              boxShadow: "var(--shadow-card)"
            }}
          >
            <Title order={3} mb="md">
              Profile
            </Title>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                on_submit();
              }}
            >
              <Stack gap="md">
                <TextInput
                  label={<Text component="span">Display name</Text>}
                  placeholder="Your name"
                  required
                  value={name}
                  onChange={(e) => set_name(e.currentTarget.value)}
                  radius="md"
                  size="sm"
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
                <Button type="submit" size="sm" radius="md">
                  Save changes
                </Button>
              </Stack>
            </form>
          </Paper>

          <Paper
            p="xl"
            radius="var(--radius-card)"
            style={{
              backgroundColor: "var(--color-elevated)",
              border: "1px solid var(--color-shade)",
              boxShadow: "var(--shadow-card)"
            }}
          >
            <Title order={3} mb="md">
              Preferences
            </Title>
            <Stack gap="sm">
              <Switch
                label={
                  <Text component="span">
                    Automatically join room after creating it
                  </Text>
                }
                size="sm"
                checked={auto_join}
                onChange={(e) =>
                  set_settings({ auto_join_room: e.currentTarget.checked })
                }
              />
              <Switch
                label={<Text component="span">Show in-app notifications</Text>}
                description="Joins, speaking requests, and host or stage updates. Errors still appear."
                size="sm"
                checked={toasts_enabled}
                onChange={(e) => {
                  const checked = e.currentTarget.checked;

                  set_settings({ toasts_enabled: checked });

                  if (!checked) toast.dismiss();
                }}
              />
              <Switch
                label={
                  <Text component="span">Show timestamps on chat messages</Text>
                }
                size="sm"
                checked={timestamp}
                onChange={(e) =>
                  set_settings({ message_timestamp: e.currentTarget.checked })
                }
              />
            </Stack>
          </Paper>

          <Paper
            p="xl"
            radius="var(--radius-card)"
            style={{
              backgroundColor: "var(--color-elevated)",
              border: "1px solid var(--color-shade)",
              boxShadow: "var(--shadow-card)"
            }}
          >
            <Title order={3} mb="md">
              Audio
            </Title>
            <DefaultMicSelector />
          </Paper>
        </Stack>
      </PageContainer>
    </Layout>
  );
};

SettingsPage.authenticate = "yes";
