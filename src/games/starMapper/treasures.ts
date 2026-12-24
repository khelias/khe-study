/**
 * Sky objects that glint while a figure is carried. A tap opens a card with `starMapper.treasures.<id>`;
 * a folk name there needs its `folkSource`. A treasure gives no star and is not stored.
 */
export interface Treasure {
  id: string;
  /** Degrees, rounded to 3 decimals. */
  ra: number;
  dec: number;
  folkSource?: { title: string; url: string };
}

/** The id of the meteor's card. */
export const METEOR_ID = 'meteor';

export const TREASURES: readonly Treasure[] = [
  {
    id: 'pleiades',
    ra: 56.75,
    dec: 24.117,
    folkSource: {
      title: 'A. Lintrop, uskumuste kartoteek: tähtkujud (ERA II 24, 705, Türi)',
      url: 'https://www.folklore.ee/~aado/maailm/kujud.htm',
    },
  },
  { id: 'andromeda_galaxy', ra: 10.685, dec: 41.269 },
  {
    id: 'mizar_alcor',
    ra: 200.981,
    dec: 54.925,
    folkSource: {
      title: 'A. Kuperjanov, „Sandivanker”. Mäetagused 46 (2010)',
      url: 'https://www.folklore.ee/tagused/nr46/kuperjanov.pdf',
    },
  },
  { id: 'orion_nebula', ra: 83.822, dec: -5.391 },
  { id: 'double_cluster', ra: 35.175, dec: 57.142 },
  { id: 'albireo', ra: 292.68, dec: 27.96 },
];

export const treasureById = (id: string): Treasure | undefined =>
  TREASURES.find((t) => t.id === id);
