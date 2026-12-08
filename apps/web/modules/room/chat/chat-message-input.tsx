import { ActionIcon, Box, Group, Select, TextInput } from "@mantine/core";
import { useHotkeys } from "@mantine/hooks";
import { IconGhost, IconSend } from "@tabler/icons-react";
import type { KeyboardEvent } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "react-toastify";
import type { User } from "types";
import { useShallow } from "../../../hooks/use-shallow";
import { usePeerStore } from "../../../store/peer";
import { useRoomChatStore } from "../../../store/room-chat";
import { useRoomChatCompose } from "../../../store/room-chat-compose";
import { useUserStore } from "../../../store/user";
import { CHAT_TEXT_LIMIT } from "../../../utils/constants";
import { useSocket } from "../../socket/socket-provider";
import { MentionMenu } from "./mention-menu";

interface MentionState {
  query: string;
}

const mention_query_pattern = /(?:^|\s)@([A-Za-z0-9 ]*)$/;

export const ChatMessageInput = () => {
  const [content, setcontent] = useState("");
  const [mention, setmention] = useState<MentionState | null>(null);
  const [active, setactive] = useState(0);
  const { socket } = useSocket();
  const peers = usePeerStore((state) => state.peers);
  const user = useUserStore((state) => state.user);
  const {
    whisper,
    recipient_id: recipient,
    focus_token,
    toggle_whisper,
    stop_whisper,
    set_recipient,
    reply_to
  } = useRoomChatCompose(
    useShallow((state) => ({
      whisper: state.whisper,
      recipient_id: state.recipient_id,
      focus_token: state.focus_token,
      toggle_whisper: state.toggle_whisper,
      stop_whisper: state.stop_whisper,
      set_recipient: state.set_recipient,
      reply_to: state.reply_to
    }))
  );
  const ref = useRef<HTMLInputElement>(null);

  const reply_last = () => {
    if (whisper || !user) return;

    const messages = useRoomChatStore.getState().messages;

    for (let index = messages.length - 1; index >= 0; index--) {
      const message = messages[index];

      if (!message || message.creator._id === user._id) continue;
      if (!message.whisper_to?.some((recipient) => recipient._id === user._id))
        continue;
      if (!peers[message.creator._id]) continue;

      reply_to(message.creator._id);
      return;
    }
  };

  useHotkeys([
    ["c", () => ref.current?.focus()],
    ["r", reply_last]
  ]);

  useEffect(() => {
    if (!focus_token) return;

    ref.current?.focus();
  }, [focus_token]);

  const participants = useMemo(
    () =>
      Object.values(peers)
        .filter((peer) => peer._id !== user?._id)
        .sort((a, b) => a.display_name.localeCompare(b.display_name)),
    [peers, user]
  );

  // Leave whisper mode when the selected recipient leaves the room.
  useEffect(() => {
    if (!recipient) return;

    if (!participants.some((participant) => participant._id === recipient))
      stop_whisper();
  }, [participants, recipient, stop_whisper]);

  const matches = useMemo(() => {
    if (!mention) return [];

    const query = mention.query.toLowerCase();
    return participants.filter((peer) =>
      peer.display_name.toLowerCase().startsWith(query)
    );
  }, [participants, mention]);

  const open = Boolean(mention) && matches.length > 0;
  const active_index = matches.length ? active % matches.length : 0;
  const recipient_name = participants.find(
    (participant) => participant._id === recipient
  )?.display_name;

  const update_mention = (value: string, caret: number) => {
    const before = value.slice(0, caret);
    const match = before.match(mention_query_pattern);

    if (!match) return setmention(null);

    setmention({
      query: match[1] ?? ""
    });
    setactive(0);
  };

  const select = (participant: User) => {
    const input = ref.current;
    const value = input?.value ?? content;
    const caret = input?.selectionStart ?? value.length;
    const before = value.slice(0, caret);
    const match = before.match(mention_query_pattern);

    if (!match) {
      setmention(null);
      return;
    }

    const start = before.lastIndexOf("@");
    const inserted = `@${participant.display_name} `;
    const next = value.slice(0, start) + inserted + value.slice(caret);
    const result = next.slice(0, CHAT_TEXT_LIMIT);

    setcontent(result);
    setmention(null);
    setactive(0);

    const next_caret = Math.min(start + inserted.length, result.length);

    requestAnimationFrame(() => {
      ref.current?.focus();
      ref.current?.setSelectionRange(next_caret, next_caret);
    });
  };

  const send = () => {
    if (!socket) return toast.error("Web server is down");

    if (!content.trim()) return;

    if (whisper && !recipient)
      return toast.error("Select someone to whisper to.");

    socket.emit(
      "chat message",
      whisper && recipient ? { content, whisper_to: [recipient] } : { content }
    );

    setcontent("");
    setmention(null);
  };

  const onkeydown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (open) {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        setactive((current) => (current + 1) % matches.length);
        return;
      }

      if (event.key === "ArrowUp") {
        event.preventDefault();
        setactive((current) => (current - 1 + matches.length) % matches.length);
        return;
      }

      if (event.key === "Enter" || event.key === "Tab") {
        event.preventDefault();
        const participant = matches[active_index];

        if (participant) select(participant);

        return;
      }

      if (event.key === "Escape") {
        event.preventDefault();
        setmention(null);
        return;
      }
    }

    if (event.key === "Escape" && whisper) {
      event.preventDefault();
      stop_whisper();
      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();
      send();
    }
  };

  return (
    <Box style={{ position: "relative", width: "100%" }}>
      {open && (
        <MentionMenu users={matches} active={active_index} onselect={select} />
      )}

      {whisper && (
        <Group gap="xs" mb={6} wrap="nowrap" align="center">
          <IconGhost size={16} color="var(--mantine-color-grape-5)" />
          <Select
            aria-label="Whisper recipient"
            placeholder="Choose someone to whisper to"
            data={participants.map((participant) => ({
              value: participant._id,
              label: participant.display_name
            }))}
            value={recipient}
            onChange={set_recipient}
            searchable
            allowDeselect={false}
            nothingFoundMessage="No one here"
            size="xs"
            radius="md"
            comboboxProps={{ withinPortal: true }}
            style={{ flex: 1, minWidth: 0 }}
          />
        </Group>
      )}

      <TextInput
        ref={ref}
        placeholder={
          whisper
            ? recipient_name
              ? `Whisper to ${recipient_name}...`
              : "Choose someone to whisper to..."
            : "Type a message..."
        }
        variant="filled"
        radius="md"
        size="md"
        leftSectionPointerEvents="all"
        leftSection={
          <ActionIcon
            variant={whisper ? "filled" : "subtle"}
            color={whisper ? "grape" : "gray"}
            size="sm"
            radius="md"
            onClick={toggle_whisper}
            aria-label={whisper ? "Stop whispering" : "Whisper to someone"}
            aria-pressed={whisper}
            title={whisper ? "Stop whispering" : "Whisper to someone"}
          >
            <IconGhost size={16} />
          </ActionIcon>
        }
        rightSection={
          <ActionIcon
            variant="light"
            color="indigo"
            size="sm"
            radius="md"
            onClick={send}
            aria-label="Send"
          >
            <IconSend size={16} />
          </ActionIcon>
        }
        styles={{
          root: { width: "100%" },
          input: whisper
            ? {
                borderColor: "var(--mantine-color-grape-5)",
                borderWidth: 1,
                borderStyle: "solid"
              }
            : undefined
        }}
        value={content}
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={open ? "chat-mention-listbox" : undefined}
        aria-activedescendant={
          open ? `chat-mention-option-${active_index}` : undefined
        }
        onChange={(event) => {
          const value = event.currentTarget.value.slice(0, CHAT_TEXT_LIMIT);
          setcontent(value);
          update_mention(
            value,
            event.currentTarget.selectionStart ?? value.length
          );
        }}
        onKeyDown={onkeydown}
        onBlur={() => setmention(null)}
        autoComplete="off"
      />
    </Box>
  );
};
