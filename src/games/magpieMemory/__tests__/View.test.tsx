import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { voiceUrl } from '../../../components/animals/voices';
import { playRecording, playSound } from '../../../engine/audio';
import type { HiddenBoard, HiddenFace, MagpieSkill } from '../../../engine/magpieMemory';
import { createRound } from '../../../engine/round';
import { usePlaySessionStore } from '../../../stores/playSessionStore';
import { takeHint } from '../../../test/takeHint';
import { MagpieMemoryView } from '../View';

vi.mock('../../../engine/audio', () => ({
  playSound: vi.fn(),
  playMoment: vi.fn(),
  playSinger: vi.fn(),
  playRecording: vi.fn(),
  fetchRecording: vi.fn(),
}));
vi.mock('../../../components/world/pictureSet', async (original) => ({
  ...(await original<object>()),
  pictureSet: () => ({ fetch: () => [], image: () => undefined, useReady: () => true }),
}));

const face = (pair: number, kind: 'text' | 'sum', it: string): HiddenFace => ({
  pair,
  kind,
  text: it,
  name: it,
});
/** Heaps 1 and 2, 3 and 4 and so on are pairs. */
const SUMS: HiddenBoard = [2, 3, 4, 5].flatMap((answer, pair) => [
  face(pair, 'sum', `1 + ${answer - 1}`),
  face(pair, 'text', String(answer)),
]);
const FROGS: HiddenBoard = [
  { pair: 0, kind: 'picture', text: '🐸', name: 'konn' },
  { pair: 0, kind: 'text', text: 'KONN', name: 'konn' },
  ...SUMS.slice(2),
];
const NOTHING: MagpieSkill = { recalls: 0, swapsEvery: 99 };

const onAnswer = vi.fn();
const spendStars = vi.fn(() => true);
const show = (
  boards: HiddenBoard[],
  skill = NOTHING,
  type: 'memory_math' | 'picture_pairs' = 'memory_math',
  watches = true,
) => {
  const problem = { type, uid: 'duel', boards, skill, seed: 5 };
  const view = (more = {}) => (
    <MagpieMemoryView
      problem={problem}
      onAnswer={onAnswer}
      soundEnabled
      stars={9}
      spendStars={spendStars}
      {...more}
    />
  );
  const { rerender } = render(view());
  // The magpie shows a pair first; a board left halfway has none of it.
  if (watches && said()?.startsWith('Vaata hoolega!')) wait(SHOWN);
  return (more: object) => rerender(view(more));
};
const wait = (ms: number) => {
  for (let past = 0; past < ms; past += 100) {
    act(() => {
      vi.advanceTimersByTime(100);
    });
  }
};
const heap = (n: number) => screen.getByTestId(`heap-${n - 1}`);
const look = (...heaps: number[]) => heaps.forEach((n) => fireEvent.click(heap(n)));
const said = () => screen.getByRole('status').textContent;
const shut = () => screen.queryAllByRole('button', { name: /^Hunnik/ }).length;
const pile = (who: 'child' | 'magpie') => screen.getByTestId(`pile-${who}`).children.length;
const [TAKEN, SEEN, SHOWN] = [1700, 1600, 5200];
/** The magpie's whole turn when it finds nothing. */
const ITS_TURN = 5500;

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  usePlaySessionStore.getState().resetSessionState();
});
afterEach(() => vi.useRealTimers());

describe('MagpieMemoryView', () => {
  it('begins with the magpie turning over a pair, which is covered again and not remembered', () => {
    show([SUMS], { recalls: 1, swapsEvery: 99 }, 'memory_math', false);
    expect(said()).toContain('Harakas näitab üht paari.');
    look(1);
    expect(shut()).toBe(8);
    wait(3300);
    expect(said()).toContain('Siin on paar. Jäta meelde!');
    const up = screen
      .getAllByTestId(/^heap-/)
      .filter((one) => !/^Hunnik/.test(one.getAttribute('aria-label')!));
    expect(up).toHaveLength(2);
    expect(up[0]!.dataset.qaPair).toBe(up[1]!.dataset.qaPair);
    wait(2000);
    expect(said()).toContain('Leia paarid!');
    expect(shut()).toBe(8);
    expect(pile('magpie')).toBe(0);
  });

  it('gives a found pair to the child, who goes on, and wins the board', () => {
    show([SUMS]);
    expect(said()).toContain('Leia paarid!');
    look(1, 2);
    expect(said()).toContain('1 + 1 = 2 Leidsid paari!');
    wait(TAKEN);
    expect(said()).toBe('Käi veel!');
    expect(shut()).toBe(6);
    expect(pile('child')).toBe(1);
    expect(screen.getByTestId('pairs-child')).toHaveTextContent('1');
    expect(screen.getByTestId('pairs-child')).toHaveClass('bg-sun');
    expect(screen.getByTestId('pairs-magpie')).toHaveTextContent('0');
    for (const pair of [2, 3, 4]) {
      look(2 * pair - 1, 2 * pair);
      wait(TAKEN);
    }
    expect(onAnswer.mock.calls).toEqual([
      [true, { revealed: false, met: ['1 + 1', '1 + 2', '1 + 3', '1 + 4'] }],
    ]);
    expect(said()).toBe('Sina võitsid! Sinul 4, harakal 0');
  });

  it('keeps a pair of two sums as their answer', () => {
    const sums = ['8 + 5', '6 + 7'].map((it) => ({ ...face(0, 'sum', it), answer: '13' }));
    show([[...sums, ...SUMS.slice(2)]]);
    look(1, 2);
    expect(said()).toContain('8 + 5 = 6 + 7 Leidsid paari!');
    wait(TAKEN);
    expect(screen.getByTestId('pile-child').textContent).toBe('13');
  });

  it('covers two that are no pair, costs nothing, and gives the magpie its turn', () => {
    show([SUMS]);
    look(1, 3);
    expect(said()).toBe('See ei ole paar. 1 + 1, 1 + 2');
    // A third heap stays shut meanwhile.
    look(5);
    expect(shut()).toBe(6);
    wait(SEEN);
    expect(said()).toContain('Haraka kord!');
    expect(shut()).toBe(8);
    look(5);
    expect(shut()).toBe(8);
    wait(1200);
    expect(shut()).toBe(7);
    expect(onAnswer).not.toHaveBeenCalled();
  });

  it('is lost when the magpie finds more, and lays the next board for the life it cost', () => {
    usePlaySessionStore.setState({ round: createRound({ kind: 'board', size: 1 }) });
    show([SUMS, FROGS], { recalls: 1, swapsEvery: 99 });
    // It remembers all it sees, and the child never finds a pair.
    for (let turn = 0; turn < 12 && onAnswer.mock.calls.length === 0; turn++) {
      const left = screen.queryAllByRole('button', { name: /^Hunnik/ });
      const qa = (button: HTMLElement) => button.dataset.qaPair;
      const [first] = left;
      const other = left.find((button) => first && qa(button) !== qa(first));
      if (/Sinu kord|Leia|Käi veel/.test(said() ?? '') && first && other) {
        fireEvent.click(first);
        fireEvent.click(other);
      }
      wait(SEEN + 4 * ITS_TURN);
    }
    expect(onAnswer.mock.calls).toEqual([[false, { met: expect.any(Array) }]]);
    wait(3000);
    expect(said()).toBe('Leia paarid! Proovi uute hunnikutega!');
    expect(shut()).toBe(8);
  });

  it('gives the child the turn, not another go, when a board is left while the magpie goes on', () => {
    usePlaySessionStore.setState({ round: createRound({ kind: 'board', size: 1 }) });
    show([SUMS], { recalls: 1, swapsEvery: 99 });
    for (let past = 0; past < 90000 && pile('magpie') === 0; past += 100) {
      if (/Leia|Sinu kord/.test(said() ?? '')) look(1, 3);
      wait(100);
    }
    expect(pile('magpie')).toBe(1);
    cleanup();
    show([SUMS], { recalls: 1, swapsEvery: 99 });
    expect(said()).toBe('Sinu kord!');
  });

  it('has the magpie fly home once, also when the child is quick', () => {
    show([SUMS]);
    look(1, 3);
    for (let past = 0; past < 20000 && said() !== 'Sinu kord!'; past += 100) wait(100);
    const bird = () => document.querySelector<HTMLElement>('[data-bird]')!.style.transform;
    look(1, 2);
    wait(300);
    const home = bird();
    wait(TAKEN);
    expect(said()).toBe('Käi veel!');
    expect(bird()).toBe(home);
  });

  it('swaps two heaps in sight, whose names stay with their places', () => {
    show([SUMS], { recalls: 0, swapsEvery: 1 });
    look(1, 3);
    for (let past = 0; past < 20000 && !/ümber/.test(said() ?? ''); past += 100) wait(100);
    expect(said()).toBe('Vaata hoolega! Harakas tõstab kaks hunnikut ümber.');
    const pairs = () => screen.getAllByTestId(/^heap-/).map((button) => button.dataset.qaPair);
    const before = pairs();
    wait(1500);
    expect(document.querySelectorAll('[data-heap][style*="translate"]')).toHaveLength(2);
    wait(3000);
    expect(said()).toBe('Sinu kord!');
    expect(document.querySelectorAll('[data-heap][style*="translate"]')).toHaveLength(0);
    expect(pairs().slice().sort()).toEqual(before.slice().sort());
  });

  it('shows a pair for a star, and then it counts as helped', () => {
    show([SUMS]);
    look(3);
    takeHint('reveal_pair');
    expect(spendStars).toHaveBeenCalledWith(1);
    expect(heap(4)).toHaveAccessibleName('3');
    wait(2200);
    // The one the child turned over stays.
    expect(heap(3)).toHaveAccessibleName('1 + 2');
    expect(heap(4)).toHaveAccessibleName('Hunnik 4');
    look(4);
    wait(TAKEN);
    for (const pair of [1, 3, 4]) {
      look(2 * pair - 1, 2 * pair);
      wait(TAKEN);
    }
    expect(onAnswer.mock.calls).toEqual([[true, expect.objectContaining({ revealed: true })]]);
  });

  it('has an animal sing when its leaves fly off, and stops under a sheet', () => {
    const again = show([FROGS], NOTHING, 'picture_pairs');
    look(1);
    expect(playRecording).toHaveBeenCalledWith(voiceUrl('frog'), true);
    look(3);
    again({ paused: true });
    wait(5000);
    expect(said()).toContain('See ei ole paar.');
    again({ paused: false });
    wait(SEEN);
    expect(said()).toContain('Haraka kord!');
    vi.mocked(playSound).mockClear();
    again({ paused: true });
    wait(5000);
    expect(playSound).not.toHaveBeenCalled();
  });

  it('goes on where a board was left, on the child’s turn, with what was found', () => {
    usePlaySessionStore.setState({ round: createRound({ kind: 'board', size: 1 }) });
    const comeBack = () => {
      cleanup();
      show([SUMS]);
    };
    show([SUMS]);
    look(1, 2);
    comeBack();
    expect(pile('child')).toBe(1);
    look(3);
    comeBack();
    expect(heap(3)).toHaveAccessibleName('1 + 2');
    look(5);
    wait(SEEN + 1000);
    comeBack();
    expect(shut()).toBe(6);
    look(3, 4);
    expect(said()).toContain('1 + 2 = 3');
  });

  it('shows a new child a heap to look under', () => {
    usePlaySessionStore.setState({ firstMove: true });
    show([SUMS]);
    const hand = () => document.querySelectorAll<HTMLElement>('[data-first-move="from"]');
    expect(hand()).toHaveLength(1);
    const pair = hand()[0]!.dataset.qaPair;
    fireEvent.click(hand()[0]!);
    // And then the one that goes with it.
    expect(hand()).toHaveLength(1);
    expect(hand()[0]!.dataset.qaPair).toBe(pair);
    fireEvent.click(hand()[0]!);
    expect(said()).toContain('Leidsid paari!');
  });
});
