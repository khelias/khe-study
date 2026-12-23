import { useEffect, useState } from 'react';
import { playMoment } from '../engine/audio';
import { keptOf, usePlaySessionStore } from '../stores/playSessionStore';

/** How an answer button shows the child's pick (board 3A frames 1 and 2). */
export type AnswerMark = 'right' | 'wrong' | 'shown';

interface Marks<K> {
  key: unknown;
  right: K | null;
  wrong: K[];
}

/**
 * Marks answers where they are, in place of a toast: the picked right one,
 * every wrong pick, and after a wrong pick the right one, which the child then
 * taps to go on (`showRight: false` leaves the child to find it). A new
 * `problemKey`, compared by identity, clears the marks; the wrong picks are still there when a child
 * who left the round comes back to it.
 */
export function useAnswerMarks<K>(
  problemKey: unknown,
  rightAnswer: K,
  soundEnabled: boolean,
  { showRight = true }: { showRight?: boolean } = {},
) {
  const [marks, setMarks] = useState<Marks<K>>(() => ({
    key: problemKey,
    right: null,
    wrong: keptOf<K[]>('marks', problemKey) ?? [],
  }));
  const current: Marks<K> =
    marks.key === problemKey ? marks : { key: problemKey, right: null, wrong: [] };

  useEffect(() => {
    usePlaySessionStore.getState().keep('marks', marks.key, marks.wrong);
  }, [marks]);

  /** Marks the right pick; true when it came after a wrong one. */
  const markRight = (answer: K): boolean => {
    const revealed = current.wrong.length > 0;
    setMarks({ ...current, right: answer });
    playMoment('right', soundEnabled);
    return revealed;
  };

  const markWrong = (answer: K): void => {
    setMarks({ ...current, wrong: [...current.wrong, answer] });
    playMoment('wrong', soundEnabled);
  };

  const markOf = (answer: K): AnswerMark | null => {
    if (current.right === answer) return 'right';
    if (current.wrong.includes(answer)) return 'wrong';
    if (showRight && answer === rightAnswer && current.right === null && current.wrong.length > 0) {
      return 'shown';
    }
    return null;
  };

  /** A marked button's state and look; `idleClass` is its look while unmarked. */
  const buttonProps = (answer: K, idleClass: string, markedClass = 'bg-white') => {
    const mark = markOf(answer);
    return {
      mark,
      'data-mark': mark ?? undefined,
      disabled: mark === 'wrong',
      className: mark ? `${markedClass} answer-mark answer-mark-${mark}` : idleClass,
    };
  };

  return {
    right: current.right,
    wrong: current.wrong,
    markRight,
    markWrong,
    markOf,
    buttonProps,
  };
}
