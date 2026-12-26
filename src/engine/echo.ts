/**
 * "Kuula ja laula järele!" of Laulurong: the animals sing a song, the child taps them in the same
 * order, and one more joins each time. Pure: the view holds the song.
 */
import type { RngFunction } from '../types/game';
import { getRandom } from './rng';
import { CARS, SINGERS, type Singer } from './songTrain';

/** How many sing first, and with how many it ends. */
export const ECHO_FIRST = 3;
export const ECHO_MOST = 20;
/** From this level on the child goes by ear: whoever sings does not hop. */
export const BY_EAR_FROM = 13;

/** The song with one more at its end, never the same singer three times in a row. */
export function withOneMore(song: readonly Singer[], rng: RngFunction): Singer[] {
  const [before, last] = song.slice(-2);
  const free = SINGERS.filter((who) => !(who === last && who === before));
  return [...song, getRandom([...free], rng)!];
}

export const firstEcho = (rng: RngFunction): Singer[] =>
  Array.from({ length: ECHO_FIRST }).reduce<Singer[]>((song) => withOneMore(song, rng), []);

/** Seconds from one singer to the next: a long song goes a little faster, or it is not heard out. */
export const echoBeat = (length: number): number => Math.max(0.4, 0.62 - 0.012 * length);

/** A song longer than the train goes by in trainfuls: the place in it of the first car's singer. */
export const trainfulOf = (at: number): number => Math.floor(at / CARS) * CARS;
