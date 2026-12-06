import { Paper, Text, ThemeIcon, UnstyledButton } from "@mantine/core";
import type { User } from "types";

interface Props {
  users: User[];
  active: number;
  onselect: (user: User) => void;
}

export const MentionMenu = ({ users, active, onselect }: Props) => (
  <Paper
    id="chat-mention-listbox"
    role="listbox"
    shadow="md"
    radius="md"
    style={{
      position: "absolute",
      bottom: "calc(100% + 8px)",
      left: 0,
      right: 0,
      zIndex: 30,
      maxHeight: 220,
      overflowY: "auto",
      padding: 4,
      backgroundColor: "var(--color-elevated)",
      border: "1px solid var(--color-shade)"
    }}
  >
    {users.map((user, index) => (
      <UnstyledButton
        key={user._id}
        id={`chat-mention-option-${index}`}
        role="option"
        aria-selected={index === active}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => onselect(user)}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          width: "100%",
          padding: "8px 10px",
          borderRadius: 8,
          backgroundColor:
            index === active ? "var(--color-primary-muted)" : "transparent"
        }}
      >
        <ThemeIcon size={24} radius="xl" variant="light" color="indigo">
          <Text size="xs" fw={700}>
            {user.display_name.slice(0, 1).toUpperCase()}
          </Text>
        </ThemeIcon>
        <Text size="sm" truncate style={{ minWidth: 0 }}>
          {user.display_name}
        </Text>
      </UnstyledButton>
    ))}
  </Paper>
);
