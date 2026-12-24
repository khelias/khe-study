/** Content pack: the Estonian words of `words_et.ts` that have syllables to put in order. */

import type { ContentPack } from '../../types';
import { withSyllableWordMetadata, type SyllableWord } from './types';
import { estonianWords } from './words_et';
import { LANGUAGE_SYLLABIFICATION_SKILL } from '../../skills/language';

/** Books part their `io` in two ways. */
const ARGUABLE = /I-O/;

const ITEMS = withSyllableWordMetadata(
  estonianWords
    .filter(({ syllables }) => syllables.length > 1 && !ARGUABLE.test(syllables.join('-')))
    .map(({ syllables, parts, picture }) => ({
      syllables,
      emoji: picture,
      compound: parts.length > 1,
    })),
);

export const LANGUAGE_SYLLABIFICATION_ET_PACK: ContentPack<SyllableWord> = {
  id: 'language.syllabification.et',
  skillId: LANGUAGE_SYLLABIFICATION_SKILL.id,
  locale: 'et',
  version: '1.1.0',
  title: {
    et: 'Eesti silbid',
    en: 'Estonian syllables',
  },
  items: ITEMS,
};
