import type { Meadow } from '../src/engine/snakeMeadow';
import type { MathSnakeProblem } from '../src/types/game';
import type { Page } from './fixtures';

/**
 * Leads the snake with a finger as a child who knows the answers does; in task `errs` to a wrong apple
 * first, and with `until` only to the first task's `big` apple or its `apples`.
 */
export const playForMe = (page: Page, { errs = -1, until = '' } = {}) =>
  page.evaluate(
    async ({ errs, until }) => {
      const load = <T>(path: string) => import(/* @vite-ignore */ `/src/${path}`) as Promise<T>;
      const { usePlaySessionStore, keptOf } = await load<
        typeof import('../src/stores/playSessionStore')
      >('stores/playSessionStore.ts');
      const { leadSnake } =
        await load<typeof import('../src/test/snakePlayer')>('test/snakePlayer.ts');
      const look = () => {
        requestAnimationFrame(look);
        const { problem, round } = usePlaySessionStore.getState();
        const meadow = document.querySelector('[data-testid="snake-meadow"]');
        const head = document.querySelector('[data-testid="snake-head"]')?.getBoundingClientRect();
        const world = problem && keptOf<Meadow>('round', problem.uid);
        if (!meadow || !head || !world || round?.status !== 'playing') return;
        if (until === 'big' ? world.big : until && world.apples.length > 0) return;
        const wrong = world.task === errs && !world.missed;
        const aim = leadSnake(world, problem as MathSnakeProblem, wrong);
        if (!aim || !('way' in aim)) return;
        const finger = {
          bubbles: true,
          pointerId: 1,
          pointerType: 'touch',
          clientX: head.x + Math.cos(aim.way) * 90,
          clientY: head.y + Math.sin(aim.way) * 90,
        };
        meadow.dispatchEvent(new PointerEvent('pointerdown', finger));
      };
      look();
    },
    { errs, until },
  );
