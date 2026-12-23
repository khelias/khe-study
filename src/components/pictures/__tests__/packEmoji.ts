/** Every emoji written in each curriculum pack's file, so a word added without a picture fails a test. */
const SOURCES = import.meta.glob<string>('../../../curriculum/packs/**/*.ts', {
  eager: true,
  query: '?raw',
  import: 'default',
});

const EMOJI = /\p{Extended_Pictographic}\uFE0F?(?:\u200D\p{Extended_Pictographic}\uFE0F?)*/gu;
/** Plain signs the geometry pack writes as text. */
const SIGNS = new Set(['↔']);

export const VOCABULARY_PACKS: Record<string, string[]> = Object.fromEntries(
  Object.entries(SOURCES)
    .map(([path, source]): [string, string[]] => [
      path.split('/packs/')[1] ?? path,
      [...new Set(source.match(EMOJI) ?? [])].filter((one) => !SIGNS.has(one)),
    ])
    .filter(([, emoji]) => emoji.length > 0),
);
