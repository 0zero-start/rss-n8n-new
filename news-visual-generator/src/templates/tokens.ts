export const defaultTheme = {
  paper: "#ede8dd",
  paperMuted: "#d9d0c1",
  ink: "#171715",
  inkMuted: "#5e5a51",
  accent: "#ee4433",
  titleFont: '"Noto Serif SC", "Songti SC", serif',
  bodyFont: '"Noto Sans SC", "Microsoft YaHei", sans-serif'
} as const;

export type TemplateTheme = typeof defaultTheme;
