/**
 * The songs a child makes in Laulurong and keeps: eight places, each empty or a singer at one of five
 * heights. Every height is a note of the C pentatonic scale, so whatever is laid sounds right. Pure: the
 * store holds the songs, `engine/audio.ts` sings them.
 */
import { isRecord } from '../utils/isRecord';
import { CARS, SINGERS, type Seats, type Singer } from './songTrain';

export const HEIGHTS = 5;
/** The height at which a singer sings the note its voice was drawn at. */
export const OWN_HEIGHT = 2;

export interface Note {
  who: Singer;
  /** 0 is the lowest. */
  height: number;
}
export type MySong = readonly (Note | null)[];
/** The oldest first. */
export type Songs = readonly MySong[];
export const NO_SONGS: Songs = [];

/** How many songs a child can keep. */
export const SHELF = 24;
/** Seconds from one place of a song to the next, an empty one too. */
export const BEAT = 0.42;

/** Semitones over C in the scale's one octave. */
const SCALE = [0, 2, 4, 7, 9];
/** Each singer's own note as a step of the scale from C4, as SINGERS in `art/sounds.py`: C4, E4, G4, A4, C5 and E5. */
const OWN_STEP: Readonly<Record<Singer, number>> = {
  bear: 0,
  frog: 2,
  duck: 3,
  owl: 4,
  rooster: 5,
  mouse: 7,
};
const semitonesAt = (step: number): number => {
  const octave = Math.floor(step / SCALE.length);
  return octave * 12 + SCALE[step - octave * SCALE.length]!;
};
/** Semitones over C4 that a singer sings at a height. */
export const pitchOf = ({ who, height }: Note): number =>
  semitonesAt(OWN_STEP[who] + height - OWN_HEIGHT);
/** How much faster a singer's own sound plays for that. */
export const rateOf = (note: Note): number =>
  2 ** ((pitchOf(note) - pitchOf({ who: note.who, height: OWN_HEIGHT })) / 12);

/** Who sits on a train, each at a height; without heights, at its own. */
export const songOf = (seats: Seats, heights?: readonly number[]): MySong =>
  seats.map((who, i) => who && { who, height: heights?.[i] ?? OWN_HEIGHT });

/** From the first note to the last: what is heard of it. */
export function heardOf(song: MySong): MySong {
  const sung = song.flatMap((note, i) => (note ? [i] : []));
  return sung.length > 0 ? song.slice(sung[0], sung[sung.length - 1]! + 1) : [];
}

/** Who sings it, each once, in the order they fall in. */
export const singersOf = (song: MySong): Singer[] => [
  ...new Set(song.flatMap((note) => (note ? [note.who] : []))),
];

const same = (a: MySong, b: MySong): boolean => JSON.stringify(a) === JSON.stringify(b);

/** The songs with one more, now the newest; one kept before moves there. Null when the shelf is full. */
export function withSong(songs: Songs, song: MySong): Songs | null {
  const others = songs.filter((one) => !same(one, song));
  return others.length < SHELF ? [...others, song] : null;
}
export const withoutSong = (songs: Songs, song: MySong): Songs =>
  songs.filter((one) => !same(one, song));

function normalizeNote(value: unknown): Note | null {
  if (!isRecord(value)) return null;
  const { who, height } = value;
  const known = SINGERS.find((singer) => singer === who);
  const fits = Number.isInteger(height) && Number(height) >= 0 && Number(height) < HEIGHTS;
  return known && fits ? { who: known, height: Number(height) } : null;
}
/** Stored songs as whole ones: a broken note is an empty place, and a song without a note is gone. */
export const normalizeSongs = (value: unknown): Songs =>
  (Array.isArray(value) ? value : [])
    .filter(Array.isArray)
    .map((notes): MySong => Array.from({ length: CARS }, (_, i) => normalizeNote(notes[i])))
    .filter((song) => song.some(Boolean))
    .slice(-SHELF);
