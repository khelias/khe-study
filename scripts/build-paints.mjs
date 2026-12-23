// Writes src/games/paints.css: Tailwind's palette with each hue moved to a paint of the lit world and
// its lightness kept, so contrast stays (ADR 0009). Run `node scripts/build-paints.mjs` after changing PAINTS.
import { readFileSync, writeFileSync } from 'node:fs';

/** Family: the hue it moves to, and how much of its chroma stays. */
const PAINTS = {
  red: [22, 0.8],
  orange: [58, 0.8],
  amber: [82, 0.85],
  yellow: [88, 0.85],
  lime: [122, 0.65],
  green: [146, 0.6],
  emerald: [156, 0.6],
  teal: [166, 0.6],
  cyan: [222, 0.65],
  sky: [232, 0.65],
  blue: [240, 0.62],
  indigo: [250, 0.5],
  violet: [318, 0.4],
  purple: [330, 0.42],
  fuchsia: [345, 0.45],
  pink: [12, 0.7],
  rose: [18, 0.75],
  // The greys take the ink's green.
  slate: [168, 0.4],
  gray: [168, 0.4],
  zinc: [168, 0.4],
  stone: [168, 0.4],
};

const theme = readFileSync('node_modules/tailwindcss/theme.css', 'utf8');
const lines = [];
for (const [, family, shade, l, c] of theme.matchAll(
  /--color-(\w+)-(\d+): oklch\(([\d.]+%?) ([\d.]+) [\d.]+\);/g,
)) {
  const paint = PAINTS[family];
  if (!paint) continue;
  const [hue, keep] = paint;
  const chroma = Number((Number(c) * keep).toFixed(3));
  lines.push(`  --color-${family}-${shade}: oklch(${l} ${chroma} ${hue});`);
}
writeFileSync(
  'src/games/paints.css',
  `/* Written by scripts/build-paints.mjs: the colours the games' own classes name, in the lit world's paints. */
@theme {
${lines.join('\n')}
}
`,
);
console.log(`${lines.length} colours`);
