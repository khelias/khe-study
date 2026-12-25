/** What every help is given by the forest: what it brings to the book, whether it may be heard, and chance. */
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { playMoment } from '../../engine/audio';
import type { ForestAnimal, Kind, Part } from '../../engine/ownForest';
import type { Rested } from '../../engine/rested';
import { createRng } from '../../engine/rng';
import { useGameStore } from '../../stores/gameStore';
import type { RngFunction } from '../../types/game';
import { memoryOf } from './cast';

export interface Gain {
  id: ForestAnimal;
  part: Part;
}
export const GainContext = createContext<Gain | null>(null);
/** Whether the app may be heard. */
export const SoundContext = createContext(true);
/** Told when something goes wrong in a go, for then it was no help without a mistake. */
export const MissContext = createContext<() => void>(() => undefined);
/** What is heard then, and the go is told. */
export function useGoesWrong(soundEnabled: boolean): () => void {
  const miss = useContext(MissContext);
  return useCallback(() => {
    miss();
    playMoment('wrong', soundEnabled);
  }, [miss, soundEnabled]);
}
/** The screen as it is measured, one object as long as it stays the same. */
export const ScreenContext = createContext<object | null>(null);
/** The round's own series of random numbers. */
export const RngContext = createContext<RngFunction>(Math.random);

const seedFrom = (rng: RngFunction) => createRng(Math.floor(rng() * 2 ** 31));
/** Deals a go by whom the learner has not met lately in this kind of help, and notes whom it asks of. */
export function useDealt<T>(
  kind: Kind,
  deal: (rested: Rested, rng: RngFunction) => T,
  askedIn: (dealt: T) => readonly ForestAnimal[],
): T {
  const rng = useGoRng();
  const [dealt] = useState(() => deal(useGameStore.getState().restedFor('own_forest'), rng));
  const asked = askedIn(dealt).map(memoryOf(kind)).join(' ');
  useEffect(() => {
    useGameStore.getState().noteAsked('own_forest', asked.split(' '));
  }, [asked]);
  return dealt;
}
/** A series of its own for one go. */
export function useGoRng(): RngFunction {
  const rng = useContext(RngContext);
  const [own] = useState(() => seedFrom(rng));
  return own;
}
