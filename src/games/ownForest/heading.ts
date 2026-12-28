/** Which way one looks as it goes. */
import type { Way } from '../../components/animals/pictures';

/** The way one goes, and the farthest it has come that way. */
export interface Heading {
  way: Way;
  far: number;
}
/** So many pixels back are no turn yet: a finger that leads one up or down wavers. */
const WAVERS = 8;

export function headFor(now: Heading | null, from: number, to: number): Heading {
  if (now) {
    const ahead = now.way === 'left' ? Math.min(now.far, to) : Math.max(now.far, to);
    if (Math.abs(to - ahead) < WAVERS) return { way: now.way, far: ahead };
  }
  return { way: to < from ? 'left' : 'right', far: to };
}
