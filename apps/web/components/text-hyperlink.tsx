import { Text, type TextProps } from "@mantine/core";

interface Props extends TextProps {
  children: string;
}

const pattern =
  /(https?:\/\/(?:www\.)?[^\s]+|www\.[^\s]+|(?:[a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}(?:\/[^\s]*|\?[^\s]*)?)/g;

interface Segment {
  offset: number;
  text: string;
  is_link: boolean;
}

export const TextHyperlink = ({ children, ...props }: Props) => (
  <Text {...props}>
    {to_segments(children).map(({ offset, text, is_link }) =>
      is_link ? (
        <Text
          key={offset}
          component="a"
          href={text.startsWith("http") ? text : `https://${text}`}
          c="indigo"
          size="sm"
          className="cursor-pointer hover-underline"
          target="_blank"
          rel="noopener noreferrer"
        >
          {text}
        </Text>
      ) : (
        <span key={offset}>{text}</span>
      )
    )}
  </Text>
);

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
