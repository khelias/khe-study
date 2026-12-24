import type { ContentPack, LocaleCode } from '../../types';
import type { Unit } from '../../../engine/bridge';
import { MATH_UNIT_CONVERSIONS_SKILL } from '../../skills/math';

export type UnitConversionCategory = 'length' | 'mass' | 'volume';
export type UnitConversionFocus =
  | 'first_length_mass'
  | 'add_volume'
  | 'add_decilitres'
  | 'add_kilometres'
  | 'add_tonnes_millimetres'
  | 'four_parts';

export interface UnitConversionDefinitionItem {
  kind: 'conversion';
  id: string;
  category: UnitConversionCategory;
  from: Unit;
  to: Unit;
}

export interface UnitConversionStageItem {
  kind: 'stage';
  minLevel: number;
  maxLevel?: number;
  focus: UnitConversionFocus;
  learningOutcome: Record<LocaleCode, string>;
  conversionIds: readonly string[];
}

export type UnitConversionItem = UnitConversionDefinitionItem | UnitConversionStageItem;

const CONVERSIONS: readonly UnitConversionDefinitionItem[] = [
  {
    kind: 'conversion',
    id: 'length_m_cm',
    category: 'length',
    from: 'm',
    to: 'cm',
  },
  {
    kind: 'conversion',
    id: 'length_km_m',
    category: 'length',
    from: 'km',
    to: 'm',
  },
  {
    kind: 'conversion',
    id: 'length_cm_mm',
    category: 'length',
    from: 'cm',
    to: 'mm',
  },
  {
    kind: 'conversion',
    id: 'mass_kg_g',
    category: 'mass',
    from: 'kg',
    to: 'g',
  },
  {
    kind: 'conversion',
    id: 'mass_t_kg',
    category: 'mass',
    from: 't',
    to: 'kg',
  },
  {
    kind: 'conversion',
    id: 'volume_l_ml',
    category: 'volume',
    from: 'l',
    to: 'ml',
  },
  {
    kind: 'conversion',
    id: 'volume_l_dl',
    category: 'volume',
    from: 'l',
    to: 'dl',
  },
];

const STAGES: readonly UnitConversionStageItem[] = [
  {
    kind: 'stage',
    minLevel: 1,
    maxLevel: 4,
    focus: 'first_length_mass',
    learningOutcome: {
      et: 'Meeter ja sentimeeter, kilogramm ja gramm',
      en: 'Metres and centimetres, kilograms and grams',
    },
    conversionIds: ['length_m_cm', 'mass_kg_g'],
  },
  {
    kind: 'stage',
    minLevel: 5,
    maxLevel: 6,
    focus: 'add_volume',
    learningOutcome: {
      et: 'Lisanduvad pool meetrit, liiter ja milliliiter',
      en: 'Half metres, litres and millilitres',
    },
    conversionIds: ['length_m_cm', 'mass_kg_g', 'volume_l_ml'],
  },
  {
    kind: 'stage',
    minLevel: 7,
    maxLevel: 8,
    focus: 'add_decilitres',
    learningOutcome: { et: 'Lisandub detsiliiter', en: 'Decilitres too' },
    conversionIds: ['length_m_cm', 'mass_kg_g', 'volume_l_ml', 'volume_l_dl'],
  },
  {
    kind: 'stage',
    minLevel: 9,
    maxLevel: 12,
    focus: 'add_kilometres',
    learningOutcome: { et: 'Täpsemad mõõdud ja kilomeeter', en: 'Finer measures and kilometres' },
    conversionIds: ['length_m_cm', 'mass_kg_g', 'volume_l_ml', 'volume_l_dl', 'length_km_m'],
  },
  {
    kind: 'stage',
    minLevel: 13,
    maxLevel: 16,
    focus: 'add_tonnes_millimetres',
    learningOutcome: { et: 'Tonn ja millimeeter', en: 'Tonnes and millimetres' },
    conversionIds: [
      'length_m_cm',
      'mass_kg_g',
      'volume_l_ml',
      'volume_l_dl',
      'length_km_m',
      'length_cm_mm',
      'mass_t_kg',
    ],
  },
  {
    kind: 'stage',
    minLevel: 17,
    focus: 'four_parts',
    learningOutcome: { et: 'Kõik ühikud, neli osa korraga', en: 'All units, four parts at once' },
    conversionIds: [
      'length_m_cm',
      'mass_kg_g',
      'volume_l_ml',
      'volume_l_dl',
      'length_km_m',
      'length_cm_mm',
      'mass_t_kg',
    ],
  },
];

const ITEMS: readonly UnitConversionItem[] = [...CONVERSIONS, ...STAGES];

export function getUnitConversionsByCategory(
  items: readonly UnitConversionItem[],
): Record<UnitConversionCategory, UnitConversionDefinitionItem[]> {
  const conversions = items.filter(
    (item): item is UnitConversionDefinitionItem => item.kind === 'conversion',
  );

  return {
    length: conversions.filter((item) => item.category === 'length'),
    mass: conversions.filter((item) => item.category === 'mass'),
    volume: conversions.filter((item) => item.category === 'volume'),
  };
}

export function getUnitConversionItems(
  items: readonly UnitConversionItem[],
): UnitConversionDefinitionItem[] {
  return items.filter((item): item is UnitConversionDefinitionItem => item.kind === 'conversion');
}

/** The units a stage converts between. */
export const unitsOf = (
  items: readonly UnitConversionItem[],
  { conversionIds }: UnitConversionStageItem,
): Unit[] => [
  ...new Set(
    getUnitConversionItems(items)
      .filter(({ id }) => conversionIds.includes(id))
      .flatMap(({ from, to }) => [from, to]),
  ),
];

/** The stage of the pack's one level ladder (growth table): no level easier than the one below. */
export function getUnitConversionStage(
  items: readonly UnitConversionItem[],
  level = 1,
): UnitConversionStageItem {
  const stage = items.find(
    (item): item is UnitConversionStageItem =>
      item.kind === 'stage' &&
      level >= item.minLevel &&
      (item.maxLevel === undefined || level <= item.maxLevel),
  );
  if (!stage) {
    throw new Error(`No unit conversion stage found for level ${level}`);
  }
  return stage;
}

export const MATH_UNIT_CONVERSIONS_PACK: ContentPack<UnitConversionItem> = {
  id: 'math.unit_conversions.core',
  skillId: MATH_UNIT_CONVERSIONS_SKILL.id,
  locale: 'et',
  version: '3.0.0',
  title: {
    et: 'Ühikute teisendused',
    en: 'Unit conversions',
  },
  items: ITEMS,
};
