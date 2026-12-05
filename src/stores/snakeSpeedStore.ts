import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { SNAKE_SPEEDS, scaleSnakeStepMs, type SnakeSpeed } from '../engine/mathSnake';

interface SnakeSpeedState {
  speed: SnakeSpeed;
  /** The next speed in the snail, walk, hare order. */
  cycleSpeed: () => void;
}

/** How fast the snake crawls is the device's own pick, as the sound switch is. */
export const useSnakeSpeedStore = create<SnakeSpeedState>()(
  persist(
    (set) => ({
      speed: 'normal',
      cycleSpeed: () =>
        set((state) => ({
          speed:
            SNAKE_SPEEDS[(SNAKE_SPEEDS.indexOf(state.speed) + 1) % SNAKE_SPEEDS.length] ?? 'normal',
        })),
    }),
    {
      name: 'khe_study_snake_speed',
      partialize: (state) => ({ speed: state.speed }),
      merge: (persisted, current) => {
        const speed = (persisted as { speed?: unknown } | undefined)?.speed;
        return {
          ...current,
          speed: SNAKE_SPEEDS.find((s) => s === speed) ?? current.speed,
        };
      },
    },
  ),
);

/** A step's time at the speed the child has picked. */
export const pickedStepMs = (stepMs: number): number =>
  scaleSnakeStepMs(stepMs, useSnakeSpeedStore.getState().speed);
