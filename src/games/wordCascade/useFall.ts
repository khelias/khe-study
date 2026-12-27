/**
 * A round of Sõnakosk: moves the fall of leaves on (`engine/leafFall.ts`), leads the squirrel after a
 * finger, the mouse or the arrow keys, and gives each word's answer.
 */
import { callOut, useVoices } from '../../components/animals/voices';
import { playMoment, playSound } from '../../engine/audio';
import {
  freshFall,
  refitFall,
  stepFall,
  type Fall,
  type FallAim,
  type FallHappening,
} from '../../engine/leafFall';
import { useLiveRound } from '../../hooks/useLiveRound';
import { usePlaySessionStore } from '../../stores/playSessionStore';
import type { WordCascadeProblem } from '../../types/game';
import type { GameViewProps } from '../registry';

/** How long a note about what went wrong is read. */
const NOTE_S = 2.4;

export interface Note {
  what: 'wrong' | 'prick' | 'steal';
  letter: string;
  left: number;
}

/** What the picture changes on: which leaves there are, and how the squirrel stands. */
const lookOf = ({ leaves, speed, way, stun, bird, led }: Fall): string =>
  [
    leaves.map(({ id }) => id).join(),
    Math.abs(speed) > 40,
    way,
    stun > 0,
    bird?.way,
    bird?.has?.id,
    led,
  ].join(' ');

export function useFall(
  problem: WordCascadeProblem,
  {
    ready,
    paused,
    soundEnabled,
    onAnswer,
  }: {
    ready: boolean;
    paused: boolean;
    soundEnabled: boolean;
    onAnswer: GameViewProps['onAnswer'];
  },
  paint: (world: Fall, seconds: number) => void,
) {
  useVoices(['magpie']);
  const tell = (world: Fall, happening: FallHappening) => {
    const item = problem.words[world.word]!.word;
    switch (happening.what) {
      case 'catch':
        playSound('tap', soundEnabled);
        return show({ note: null, caught: world.ids++ });
      case 'done':
        playMoment('right', soundEnabled);
        show({ note: null, caught: world.ids++ });
        return onAnswer(true, { item, revealed: world.missed });
      case 'wrong':
        playMoment('wrong', soundEnabled);
        show({ note: { what: 'wrong', letter: happening.letter, left: NOTE_S } });
        return onAnswer(false, { item });
      case 'prick':
        playSound('wrong', soundEnabled);
        return show({ note: { what: 'prick', letter: '', left: NOTE_S } });
      case 'steal':
        return show({ note: { what: 'steal', letter: '', left: NOTE_S } });
      case 'bird':
        return void callOut('magpie', soundEnabled);
      case 'deal':
        usePlaySessionStore.getState().restartProblemTimer();
        return show({ note: null });
      case 'fall':
        playSound('leaves', soundEnabled);
        return show();
    }
  };

  const { shown, show, meet, lead, worldRef, nowRef, aimRef, rngRef, secondsRef } = useLiveRound<
    Fall,
    NonNullable<FallAim>,
    { note: Note | null; caught: number }
  >({
    problem,
    ready,
    paused,
    atOnce: true,
    more: { note: null, caught: 0 },
    fresh: (field) => freshFall(problem, field),
    refit: refitFall,
    begun: ({ time }) => time > 0,
    byKeys: (x) => ({ way: Math.sign(x) }),
    tick: (world, dt) => {
      const before = lookOf(world);
      for (const happening of stepFall(world, problem, dt, aimRef.current, rngRef.current)) {
        tell(world, happening);
      }
      const { note } = nowRef.current;
      if (note) {
        note.left -= dt;
        if (note.left <= 0) show({ note: null });
      }
      if (before !== lookOf(world)) show();
    },
    paint,
  });

  return {
    shown,
    meet,
    lead,
    worldRef,
    secondsRef,
    /** Shows the next letter, if it is not there yet and `pay` goes through. */
    tellNext: (pay: () => boolean) => {
      const world = worldRef.current;
      if (!world || paused || world.rest > 0 || world.told || !pay()) return;
      world.told = true;
      show();
    },
  };
}
