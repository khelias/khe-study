/** Pictures only or pictures with words: what was chosen, else by age, with words when that is unknown. */
export const picturePairsVariant = (variant?: string, ageHint?: number | null): string =>
  variant ?? (ageHint != null && ageHint < 5 ? 'emoji_only' : 'emoji_word');
