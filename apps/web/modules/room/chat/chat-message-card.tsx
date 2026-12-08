import {
  Badge,
  Box,
  Group,
  Text,
  Tooltip,
  useComputedColorScheme
} from "@mantine/core";
import { IconArrowBackUp, IconGhost } from "@tabler/icons-react";
import { format } from "date-fns";
import type { ChatMessage } from "types";
import { TextHyperlink } from "../../../components/text-hyperlink";
import { usePeerStore } from "../../../store/peer";
import { useRoomChatCompose } from "../../../store/room-chat-compose";
import { useSettingsStore } from "../../../store/settings";
import { useUserStore } from "../../../store/user";

interface Props {
  message: ChatMessage;
}

export const ChatMessageCard = ({ message }: Props) => {
  const timestamp = useSettingsStore((state) => state.message_timestamp);
  const user = useUserStore((state) => state.user);
  const color_scheme = useComputedColorScheme("light");
  const reply_to = useRoomChatCompose((state) => state.reply_to);
  const creator_present = usePeerStore((state) =>
    Boolean(state.peers[message.creator._id])
  );
  const mentions = message.mentions ?? [];
  const mentioned = Boolean(
    user && mentions.some((mention) => mention._id === user._id)
  );
  const whisper_to = message.whisper_to ?? [];
  const whisper = whisper_to.length > 0;
  const whispered_by_me = Boolean(user && message.creator._id === user._id);
  const whispered_to_me = Boolean(
    user && whisper_to.some((recipient) => recipient._id === user._id)
  );
  const whisper_names = whisper_to
    .map((recipient) => recipient.display_name)
    .join(", ");
  const whisper_label =
    whispered_to_me && !whispered_by_me
      ? "whisper to you"
      : `to ${whisper_names}`;
  const can_reply = whispered_to_me && !whispered_by_me && creator_present;

  return (
    <Group align="center" justify="center" px="md">
      <Box
        style={{
          wordBreak: "break-all",
          display: "block",
          overflow: "hidden",
          width: "100%",
          padding: "2px 8px",
          lineHeight: 1.45,
          borderRadius: "var(--radius-app)",
          backgroundColor: whisper
            ? color_scheme === "dark"
              ? "rgba(162, 28, 175, 0.14)"
              : "rgba(162, 28, 175, 0.07)"
            : mentioned
              ? "var(--color-primary-muted)"
              : "transparent",
          borderLeft: `3px ${whisper ? "dashed" : "solid"} ${
            whisper
              ? "var(--mantine-color-grape-5)"
              : mentioned
                ? "var(--color-primary)"
                : "transparent"
          }`
        }}
      >
        {timestamp && (
          <span style={{ color: "inherit" }}>
            {format(message.created_at, "HH:mm")}{" "}
          </span>
        )}
        <Text
          c={
            message.creator.is_bot
              ? "grape"
              : chatcolor(message.creator._id, color_scheme)
          }
          style={{
            display: "inline",
            lineHeight: 1.45
          }}
        >
          {message.creator.display_name}
        </Text>
        {message.creator.is_bot && (
          <Badge
            component="span"
            size="xs"
            variant="light"
            color="grape"
            radius="sm"
            ml={4}
            style={{ verticalAlign: "middle" }}
          >
            BOT
          </Badge>
        )}
        {whisper && can_reply && (
          <Tooltip
            label={`Reply privately to ${message.creator.display_name}`}
            withArrow
          >
            <Badge
              component="button"
              type="button"
              onClick={() => reply_to(message.creator._id)}
              aria-label={`Reply privately to ${message.creator.display_name}`}
              size="xs"
              variant="light"
              color="grape"
              radius="sm"
              ml={4}
              leftSection={<IconGhost size={10} />}
              rightSection={<IconArrowBackUp size={10} />}
              className="cursor-pointer"
              style={{ verticalAlign: "middle" }}
            >
              {whisper_label}
            </Badge>
          </Tooltip>
        )}
        {whisper && !can_reply && (
          <Badge
            component="span"
            size="xs"
            variant="light"
            color="grape"
            radius="sm"
            ml={4}
            leftSection={<IconGhost size={10} />}
            style={{ verticalAlign: "middle" }}
          >
            {whisper_label}
          </Badge>
        )}
        <span style={{ color: "inherit" }}>: </span>
        <TextHyperlink
          mentions={mentions}
          me_id={user?._id}
          style={{ display: "inline", lineHeight: 1.45 }}
        >
          {message.content}
        </TextHyperlink>
      </Box>
    </Group>
  );
};

function chatcolor(str: string, colorScheme: "light" | "dark"): string {
  let sum = 0;

  for (let x = 0; x < str.length; x++) sum += x * str.charCodeAt(x);

  const palette = colorScheme === "light" ? light_colors : dark_colors;
  return palette[sum % palette.length]!;
}

const dark_colors = [
  "#FF4500",
  "#1E90FF",
  "#FFD700",
  "#32CD32",
  "#FF69B4",
  "#8A2BE2",
  "#00FF7F",
  "#DC143C",
  "#4682B4",
  "#9ACD32",
  "#FF7F50",
  "#008B8B",
  "#FFA500",
  "#9932CC",
  "#20B2AA",
  "#FF1493",
  "#00CED1",
  "#8B4513",
  "#5F9EA0",
  "#2E8B57",
  "#DAA520",
  "#4169E1",
  "#00FA9A",
  "#800080",
  "#FF6347"
];

const light_colors = [
  "#C2410C",
  "#1D4ED8",
  "#B45309",
  "#15803D",
  "#BE185D",
  "#6D28D9",
  "#047857",
  "#B91C1C",
  "#0369A1",
  "#4D7C0F",
  "#C2410C",
  "#0F766E",
  "#B45309",
  "#7E22CE",
  "#0F766E",
  "#BE123C",
  "#0E7490",
  "#78350F",
  "#475569",
  "#166534",
  "#A16207",
  "#1D4ED8",
  "#047857",
  "#6B21A8",
  "#C2410C"
];
