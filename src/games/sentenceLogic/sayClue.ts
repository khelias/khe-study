/** A clue of Peitus as the child reads it: where an animal is, is not, or went. */
import { placeWords, wayWords } from '../../curriculum/packs/language/spatialSentences';
import type { Clue, Hiding } from '../../engine/hideAndSeek';
import { getLocale, type Translations } from '../../i18n';
import { fill } from '../../utils/fill';

type Text = Translations['games']['sentence_logic'];

/** Every sentence of a text with its capital, whoever it begins with. */
export const sentences = (text: string): string =>
  text.replace(
    /(^|\. )(\S)/g,
    (_, before: string, letter: string) => before + letter.toLocaleUpperCase(),
  );

/** "kivi taga", "kivi taha". */
export const whereIs = (heap: Hiding | undefined, form: 'at' | 'into'): string =>
  heap ? placeWords(heap, form, getLocale()) : '';

export const list = (parts: readonly string[], and: string): string =>
  [parts.slice(0, -1).join(', '), parts[parts.length - 1]].filter(Boolean).join(and);

/** What the clue says, and after a tale of two animals which one to find. */
export function sayClue(
  { heap, not, tale }: Clue,
  heaps: readonly Hiding[],
  whoIs: (heap: number) => string,
  text: Text,
): [string, string?] {
  const place = heaps[heap]!;
  const who = whoIs(heap);
  const where = whereIs(place, 'at');
  if (not && place.way !== 'between') {
    const { way } = place;
    const others = not.map((thing) => whereIs({ thing, way }, 'at'));
    const some = wayWords(way, getLocale());
    return [fill(text.isNot, { who, some, where: list(others, text.nor) })];
  }
  if (!tale) return [fill(text.is, { who, where })];
  switch (tale.kind) {
    case 'moved': {
      const told = tale.nowFirst ? text.nowAndBefore : text.beforeAndNow;
      return [fill(told, { who, where, was: whereIs(heaps[tale.from], 'at') })];
    }
    case 'chain':
      return [
        fill(text.chain, {
          who,
          was: whereIs(heaps[tale.from], 'at'),
          then: whereIs(heaps[tale.then], 'into'),
          where: whereIs(place, 'into'),
        }),
      ];
    case 'follow':
    case 'swap':
      return [
        fill(text[tale.kind], {
          who,
          where,
          other: whoIs(tale.other),
          was: whereIs(heaps[tale.other], 'at'),
          then: whereIs(heaps[tale.other], 'into'),
        }),
        fill(text.find, { who }),
      ];
  }
}
