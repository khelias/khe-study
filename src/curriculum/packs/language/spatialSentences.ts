/**
 * The words of Peitus: what stands on the meadow, how something can lie by it, and who hides there.
 * The Estonian forms are written by hand: a thing in the genitive, and a place both as where someone
 * is ("kivi taga") and as where someone looks ("kivi taha").
 */
import {
  BETWEEN_FROM,
  type Hiding,
  type HidingWay,
  type MeadowAnimal,
  type MeadowThing,
} from '../../../engine/hideAndSeek';
import { LANGUAGE_SPATIAL_SENTENCES_SKILL } from '../../skills/language';
import type { ContentPack, LocaleCode } from '../../types';

type Words = Record<LocaleCode, string>;

export type SpatialSentenceItem =
  | { kind: 'thing'; id: MeadowThing; name: Words }
  | { kind: 'way'; id: HidingWay; minLevel: number; at: Words; into: Words }
  | { kind: 'animal'; id: MeadowAnimal; name: Words };

const ITEMS: readonly SpatialSentenceItem[] = [
  { kind: 'thing', id: 'tree', name: { et: 'puu', en: 'the tree' } },
  { kind: 'thing', id: 'house', name: { et: 'maja', en: 'the house' } },
  { kind: 'thing', id: 'rock', name: { et: 'kivi', en: 'the rock' } },
  { kind: 'thing', id: 'stump', name: { et: 'kännu', en: 'the stump' } },
  { kind: 'thing', id: 'toadstool', name: { et: 'seene', en: 'the toadstool' } },
  {
    kind: 'way',
    id: 'under',
    minLevel: 1,
    at: { et: '{thing} all', en: 'under {thing}' },
    into: { et: '{thing} alla', en: 'under {thing}' },
  },
  {
    kind: 'way',
    id: 'beside',
    minLevel: 1,
    at: { et: '{thing} kõrval', en: 'next to {thing}' },
    into: { et: '{thing} kõrvale', en: 'next to {thing}' },
  },
  {
    kind: 'way',
    id: 'behind',
    minLevel: 1,
    at: { et: '{thing} taga', en: 'behind {thing}' },
    into: { et: '{thing} taha', en: 'behind {thing}' },
  },
  {
    kind: 'way',
    id: 'front',
    minLevel: 1,
    at: { et: '{thing} ees', en: 'in front of {thing}' },
    into: { et: '{thing} ette', en: 'in front of {thing}' },
  },
  {
    kind: 'way',
    id: 'on',
    minLevel: 1,
    at: { et: '{thing} peal', en: 'on {thing}' },
    into: { et: '{thing} peale', en: 'on {thing}' },
  },
  {
    kind: 'way',
    id: 'between',
    minLevel: BETWEEN_FROM,
    at: { et: '{thing} ja {other} vahel', en: 'between {thing} and {other}' },
    into: { et: '{thing} ja {other} vahele', en: 'between {thing} and {other}' },
  },
  { kind: 'animal', id: 'hedgehog', name: { et: 'siil', en: 'hedgehog' } },
  { kind: 'animal', id: 'rabbit', name: { et: 'jänes', en: 'rabbit' } },
  { kind: 'animal', id: 'frog', name: { et: 'konn', en: 'frog' } },
  { kind: 'animal', id: 'mouse', name: { et: 'hiir', en: 'mouse' } },
  { kind: 'animal', id: 'owl', name: { et: 'öökull', en: 'owl' } },
  { kind: 'animal', id: 'duck', name: { et: 'part', en: 'duck' } },
  { kind: 'animal', id: 'snail', name: { et: 'tigu', en: 'snail' } },
  { kind: 'animal', id: 'bear', name: { et: 'karu', en: 'bear' } },
  { kind: 'animal', id: 'rooster', name: { et: 'kukk', en: 'rooster' } },
];

export const LANGUAGE_SPATIAL_SENTENCES_PACK: ContentPack<SpatialSentenceItem> = {
  id: 'language.spatial_sentences.meadow',
  skillId: LANGUAGE_SPATIAL_SENTENCES_SKILL.id,
  locale: 'et',
  version: '2.0.0',
  title: { et: 'Kes kus on: aasa sõnad', en: 'Who is where: words of the meadow' },
  items: ITEMS,
};

type ItemOf<K extends SpatialSentenceItem['kind']> = Extract<SpatialSentenceItem, { kind: K }>;

export const itemsOf = <K extends SpatialSentenceItem['kind']>(
  items: readonly SpatialSentenceItem[],
  kind: K,
): ItemOf<K>[] => items.filter((item): item is ItemOf<K> => item.kind === kind);

const nameOf = (kind: 'thing' | 'animal', id: string, locale: LocaleCode): string =>
  itemsOf(ITEMS, kind).find((item) => item.id === id)?.name[locale] ?? '';

export const animalName = (animal: MeadowAnimal, locale: LocaleCode): string =>
  nameOf('animal', animal, locale);

/** "kivi taga" for where someone is `at`, "kivi taha" for where someone looks `into`. */
export const placeWords = (hiding: Hiding, form: 'at' | 'into', locale: LocaleCode): string =>
  (itemsOf(ITEMS, 'way').find((way) => way.id === hiding.way)?.[form][locale] ?? '')
    .replace('{thing}', nameOf('thing', hiding.thing, locale))
    .replace('{other}', hiding.way === 'between' ? nameOf('thing', hiding.other, locale) : '');

const SOMETHING: Words = { et: 'millegi', en: 'something' };

/** "Millegi taga": which way someone is, and not by what. */
export const wayWords = (way: Exclude<HidingWay, 'between'>, locale: LocaleCode): string =>
  (itemsOf(ITEMS, 'way').find(({ id }) => id === way)?.at[locale] ?? '').replace(
    '{thing}',
    SOMETHING[locale],
  );
