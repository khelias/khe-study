/** Who calls in Öine metsakoor: the animals of Oma mets with a voice, by month and hour. */
import { voiceMs } from '../../components/animals/voices';
import alikePairs from '../../components/animals/voices/alike.json';
import type { Forest, Voice } from '../../engine/forestChoir';
import type { ForestAnimal } from '../../engine/ownForest';
import { KNOWN } from '../ownForest/calling';
import { callsIn } from '../ownForest/calls';
import { aboutIn, member } from '../ownForest/cast';
import { inFlight } from '../ownForest/pictures';

/** The clearing is green, so the months without snow. */
export const MONTHS = [5, 7, 9] as const;

const ALIKE = new Set(alikePairs.map((pair) => pair.join(' ')));
const alike = (a: ForestAnimal, b: ForestAnimal): boolean =>
  ALIKE.has(`${a} ${b}`) || ALIKE.has(`${b} ${a}`);

const callers = (month: number, dark: boolean): Voice[] =>
  aboutIn(month, dark).flatMap(({ id, haunt }) =>
    callsIn(id, month) ? [{ id, haunt, seconds: voiceMs(id) / 1000 }] : [],
  );

export const forestIn = (month: number): Forest => ({
  night: callers(month, true),
  dawn: callers(month, false),
  alike,
  known: (id) => KNOWN.includes(id),
});

/** Once found it flies up into a tree; everyone else comes to the fire. */
export const perchesUp = (id: ForestAnimal): boolean =>
  member(id).haunt === 'tree' && inFlight(id, 'left') !== null;
