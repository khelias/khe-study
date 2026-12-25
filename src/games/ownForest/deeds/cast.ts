/**
 * Draft: everyone who may be met in Oma mets, with one thing to tell of each. The first sixteen are the
 * pack's; the others stand here until the deeds are settled. A page of `source` says the fact, and that
 * one with `dark` is about by night.
 */
import { ANIMAL_ITEMS } from '../../../curriculum/packs/nature/forest';
import { FOREST_ANIMALS, type ForestAnimal } from '../../../engine/ownForest';

/** Where one is looked for: up in a tree, by the water, or anywhere on the ground. */
export type Haunt = 'tree' | 'water' | 'ground';

export interface Member {
  id: string;
  name: string;
  fact: string;
  /** First and last month it is seen; all year when left out. */
  months?: readonly [first: number, last: number];
  /** Out in the light, and out in the dark. */
  light: boolean;
  dark: boolean;
  haunt: Haunt;
  /** Its size beside the others'. */
  size: number;
  /** It has steps drawn, so it can run off. */
  walks: boolean;
  source: string;
}

const BIO = 'https://bio.edu.ee/loomad/';
const WIKI = 'https://et.wikipedia.org/wiki/';

const HAUNTS: Partial<Record<ForestAnimal, Haunt>> = {
  squirrel: 'tree',
  woodpecker: 'tree',
  owl: 'tree',
  'flying-squirrel': 'tree',
  bat: 'tree',
  beaver: 'water',
  duck: 'water',
  frog: 'water',
};
const SIZES: Record<ForestAnimal, number> = {
  mouse: 0.55,
  squirrel: 0.66,
  rabbit: 0.72,
  woodpecker: 0.6,
  fox: 0.86,
  beaver: 0.8,
  moose: 1.12,
  owl: 0.66,
  'flying-squirrel': 0.6,
  lynx: 0.9,
  frog: 0.56,
  hedgehog: 0.64,
  snail: 0.5,
  duck: 0.66,
  bat: 0.6,
  bear: 1.02,
};
const STANDS: readonly ForestAnimal[] = [
  'squirrel',
  'woodpecker',
  'owl',
  'flying-squirrel',
  'bat',
  'snail',
  'duck',
];

const known: Member[] = FOREST_ANIMALS.map((id) => {
  const { name, fact, awake, hours, sources } = ANIMAL_ITEMS[id];
  return {
    id,
    name: name.et,
    fact: fact.et,
    months: awake,
    light: hours !== 'night',
    dark: hours !== 'day',
    haunt: HAUNTS[id] ?? 'ground',
    size: SIZES[id],
    walks: !STANDS.includes(id),
    source: sources[0]!,
  };
});

type Row = [
  id: string,
  name: string,
  fact: string,
  haunt: Haunt,
  size: number,
  out: 'light' | 'dark' | 'both',
  source: string,
  months?: readonly [number, number],
];
const ROWS: readonly Row[] = [
  [
    'wolf',
    'hunt',
    'Koerad põlvnevad huntidest.',
    'ground',
    0.95,
    'dark',
    `${BIO}Imetajad/hunt2.htm`,
  ],
  [
    'boar',
    'metssiga',
    'Metsseapõrsad on esimestel kuudel triibulised.',
    'ground',
    0.95,
    'dark',
    `${BIO}Imetajad/metssiga2.htm`,
  ],
  [
    'roe-deer',
    'metskits',
    'Metskitse tagumikul on valge laik, mida nimetatakse sabapeegliks.',
    'ground',
    0.9,
    'light',
    `${BIO}Imetajad/metskits2.htm`,
  ],
  [
    'marten',
    'metsnugis',
    'Metsnugis oskab hüpata puult puule.',
    'tree',
    0.72,
    'dark',
    `${WIKI}Metsnugis`,
  ],
  [
    'tit',
    'rasvatihane',
    'Päikeselise ilmaga vilistab rasvatihane juba jaanuaris.',
    'tree',
    0.62,
    'light',
    `${BIO}Linnud/PARMAJ2.htm`,
  ],
  [
    'bullfinch',
    'leevike',
    'Erepunase kõhuga on ainult isane leevike.',
    'tree',
    0.64,
    'light',
    `${BIO}Linnud/PYRPYR2.htm`,
  ],
  [
    'badger',
    'mäger',
    'Vanas mägralinnakus võib olla üle saja sissepääsu.',
    'ground',
    0.86,
    'dark',
    // Its winter sleep is on bio.edu.ee, Imetajad/MELMEL2.htm.
    `${WIKI}Mäger`,
    [3, 11],
  ],
  [
    'raccoon-dog',
    'kährik',
    'Kährik on koera sugulastest ainus, kes jääb taliuinakusse.',
    'ground',
    0.84,
    'dark',
    `${WIKI}Kährikkoer`,
    [3, 11],
  ],
  [
    'otter',
    'saarmas',
    'Kui saarmas ujub, paistavad veest ainult nina ja silmad.',
    'water',
    0.84,
    'dark',
    `${BIO}Imetajad/LUTLUT2.htm`,
  ],
  [
    'stoat',
    'kärp',
    'Talvel on kärp valge, aga sabaots jääb mustaks.',
    'ground',
    0.68,
    'light',
    `${BIO}Imetajad/MUSERM2.htm`,
  ],
  [
    'mole',
    'mutt',
    'Mutt ei maga talveund, vaid tegutseb talvel sügavates käikudes, kus maa ei külmu.',
    'ground',
    0.66,
    'light',
    `${BIO}Imetajad/TALEUR2.htm`,
  ],
  [
    'red-deer',
    'punahirv',
    'Punahirve vasikas sünnib valgetäpilisena.',
    'ground',
    1.02,
    'light',
    `${BIO}Imetajad/punahirv2.htm`,
  ],
  [
    'capercaillie',
    'metsis',
    'Kevadel ajab isane metsis saba lehvikuna laiali.',
    'ground',
    0.86,
    'light',
    `${BIO}Linnud/TETURO2.htm`,
  ],
  [
    'raven',
    'ronk',
    'Ronka on nähtud isegi Everestil, maailma kõrgeimal mäel.',
    'tree',
    0.72,
    'light',
    `${BIO}Linnud/CORRAX2.htm`,
  ],
  [
    'jay',
    'pasknäär',
    'Osa pasknääri peidetud tõrudest jääb leidmata ja hakkab kevadel idanema.',
    'tree',
    0.7,
    'light',
    `${BIO}Linnud/GARGLA2.htm`,
  ],
  [
    'crane',
    'sookurg',
    'Mõnel sügisõhtul koguneb Matsalu lahele ööbima kuni 20 000 sookurge.',
    'water',
    0.95,
    'light',
    `${BIO}Linnud/GRUGRU2.htm`,
    [3, 9],
  ],
  [
    'cuckoo',
    'kägu',
    'Kägu muneb oma munad teiste lindude pesadesse.',
    'tree',
    0.66,
    'light',
    `${BIO}Linnud/CUCCAN2.htm`,
    [5, 8],
  ],
  [
    'crossbill',
    'käbilind',
    'Käbilinnu nokaotsad on ristamisi, nii saab ta seemned käbist kätte.',
    'tree',
    0.64,
    'light',
    `${BIO}Linnud/LOXCUR2.htm`,
  ],
  [
    'hawk',
    'kanakull',
    'Kanakull ei söö ainult kanu, enamasti püüab ta metsalinde.',
    'tree',
    0.76,
    'light',
    'https://hirundo.eoy.ee/files/Hirundo_2024_1_Vali.pdf',
  ],
  [
    'adder',
    'rästik',
    'Rästik on Eesti ainus mürgine madu.',
    'ground',
    0.72,
    'light',
    `${WIKI}Rästik`,
    [4, 9],
  ],
  [
    'lizard',
    'arusisalik',
    'Ohu korral põgeneb arusisalik tihti vette ja poeb vahel põhjamutta peitu.',
    'ground',
    0.62,
    'light',
    `${WIKI}Arusisalik`,
    [4, 9],
  ],
  [
    'ant',
    'metsakuklane',
    'Ühes kuklasepesas võib elada sadu tuhandeid sipelgaid.',
    'ground',
    0.5,
    'light',
    `${WIKI}Metsakuklane`,
    [4, 10],
  ],
  [
    'ladybird',
    'lepatriinu',
    'Ohu korral teeskleb lepatriinu surnut.',
    'ground',
    0.5,
    'light',
    `${WIKI}Seitsetäpp-lepatriinu`,
    [4, 9],
  ],
  [
    'butterfly',
    'päevapaabusilm',
    'Kui päevapaabusilm järsku tiivad avab, ehmatavad suured silmlaigud vaenlase eemale.',
    'ground',
    0.56,
    'light',
    `${WIKI}Päevapaabusilm`,
    [4, 9],
  ],
];
/** Drawn with steps. */
const STEPS = ['wolf', 'boar', 'roe-deer', 'marten'];

export const CAST: readonly Member[] = [
  ...known,
  ...ROWS.map(([id, name, fact, haunt, size, out, source, months]) => ({
    id,
    name,
    fact,
    haunt,
    size,
    source,
    months,
    light: out !== 'dark',
    dark: out !== 'light',
    walks: STEPS.includes(id),
  })),
];

export const member = (id: string): Member => CAST.find((one) => one.id === id)!;

/** Who is about in this month, in the light or in the dark. */
export const aboutIn = (month: number, dark: boolean): Member[] =>
  CAST.filter(
    ({ months, ...one }) =>
      (dark ? one.dark : one.light) && (!months || (month >= months[0] && month <= months[1])),
  );
