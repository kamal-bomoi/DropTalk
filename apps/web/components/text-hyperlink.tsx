import { Text, type TextProps } from "@mantine/core";
import type { User } from "types";

interface Props extends TextProps {
  children: string;
  mentions?: User[];
  me_id?: string;
}

interface Segment {
  offset: number;
  text: string;
  is_link: boolean;
}

type Token =
  | { kind: "text"; offset: number; text: string }
  | { kind: "link"; offset: number; text: string }
  | { kind: "mention"; offset: number; text: string; self: boolean };

const pattern =
  /(https?:\/\/(?:www\.)?[^\s]+|www\.[^\s]+|(?:[a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}(?:\/[^\s]*|\?[^\s]*)?)/g;

export const TextHyperlink = ({
  children,
  mentions = [],
  me_id,
  ...props
}: Props) => (
  <Text {...props}>
    {to_tokens(children, mentions, me_id).map((token) => {
      const key = `${token.kind}-${token.offset}`;

      if (token.kind === "link")
        return (
          <Text
            key={key}
            component="a"
            href={
              token.text.startsWith("http")
                ? token.text
                : `https://${token.text}`
            }
            c="indigo"
            size="sm"
            className="cursor-pointer hover-underline"
            target="_blank"
            rel="noopener noreferrer"
          >
            {token.text}
          </Text>
        );

      if (token.kind === "mention")
        return (
          <Text
            key={key}
            component="span"
            c="indigo"
            fw={600}
            lh={1.45}
            style={
              token.self
                ? {
                    backgroundColor: "var(--color-primary-muted)",
                    borderRadius: 4,
                    padding: "0 3px"
                  }
                : undefined
            }
          >
            {token.text}
          </Text>
        );

      return <span key={key}>{token.text}</span>;
    })}
  </Text>
);

function to_tokens(
  input: string,
  mentions: User[],
  me_id: string | undefined
): Token[] {
  const tokens: Token[] = [];

  for (const segment of to_segments(input)) {
    if (segment.is_link) {
      tokens.push({
        kind: "link",
        offset: segment.offset,
        text: segment.text
      });
      continue;
    }

    tokens.push(
      ...to_mention_segments(segment.text, segment.offset, mentions, me_id)
    );
  }

  return tokens;
}

function to_mention_segments(
  input: string,
  base_offset: number,
  mentions: User[],
  me_id: string | undefined
): Token[] {
  const users_by_name = new Map<string, string[]>();

  for (const mention of mentions) {
    const name = mention.display_name.trim();

    if (!name) continue;

    const key = name.toLowerCase();
    const existing = users_by_name.get(key);

    if (existing) existing.push(mention._id);
    else users_by_name.set(key, [mention._id]);
  }

  if (!users_by_name.size)
    return [{ kind: "text", offset: base_offset, text: input }];

  const names = Array.from(users_by_name.keys())
    .sort((a, b) => b.length - a.length)
    .map(escape_regex)
    .join("|");

  const mention_pattern = new RegExp(
    `(?<![A-Za-z0-9])@(${names})(?![A-Za-z0-9])`,
    "gi"
  );
  const tokens: Token[] = [];
  let last = 0;

  for (const match of input.matchAll(mention_pattern)) {
    const start = match.index ?? last;
    const text = match[0];
    const name = match[1]?.toLowerCase();
    const ids = name ? (users_by_name.get(name) ?? []) : [];

    if (start > last)
      tokens.push({
        kind: "text",
        offset: base_offset + last,
        text: input.slice(last, start)
      });

    tokens.push({
      kind: "mention",
      offset: base_offset + start,
      text,
      self: Boolean(me_id && ids.includes(me_id))
    });

    last = start + text.length;
  }

  if (last < input.length)
    tokens.push({
      kind: "text",
      offset: base_offset + last,
      text: input.slice(last)
    });

  return tokens;
}

function to_segments(input: string): Segment[] {
  const segments: Segment[] = [];
  let last = 0;

  for (const match of input.matchAll(pattern)) {
    const start = match.index;
    if (start > last)
      segments.push({
        offset: last,
        text: input.slice(last, start),
        is_link: false
      });

    segments.push({ offset: start, text: match[0], is_link: true });
    last = start + match[0].length;
  }

  if (last < input.length)
    segments.push({ offset: last, text: input.slice(last), is_link: false });

  return segments;
}

function escape_regex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
