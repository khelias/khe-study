/** The rules of a night in Öine metsakoor: what a touch means, what sounds now and what comes next. */
import { wholeChoir, type Bar, type ChoirTask } from './forestChoir';
import type { ForestAnimal } from './ownForest';

type Phase =
  /** The forest calls and the child touches. */
  | 'calls'
  /** By the fire all sing, a cloud comes, and one of them sings no more. */
  | 'sings'
  | 'cloud'
  | 'less'
  /** The task is done, and whoever was found goes to the fire. */
  | 'done'
  /** The night is over and the choir is the child's own. */
  | 'end';

export interface Night {
  phase: Phase;
  turn: number;
  /** By the fire, in the order they came. */
  byFire: readonly ForestAnimal[];
  /** Found in this task and still on its place. */
  found: readonly ForestAnimal[];
  tried: readonly ForestAnimal[];
  missed: boolean;
  /** Whom the lamp shows. */
  shown: ForestAnimal | null;
  said: { what: 'found' | 'wrong' | 'later' | 'still' | 'fell'; who: ForestAnimal } | null;
  /** Who sings in the child's own choir. */
  sings: readonly ForestAnimal[];
}

/** How many of those who came sing as the child's own choir begins. */
const BEGIN = 3;

const beginning = (task: ChoirTask): Phase => (task.sort === 'silent' ? 'sings' : 'calls');
const startOf = (tasks: readonly ChoirTask[], turn: number) => ({
  phase: beginning(tasks[turn]!),
  turn,
  found: [],
  tried: [],
  missed: false,
  shown: null,
  said: null,
});

export const nightfall = (tasks: readonly ChoirTask[]): Night => ({
  ...startOf(tasks, 0),
  byFire: [],
  sings: [],
});

/** One who comes back finds the task it left at its beginning, or the next one if it was done. */
export function comeBack(night: Night, tasks: readonly ChoirTask[]): Night {
  if (night.phase === 'end') return night;
  if (night.phase === 'done') return nextTurn(night, tasks);
  return { ...night, phase: beginning(tasks[night.turn]!), said: null };
}

/** Whoever was found goes to the fire, and the next task begins, or the choir is the child's own. */
export function nextTurn(night: Night, tasks: readonly ChoirTask[]): Night {
  const byFire = [...night.byFire, ...night.found];
  if (night.turn < tasks.length - 1) return { ...night, ...startOf(tasks, night.turn + 1), byFire };
  return {
    ...night,
    phase: 'end',
    byFire,
    found: [],
    tried: [],
    said: null,
    sings: byFire.slice(0, BEGIN),
  };
}

export interface Touched {
  night: Night;
  /** `done` with the last one; `on` and `off` in the child's own choir. */
  what: 'found' | 'done' | 'wrong' | 'on' | 'off';
  /** One life at most goes with a task. */
  costs: boolean;
}

const wrong = (night: Night, what: 'wrong' | 'later' | 'still', who: ForestAnimal): Touched => ({
  night: {
    ...night,
    missed: true,
    said: { what, who },
    // One who only calls later is touched again.
    tried: what === 'later' ? night.tried : [...night.tried, who],
  },
  what: 'wrong',
  costs: !night.missed,
});

/** The child touches one in the dark or by the fire; null when that says nothing now. */
export function touched(night: Night, task: ChoirTask, who: ForestAnimal): Touched | null {
  const { phase, found, tried, sings } = night;
  const callers = task.bar.calls.map(({ id }) => id);
  if (phase === 'end') {
    const on = !sings.includes(who);
    return {
      night: { ...night, sings: on ? [...sings, who] : sings.filter((one) => one !== who) },
      what: on ? 'on' : 'off',
      costs: false,
    };
  }
  if (tried.includes(who) || found.includes(who)) return null;
  if (phase === 'less') {
    if (who === task.silent)
      return {
        night: { ...night, phase: 'done', said: { what: 'fell', who } },
        what: 'done',
        costs: false,
      };
    return callers.includes(who) ? wrong(night, 'still', who) : null;
  }
  if (phase !== 'calls') return null;
  if (!callers.includes(who)) return wrong(night, 'wrong', who);
  if (task.sort === 'order' && who !== callers[found.length]) return wrong(night, 'later', who);
  const all = [...found, who];
  const isDone = all.length === callers.length;
  return {
    night: { ...night, ...(isDone && { phase: 'done' }), found: all, said: { what: 'found', who } },
    what: isDone ? 'done' : 'found',
    costs: false,
  };
}

/** Whom the child has to touch next. */
export function targetOf({ phase, found }: Night, task: ChoirTask): ForestAnimal | undefined {
  if (phase === 'less') return task.silent;
  if (phase !== 'calls') return undefined;
  return task.bar.calls.find(({ id }) => !found.includes(id))?.id;
}

/** What sounds now, over and over; null while nothing does. */
export function soundsIn({ phase, byFire, found, sings }: Night, task: ChoirTask): Bar | null {
  const only = ({ calls, long }: Bar, sounds: (id: ForestAnimal) => boolean): Bar => ({
    calls: calls.filter(({ id }) => sounds(id)),
    long,
  });
  if (phase === 'end') return only(wholeChoir(byFire), (id) => sings.includes(id));
  if (phase === 'less') return only(task.bar, (id) => id !== task.silent);
  if (phase === 'sings' || (phase === 'calls' && task.sort === 'order')) return task.bar;
  if (phase !== 'calls') return null;
  // Whoever was found needs not be listened for any more, and the next one does not keep the child waiting.
  const { calls, long } = only(task.bar, (id) => !found.includes(id));
  const early = Math.min(...calls.map(({ at }) => at));
  return { calls: calls.map(({ id, at }) => ({ id, at: at - early })), long: long - early };
}
