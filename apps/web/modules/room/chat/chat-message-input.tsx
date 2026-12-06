import { ActionIcon, Box, TextInput } from "@mantine/core";
import { useHotkeys } from "@mantine/hooks";
import { IconSend } from "@tabler/icons-react";
import type { KeyboardEvent } from "react";
import { useMemo, useRef, useState } from "react";
import { toast } from "react-toastify";
import type { User } from "types";
import { usePeerStore } from "../../../store/peer";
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
  const ref = useRef<HTMLInputElement>(null);

  useHotkeys([["c", () => ref.current?.focus()]]);

  const participants = useMemo(
    () =>
      Object.values(peers)
        .filter((peer) => peer._id !== user?._id)
        .sort((a, b) => a.display_name.localeCompare(b.display_name)),
    [peers, user]
  );

  const matches = useMemo(() => {
    if (!mention) return [];

    const query = mention.query.toLowerCase();
    return participants.filter((peer) =>
      peer.display_name.toLowerCase().startsWith(query)
    );
  }, [participants, mention]);

  const open = Boolean(mention) && matches.length > 0;
  const active_index = matches.length ? active % matches.length : 0;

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

    socket.emit("chat message", { content });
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

      <TextInput
        ref={ref}
        placeholder="Type a message..."
        variant="filled"
        radius="md"
        size="md"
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
        styles={{ root: { width: "100%" } }}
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
