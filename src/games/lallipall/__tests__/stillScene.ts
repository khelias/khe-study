import type { Scene } from '../stage/scene';

/** The stage without its pictures: the physics and the clock run as they do in the game. */
export const stillScene = (): Scene => ({
  resize: () => undefined,
  lay: () => undefined,
  remember: () => undefined,
  react: () => undefined,
  draw: () => undefined,
  wear: () => undefined,
  jumper: () => undefined,
  confetti: () => undefined,
  bounce: () => undefined,
  leave: () => undefined,
  locate: ({ x, y }) => ({ x: 100 + x, y: 400 - y }),
  dispose: () => undefined,
});
