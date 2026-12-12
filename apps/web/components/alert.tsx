import {
  Center,
  Container,
  Group,
  Paper,
  Stack,
  Text,
  useMantineTheme
} from "@mantine/core";
import {
  IconAlertCircle,
  IconAlertTriangle,
  IconCircleCheck,
  IconInfoCircle
} from "@tabler/icons-react";
import type { AxiosError } from "axios";
import type { CSSProperties } from "react";
import type { ApiError, EventError } from "types";
import { parse_api_error } from "../utils/error";
import { Layout } from "./layout";

interface AlertProps {
  type: "success" | "error" | "warning" | "info";
  message: AxiosError<ApiError> | string | string[] | EventError;
  wrap?: boolean;
  style?: CSSProperties;
}

const icons = {
  warning: IconAlertTriangle,
  success: IconCircleCheck,
  info: IconInfoCircle,
  error: IconAlertCircle
};

const colors: Record<AlertProps["type"], string> = {
  warning: "yellow",
  success: "green",
  info: "indigo",
  error: "red"
};

export const Alert = ({ type, message, wrap, style }: AlertProps) => {
  const theme = useMantineTheme();

  const Icon = icons[type];
  const color = colors[type];

  const component = (
    <Container size="lg" my={wrap ? 20 : undefined} style={style}>
      <Center>
        <Paper
          shadow="var(--shadow-card)"
          p="lg"
          radius="var(--radius-card)"
          style={{
            backgroundColor: "var(--color-elevated)",
            border: "1px solid var(--color-shade)"
          }}
        >
          <Group gap={20} align="center">
            <Icon
              size={24}
              strokeWidth={2}
              style={{
                color: theme.colors[color]!.at(6)
              }}
            />

            {Array.isArray(message) ? (
              <Stack gap={5}>
                {message.map((m) => (
                  <Text key={m} fw={500} size="lg" c={color}>
                    {m}
                  </Text>
                ))}
              </Stack>
            ) : typeof message === "string" ? (
              <Text fw={500} size="lg" c={color}>
                {message}
              </Text>
            ) : (
              <Stack gap={5}>
                {("errors" in message
                  ? message.errors.map((m) => m.message)
                  : parse_api_error(message).errors.map(
                      (error) => error.message
                    )
                ).map((m) => (
                  <Text key={m} fw={500} size="lg" c={color}>
                    {m}
                  </Text>
                ))}
              </Stack>
            )}
          </Group>
        </Paper>
      </Center>
    </Container>
  );

  return wrap ? <Layout>{component}</Layout> : component;
};
