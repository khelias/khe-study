/**
 * Oma mets in the lit world (ADR 0008): the learner's forest, where three animals at a time ask for help.
 * Each help is a short game and brings its animal a part of its page in the forest book. The forest
 * goes through its year by the helps and stays the learner's; a round is three helps.
 */
import React, { useEffect, useRef, useState } from 'react';
import { hushCall, useHush } from '../../components/animals/voices';
import {
  isNight,
  seasonOf,
  withOaks,
  YEAR,
  type ForestAnimal,
  type Kind,
  type Need,
} from '../../engine/ownForest';
import { createRng } from '../../engine/rng';
import { STAGE, stageOf } from '../../learner';
import { useGameStore } from '../../stores/gameStore';
import { usePlaySessionStore } from '../../stores/playSessionStore';
import type { OwnForestProblem } from '../../types/game';
import type { GameViewProps } from '../registry';
import { Beaver } from './Beaver';
import { Glide } from './Glide';
import { GainContext, MissContext, RngContext, SoundContext, type Gain } from './Help';
import { Home } from './Home';
import { Honey } from './Honey';
import { Hungry } from './Hungry';
import { Hunt } from './Hunt';
import { Jay } from './Jay';
import { Mole } from './Mole';
import { gainOf, helped, isOpen, levelOf, met, movedOn, opened } from './needs';
import { Riddle } from './Riddle';
import { Search } from './Search';
import { Storm } from './Storm';
import { Trail } from './Trail';
import { Voice } from './Voice';
import { Young } from './Young';
import './forest.css';

interface OwnForestViewProps extends Omit<GameViewProps, 'problem'> {
  problem: OwnForestProblem;
}

/** What is being played; its level stays as it was when it began, though the help itself raises it. */
interface Play {
  need: Need;
  gain: Gain | null;
  go: number;
  level: number;
  first: boolean;
}

export const OwnForestView: React.FC<OwnForestViewProps> = ({
  problem: { uid, level, seed },
  onAnswer,
  soundEnabled,
}) => {
  const [rng] = useState(() => createRng(seed));
  const forest = useGameStore((state) => state.activeLearnerProfile.forest);
  const reads = useGameStore((state) => stageOf(state.activeLearnerProfile) !== STAGE.kindergarten);
  const change = useGameStore((state) => state.changeForest);
  const locked = usePlaySessionStore((state) => state.round?.status !== 'playing');
  const [play, setPlay] = useState<Play | null>(null);
  /** The go whose help has been counted, and whether the round still has to hear of one. */
  const counted = useRef(-1);
  const untold = useRef(false);
  const missed = useRef(false);
  const [miss] = useState(() => () => {
    missed.current = true;
  });

  useHush(soundEnabled);
  useEffect(() => {
    // The round goes on from its helps when the child comes back.
    usePlaySessionStore.getState().keep('round', uid, true);
    const now = new Date();
    const month = now.getMonth() + 1;
    const dark = isNight({ month, hour: now.getHours() + now.getMinutes() / 60 });
    change((one) => opened(one, month, dark, rng, reads));
  }, [uid, rng, reads, change]);
  if (!isOpen(forest)) return null;

  const step = forest.step ?? 0;
  const begin = (need: Need) => {
    // A help that is still to be told of keeps how it went when it is played once more.
    if (!untold.current) missed.current = false;
    usePlaySessionStore.getState().startTask();
    setPlay((now) => ({
      need,
      gain: gainOf(forest, need),
      go: (now?.go ?? counted.current) + 1,
      level: levelOf(forest, need.kind, level),
      first: !forest.helps[need.kind],
    }));
  };
  if (!play)
    return (
      <SoundContext value={soundEnabled}>
        <RngContext value={rng}>
          <Home
            // Each season has its own pictures to wait for.
            key={seasonOf(YEAR[step]!.month)}
            forest={forest}
            soundEnabled={soundEnabled}
            locked={locked}
            onMeet={(id) => change((one) => met(one, [id]))}
            onBegin={begin}
            onMoveOn={() => change((one) => movedOn(one, rng, reads))}
          />
        </RngContext>
      </SoundContext>
    );

  const { need, gain, go, first } = play;
  const { id, kind } = need;
  const common = {
    level: play.level,
    soundEnabled,
    onAgain: () => begin(need),
    onQuit: () => {
      hushCall();
      counted.current = Math.max(counted.current, go);
      setPlay(null);
      // Only now, for the round's end would cover what the last help brought.
      if (untold.current) onAnswer(true, { revealed: missed.current });
      untold.current = false;
    },
    onHelped: (found?: readonly ForestAnimal[]) => {
      if (counted.current >= go) return;
      counted.current = go;
      untold.current = true;
      if (!gain) setPlay({ ...play, gain: gainOf(forest, need, found) });
      change((one) => helped(one, need, found));
    },
  };
  const asked = { ...common, id, step, first };
  const own = { ...common, step, first };
  const games: Record<Kind, () => React.ReactNode> = {
    tracks: () => <Trail {...asked} />,
    young: () => <Young {...asked} />,
    storm: () => <Storm {...asked} />,
    hungry: () => <Hungry {...asked} />,
    riddle: () => <Riddle {...asked} />,
    voice: () => <Voice {...asked} />,
    night: () => (
      <Search
        {...common}
        id={id}
        month={YEAR[step]!.month}
        onMet={(ids) => change((one) => met(one, ids))}
      />
    ),
    hunt: () => <Hunt {...own} />,
    glide: () => <Glide {...own} />,
    dig: () => <Mole {...own} />,
    honey: () => <Honey {...own} />,
    dam: () => <Beaver {...common} onHeld={() => change((one) => ({ ...one, lodge: true }))} />,
    acorns: () => <Jay {...common} onGrown={(count) => change((one) => withOaks(one, count))} />,
  };
  return (
    // A help takes the whole screen, the game's bar too; its own way out leads back to the forest.
    <div data-testid="deed" className="absolute inset-0 isolate z-30">
      <SoundContext value={soundEnabled}>
        <RngContext value={rng}>
          <MissContext value={miss}>
            <GainContext key={go} value={gain}>
              {games[kind]()}
            </GainContext>
          </MissContext>
        </RngContext>
      </SoundContext>
    </div>
  );
};
