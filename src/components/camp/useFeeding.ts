/** Who in the camp eats what the child gives, step by step: it comes to the front, eats, calls and goes back. */
import { useCallback, useEffect, useRef, useState } from 'react';
import { useSaid } from '../../hooks/useTimed';
import { playMoment, playSound } from '../../engine/audio';
import type { Food } from '../../games/ownForest/foods';
import { answerOf, type Answer, type Diner, type Meal } from '../../meta/food';

export type Step = 'comes' | 'eats' | 'calls' | 'leaves';
export interface Visit {
  who: Diner;
  food: Food;
  step: Step;
  /** How far the camp was moved, as it comes before the child. */
  pan: number;
}
const LASTS: Record<Step, number> = { comes: 1100, eats: 1500, calls: 1500, leaves: 1100 };
const THEN: Partial<Record<Step, Step>> = { comes: 'eats', eats: 'calls', calls: 'leaves' };
const BITES = [0, 480, 960];
/** How long it is said that somebody does not eat it. */
const SAYS = 4200;

export interface Said {
  who: Diner;
  food: Food;
  answer: Answer;
}

export interface Feeding {
  /** What lies there; the rest comes after it, one by one, so that the camp stays clear. */
  next: Food | null;
  visit: Visit | null;
  /** The one that would not have it, and how many times somebody has not. */
  no: { who: Diner; times: number } | null;
  /** What the child has touched, to give it to the one it touches next. */
  chosen: Food | null;
  choose: (food: Food | null) => void;
  give: (food: Food, who: Diner, pan?: number) => void;
}

export function useFeeding(
  /** The learner whose camp it is; what was begun for another is dropped. */
  whose: string,
  food: Meal,
  soundEnabled: boolean,
  onEaten: (food: Food) => void,
  onCall: (who: Diner) => void,
): Feeding & { said: Said | null } {
  const [visit, setVisit] = useState<Visit | null>(null);
  const [no, setNo] = useState<Feeding['no']>(null);
  const [chosen, choose] = useState<Food | null>(null);
  const [said, say] = useSaid<Said>(SAYS);
  const [begunFor, setBegunFor] = useState(whose);
  if (begunFor !== whose) {
    setBegunFor(whose);
    choose(null);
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
    const timers = [
      setTimeout(() => {
        const step = THEN[visit.step];
        setVisit(step ? { ...visit, step } : null);
      }, LASTS[visit.step]),
    ];
    if (visit.step === 'eats') {
      for (const at of BITES)
        timers.push(setTimeout(() => playMoment('munch', heard.current.soundEnabled), at));
    }
    if (visit.step === 'calls') heard.current.onCall(visit.who);
    return () => timers.forEach(clearTimeout);
  }, [visit]);

  const give = useCallback(
    (one: Food, who: Diner, pan = 0) => {
      // One at a time comes to the front.
      if (visit) return;
      const answer = answerOf(who, one);
      say({ who, food: one, answer });
      if (answer === 'eats') {
        // Until then it stays chosen, so that the next one can be asked at once.
        choose(null);
        playSound('take', soundEnabled);
        setVisit({ who, food: one, step: 'comes', pan });
        // At once, so that it is eaten also when the child leaves meanwhile.
        onEaten(one);
        return;
      }
      setNo((before) => ({ who, times: (before?.times ?? 0) + 1 }));
      playSound(answer === 'never' ? 'wrong' : 'hop', soundEnabled);
    },
    [visit, soundEnabled, onEaten, say],
  );
  return { next: food[0] ?? null, visit, no, chosen, choose, give, said };
}
