import { defineTheme } from "@astryxdesign/core/theme";
import { neutralTheme } from "@astryxdesign/theme-neutral";

/**
 * Tema do Magic Money: o neutral com o verde do app como único acento e
 * alvos de toque de celular (44px+). Compile com `npm run theme` depois de editar.
 */
export const magicTheme = defineTheme({
  name: "magic",
  extends: neutralTheme,

  typography: {
    scale: { base: 16, ratio: 1.2 },
    body: {
      family: "var(--font-figtree)",
      fallbacks: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
    },
    heading: {
      family: "var(--font-figtree)",
      fallbacks: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
      weights: { 1: "bold", 2: "bold", 3: "bold", 4: "bold" },
    },
  },

  tokens: {
    "--color-background-body": ["#f5f2ec", "#121714"],
    "--color-background-surface": ["#fffdf9", "#1a211d"],
    "--color-background-card": ["#fffdf9", "#1a211d"],
    "--color-background-muted": ["#ebe7de", "#242d28"],
    "--color-text-primary": ["#1d2823", "#e8efe9"],
    "--color-text-secondary": ["#6b766f", "#92a098"],

    "--color-accent": ["#1f6f54", "#4cb48a"],
    "--color-accent-muted": ["#dcefe3", "#1d3a2c"],
    "--color-text-accent": ["#17613f", "#7fd3a8"],
    "--color-icon-accent": ["#1f6f54", "#4cb48a"],
    "--color-on-accent": ["#ffffff", "#0d1612"],
  },

  components: {
    button: {
      base: { borderRadius: "9999px", fontWeight: "600" },
      "size:md": { height: "44px" },
      "size:lg": { height: "52px", fontSize: "1rem" },
    },
    card: { base: { borderRadius: "20px" } },
    "text-input": {
      "size:lg": { height: "52px", borderRadius: "14px" },
      base: { borderRadius: "12px" },
    },
    selector: { base: { borderRadius: "12px" } },
    "date-input": { base: { borderRadius: "12px" } },
  },
});
