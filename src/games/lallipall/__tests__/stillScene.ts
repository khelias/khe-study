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
  gild: () => undefined,
  bounce: () => undefined,
  feast: () => undefined,
  expect: () => undefined,
  bring: () => undefined,
  open: () => undefined,
  trail: () => undefined,
  peek: () => undefined,
  restand: () => undefined,
  leave: () => undefined,
  cover: () => undefined,
  locate: ({ x, y }) => ({ x: 100 + x, y: 400 - y }),
  cast: () => undefined,
  portrait: (who) => `data:${who}`,
  under: () => ({ x: 10, y: 1, z: 0 }),
  dispose: () => undefined,
});
