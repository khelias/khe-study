export const CAPITALS_TO = 4;

/**
 * The casing of the words a child builds: capitals in kindergarten (KASS), as a name is written
 * in grade 1 (Kass), then as in a book (kass).
 */
export function applyLetterCase(word: string, level: number): string {
  if (level <= CAPITALS_TO) return word.toUpperCase();
  if (level <= 8) return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
  return word.toLowerCase();
}
