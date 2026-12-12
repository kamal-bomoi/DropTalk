/** biome-ignore-all lint/style/useNamingConvention: Mantine components */
import {
  type MantineThemeComponents,
  PasswordInput,
  TextInput,
  Title
} from "@mantine/core";

export const styles: MantineThemeComponents = {
  TextInput: TextInput.extend({
    styles(theme) {
      return {
        input: {
          ":focus": {
            borderColor: theme.colors.indigo[6]
          }
        },
        required: {
          color: theme.colors.red[6]
        }
      };
    }
  }),
  PasswordInput: PasswordInput.extend({
    styles(theme) {
      return {
        input: {
          ":focus": {
            borderColor: theme.colors.indigo[6]
          }
        },
        required: {
          color: theme.colors.red[6]
        }
      };
    }
  }),
  Title: Title.extend({
    defaultProps: {
      order: 2
    }
  })
};
