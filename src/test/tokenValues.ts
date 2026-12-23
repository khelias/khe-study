/**
 * The token values src/index.css sets (ADR 0009). The token test checks the stylesheet against them,
 * and the theme catalog test measures the shop themes' grounds against them, so both read one copy.
 */
export const TOKENS = {
  paper: '#cfe3ea',
  surface: '#ffffff',
  sunken: '#edf4f1',
  ink: '#1b2b26',
  'ink-2': '#344641',
  muted: '#4a5b56',
  rule: '#dbe5e1',
  'rule-strong': '#a9bab4',
  study: '#1f5a45',
  sun: '#f6c343',
  ok: '#1d6a3c',
  bad: '#ae2219',
  star: '#875000',
  heart: '#b32738',
} as const;

/** Text colours that sit on a ground: headings need 7:1, the rest 4.5:1. */
export const HEADING_TEXT = 'ink';
export const SMALL_TEXT = ['ink-2', 'muted', 'ok', 'bad', 'star', 'heart'] as const;
