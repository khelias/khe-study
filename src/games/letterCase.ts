/**
 * The casing of the words a child builds: capitals first (KASS), then as a name is written (Kass),
 * then as in a book (kass).
 */
export function applyLetterCase(word: string, level: number): string {
  if (level <= 3) return word.toUpperCase();
  if (level <= 6) return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
  return word.toLowerCase();
}
