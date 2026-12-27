/** Whose real voice there is and when it is heard. Cut by `art/voices.py`; what each call is, is in the pack. */
import { callOut as callReal } from '../../components/animals/voices';
import { ANIMAL_ITEMS } from '../../curriculum/packs/nature/forest';
import { playSinger, playSound } from '../../engine/audio';
import type { ForestAnimal } from '../../engine/ownForest';
import { SINGERS, type Singer } from '../../engine/songTrain';
import { say } from './words';

interface Call {
  /** Calls that are easily taken for one another. */
  like: 'howl' | 'bark' | 'song' | 'harsh';
  /** First and last month it calls so; whenever it is about when left out. */
  months?: readonly [first: number, last: number];
}

export const CALLS: Readonly<Partial<Record<ForestAnimal, Call>>> = {
  wolf: { like: 'howl' },
  fox: { like: 'bark' },
  moose: { like: 'bark' },
  bear: { like: 'bark' },
  lynx: { like: 'bark' },
  boar: { like: 'bark' },
  'roe-deer': { like: 'bark' },
  'red-deer': { like: 'bark', months: [9, 10] },
  squirrel: { like: 'harsh' },
  hedgehog: { like: 'harsh' },
  owl: { like: 'howl' },
  woodpecker: { like: 'harsh', months: [1, 5] },
  duck: { like: 'harsh' },
  frog: { like: 'harsh', months: [4, 5] },
  tit: { like: 'song', months: [1, 6] },
  raven: { like: 'harsh' },
  jay: { like: 'harsh' },
  crane: { like: 'howl' },
  cuckoo: { like: 'song', months: [5, 7] },
  crossbill: { like: 'song' },
  bullfinch: { like: 'song' },
};

/** Those that call only at their own time of the year; the capercaillie's song is in no riddle. */
const SEASONAL: ReadonlySet<ForestAnimal> = new Set([
  ...(Object.keys(CALLS) as ForestAnimal[]).filter((id) => CALLS[id]?.months),
  'capercaillie',
]);

/** What it does, after its name, and what that is for. */
export const callOf = (id: ForestAnimal): { does: string; says: string } => {
  const { does, says } = ANIMAL_ITEMS[id].call!;
  return { does: say(does), says: say(says) };
};

export const hasVoice = (id: ForestAnimal): boolean => id in CALLS;
export const callsIn = (id: ForestAnimal, month: number): boolean => {
  const months = CALLS[id]?.months;
  return hasVoice(id) && (!months || (month >= months[0] && month <= months[1]));
};

const isSinger = (id: string): id is Singer => (SINGERS as readonly string[]).includes(id);
/** The note of one that sings on the song train; another only hops. */
export const noteOut = (id: ForestAnimal, on: boolean): void =>
  isSinger(id) ? playSinger(id, on) : playSound('hop', on);

/** One that has just been helped or found calls; one that calls only at its own time of the year does not. */
export const callOut = (id: ForestAnimal, on: boolean): void => {
  if (SEASONAL.has(id) || !callReal(id, on)) noteOut(id, on);
};
