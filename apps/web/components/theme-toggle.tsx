import { ActionIcon, Tooltip, useMantineColorScheme } from "@mantine/core";
import { IconDeviceDesktop, IconMoon, IconSun } from "@tabler/icons-react";

const modes = ["light", "dark", "auto"] as const;

const labels: Record<(typeof modes)[number], string> = {
  light: "Light",
  dark: "Dark",
  auto: "System"
};

const icons = {
  light: IconSun,
  dark: IconMoon,
  auto: IconDeviceDesktop
} as const;

export const ThemeToggle = () => {
  const { colorScheme, setColorScheme } = useMantineColorScheme();
  const current = modes.includes(colorScheme as (typeof modes)[number])
    ? (colorScheme as (typeof modes)[number])
    : "auto";
  const next = modes[(modes.indexOf(current) + 1) % modes.length]!;
  const Icon = icons[current];

  return (
    <Tooltip label={`Theme: ${labels[current]}`} withArrow>
      <ActionIcon
        variant="subtle"
        color="gray"
        size="lg"
        radius="md"
        aria-label={`Theme: ${labels[current]}. Switch to ${labels[next]}`}
        onClick={() => setColorScheme(next)}
      >
        <Icon size={18} />
      </ActionIcon>
    </Tooltip>
  );
};
