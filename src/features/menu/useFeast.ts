/**
 * When the child brings food home, giving it is a moment of its own: one animal at a time asks, and what else home has
 * to say waits. Put away, the basket stands beside Lallipall until it is touched or something new has come.
 */
import { useEffect, useState } from 'react';
import type { Feeding } from '../../components/camp/useFeeding';
import type { Food } from '../../games/ownForest/foods';
import { askerOf, type Ask, type Diner, type Meal } from '../../meta/food';

/** All that was brought is eaten: so long everybody is seen before the games are back. */
const FULL_MS = 2300;
const NOBODY: readonly Diner[] = [];

/** What each learner has put away since the app was opened. */
let away: Readonly<Record<string, Meal>> = {};

/** The moment of one learner, from the first who asks until all is eaten or it is put away. */
interface Moment {
  whose: string;
  fed: readonly Diner[];
  missed: boolean;
}

interface Feast {
  /** The moment has the screen. */
  on: boolean;
  /** All is eaten. */
  full: boolean;
  /** It has just ended, so the games come back. */
  over: boolean;
  ask: Ask | null;
  /** Who asks now, or will when this one has eaten. */
  next: Ask | null;
  /** The one who asks has been given a wrong one. */
  missed: boolean;
  /** Who has eaten in this moment. */
  fed: readonly Diner[];
  /** Whether the one who asks eats that. */
  give: (food: Food) => boolean;
  putAway: () => void;
  open: () => void;
}

export function useFeast(
  whose: string,
  food: Meal,
  diners: readonly Diner[],
  /** Nothing else waits for the child's answer. */
  may: boolean,
  feeding: Feeding,
  onFull: () => void,
): Feast {
  const [put, setPut] = useState(away);
  const [moment, setMoment] = useState<Moment | 'over' | null>(null);
  const { visit } = feeding;

  const isPut = food.every((one) => put[whose]?.includes(one));
  // Put away while somebody eats, it is over at once, and that one eats on in the camp.
  const open = (visit !== null && moment !== 'over') || (may && food.length > 0 && !isPut);
  const now = moment !== 'over' && moment?.whose === whose ? moment : null;
  if (open && !now) setMoment({ whose, fed: [], missed: false });
  const full = now !== null && !open && food.length === 0;
  useEffect(() => {
    if (!full) return;
    onFull();
    const timer = setTimeout(() => setMoment('over'), FULL_MS);
    return () => clearTimeout(timer);
  }, [full]); // eslint-disable-line react-hooks/exhaustive-deps -- once for each time all is eaten

  const fed = now?.fed ?? NOBODY;
  const next = open ? askerOf(food, diners, fed) : null;
  const ask = visit ? null : next;
  const give = (one: Food): boolean => {
    if (!ask) return false;
    const eats = feeding.give(one, ask.who);
    const { who } = ask;
    setMoment((before) =>
      before === null || before === 'over'
        ? before
        : {
            ...before,
            fed: eats && !before.fed.includes(who) ? [...before.fed, who] : before.fed,
            missed: !eats,
          },
    );
    return eats;
  };

  const setAway = (what: Meal) => {
    away = { ...away, [whose]: what };
    setPut(away);
  };
  return {
    on: open || full,
    full,
    over: moment === 'over',
    ask,
    next,
    missed: ask !== null && now !== null && now.missed,
    fed,
    give,
    putAway: () => {
      if (food.length === 0) onFull();
      setAway(food);
      setMoment('over');
    },
    open: () => setAway([]),
  };
}
