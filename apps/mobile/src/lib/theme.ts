import { DefaultTheme, type Theme } from "expo-router";

// Navigation chrome, SVG strokes, and native controls cannot read CSS variables,
// so these mirror the tokens in src/global.css. Keep them in sync.
export const THEME = {
  background: "#FAF9F7",
  foreground: "#001F1F",
  card: "#FFFFFF",
  primary: "#046645",
  mint: "#CDFACE",
  destructive: "#B8252F",
  border: "#C4CCCC",
  mutedForeground: "#455252",
  subtle: "#6A7878",
} as const;

export const NAV_THEME: Theme = {
  ...DefaultTheme,
  colors: {
    background: THEME.background,
    border: THEME.border,
    card: THEME.card,
    notification: THEME.destructive,
    primary: THEME.primary,
    text: THEME.foreground,
  },
};
