import { Box, Group, Text, useComputedColorScheme } from "@mantine/core";
import { format } from "date-fns";
import type { ChatMessage } from "types";
import { TextHyperlink } from "../../../components/text-hyperlink";
import { useSettingsStore } from "../../../store/settings";

interface Props {
  message: ChatMessage;
}

export const ChatMessageCard = ({ message }: Props) => {
  const timestamp = useSettingsStore((state) => state.message_timestamp);
  const colorScheme = useComputedColorScheme("light");

  return (
    <Group align="center" justify="center" px="md">
      <Box
        style={{
          wordBreak: "break-all",
          display: "block",
          overflow: "hidden",
          width: "100%"
        }}
      >
        {timestamp && (
          <span style={{ color: "inherit" }}>
            {format(message.created_at, "HH:mm")}{" "}
          </span>
        )}
        <Text
          c={chatcolor(message.creator._id, colorScheme)}
          style={{
            display: "inline"
          }}
        >
          {message.creator.display_name}
        </Text>
        <span style={{ color: "inherit" }}>: </span>
        <TextHyperlink style={{ display: "inline" }}>
          {message.content}
        </TextHyperlink>
      </Box>
    </Group>
  );

  // return (
  //   <Box
  //     px="md"
  //     py="xs"
  //     style={{
  //       borderBottom: "1px solid var(--color-shade)"
  //     }}
  //   >
  //     <Box style={{ wordBreak: "break-word" }}>
  //       {timestamp && (
  //         <Text component="span" size="xs" c="dimmed" mr="xs">
  //           {format(message.created_at, "HH:mm")}
  //         </Text>
  //       )}
  //       <Text
  //         component="span"
  //         size="sm"
  //         fw={600}
  //         style={{ color: chatcolor(message.creator._id) }}
  //       >
  //         {message.creator.display_name}
  //       </Text>
  //       <Text component="span" size="sm" c="dimmed">
  //         {" "}
  //       </Text>
  //       <TextHyperlink size="sm" c="white">
  //         {message.content}
  //       </TextHyperlink>
  //     </Box>
  //   </Box>
  // );
};

function chatcolor(str: string, colorScheme: "light" | "dark"): string {
  let sum = 0;

  for (let x = 0; x < str.length; x++) sum += x * str.charCodeAt(x);

  const palette = colorScheme === "light" ? lightColors : darkColors;
  return palette[sum % palette.length]!;
}

const darkColors = [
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

const lightColors = [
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
