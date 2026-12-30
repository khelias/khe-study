/** One in the camp eats what the child gives it where it sits, and then calls; and one that does not says no. */
import { useEffect, useRef, useState } from 'react';
import { useSaid } from '../../hooks/useTimed';
import { BITES_AT, MEAL_MS } from '../../engine/alive';
import { playMoment, playSound } from '../../engine/audio';
import type { Food } from '../../games/ownForest/foods';
import { answerOf, type Answer, type Diner } from '../../meta/food';

export interface Visit {
  who: Diner;
  food: Food;
  step: 'eats' | 'calls';
}
const CALLS_MS = 1500;
/** How long it is said that somebody does not eat it. */
const SAYS = 4200;

interface Said {
  food: Food;
  answer: Answer;
}

export interface Feeding {
  visit: Visit | null;
  /** The one that would not have it, and how many times somebody has not. */
  no: { who: Diner; times: number } | null;
  said: Said | null;
  /** Whether it eats that. */
  give: (food: Food, who: Diner) => boolean;
}

export function useFeeding(
  /** The learner whose camp it is; what was begun for another is dropped. */
  whose: string,
  soundEnabled: boolean,
  onEaten: (food: Food) => void,
  onCall: (who: Diner) => void,
): Feeding {
  const [visit, setVisit] = useState<Visit | null>(null);
  const [no, setNo] = useState<Feeding['no']>(null);
  const [said, say] = useSaid<Said>(SAYS);
  const [begunFor, setBegunFor] = useState(whose);
  if (begunFor !== whose) {
    setBegunFor(whose);
    setVisit(null);
    setNo(null);
    say(null);
  }
  const heard = useRef({ soundEnabled, onCall });
  useEffect(() => {
    heard.current = { soundEnabled, onCall };
  });

  useEffect(() => {
    if (!visit) return;
    if (visit.step === 'calls') {
      heard.current.onCall(visit.who);
      const timer = setTimeout(() => setVisit(null), CALLS_MS);
      return () => clearTimeout(timer);
    }
    const timers = [
      ...BITES_AT.map((at) => setTimeout(() => playMoment('chew', heard.current.soundEnabled), at)),
      setTimeout(() => setVisit({ ...visit, step: 'calls' }), MEAL_MS),
    ];
    return () => timers.forEach(clearTimeout);
  }, [visit]);

  const give = (food: Food, who: Diner): boolean => {
    // One at a time eats.
    if (visit) return false;
    const answer = answerOf(who, food);
    if (answer === 'eats') {
      say(null);
      setVisit({ who, food, step: 'eats' });
      // At once, so that it is eaten also when the child leaves meanwhile.
      onEaten(food);
      return true;
    }
    say({ food, answer });
    setNo((before) => ({ who, times: (before?.times ?? 0) + 1 }));
    playSound('wrong', soundEnabled);
    return false;
  };
  return { visit, no, said, give };
}
