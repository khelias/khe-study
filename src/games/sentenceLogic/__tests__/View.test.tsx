import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { hintsOffered, takeHint } from '../../../test/takeHint';
import type { Clue, Hiding } from '../../../engine/hideAndSeek';
import { usePlaySessionStore } from '../../../stores/playSessionStore';
import type { SentenceLogicProblem } from '../../../types/game';
import { SentenceLogicView } from '../View';

vi.mock('../../../engine/audio', () => ({
  playSound: vi.fn(),
  playMoment: vi.fn(),
  playRecording: vi.fn(),
  fetchRecording: vi.fn(),
}));
vi.mock('../../../components/world/pictureSet', async (original) => ({
  ...(await original<object>()),
  pictureSet: () => ({ fetch: () => [], image: () => undefined, useReady: () => true }),
}));

const HEAPS: Hiding[] = [
  { thing: 'rock', way: 'behind' },
  { thing: 'rock', way: 'on' },
  { thing: 'tree', way: 'under' },
  { thing: 'house', way: 'front' },
  { thing: 'stump', way: 'on' },
  { thing: 'toadstool', way: 'behind' },
];
const problem = (clues: Clue[] = [0, 1, 2, 3, 4].map((heap) => ({ heap }))) =>
  ({
    type: 'sentence_logic',
    uid: 'meadow',
    animals: ['hedgehog', 'owl', 'frog', 'duck', 'bear', 'snail'],
    tells: 'words' as SentenceLogicProblem['tells'],
    seek: { heaps: HEAPS, clues },
    hide: {
      heaps: HEAPS.slice(0, 5),
      looks: [
        [0, 2],
        [1, 3, 4],
        [0, 1, 2, 3],
        [0, 1],
        [2, 3],
      ],
    },
  }) satisfies SentenceLogicProblem;

const onAnswer = vi.fn();
const spendStars = vi.fn(() => true);
const show = (task = problem()) => {
  const view = (more = {}) => (
    <SentenceLogicView
      problem={task}
      onAnswer={onAnswer}
      soundEnabled
      stars={9}
      spendStars={spendStars}
      {...more}
    />
  );
  const { rerender } = render(view());
  return (more: object) => rerender(view(more));
};
const wait = (ms: number) => {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
};
const heap = (name: string) => screen.getByRole('button', { name });
const said = () => screen.getByRole('status').textContent;
const find = (name: string) => {
  fireEvent.click(heap(name));
  wait(1500);
};
const findAll = () => ['Kivi taga', 'Kivi peal', 'Puu all', 'Maja ees', 'Kännu peal'].forEach(find);

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  usePlaySessionStore.getState().resetSessionState();
});
afterEach(() => vi.useRealTimers());

describe('SentenceLogicView', () => {
  it('finds the animal where the sentence says, and asks for the next', () => {
    show();
    expect(said()).toBe('Siil on kivi taga.');
    fireEvent.click(heap('Kivi taga'));
    expect(onAnswer.mock.calls).toEqual([[true, { revealed: false, item: 'behind rock' }]]);
    expect(said()).toBe('Siil on kivi taga. Siin ma olen!');
    wait(1500);
    expect(said()).toBe('Öökull on kivi peal.');
    expect(screen.queryByRole('button', { name: 'Kivi taga' })).toBeNull();
  });

  it('shows who was in a wrong heap, covers it again, and a find after it is no first try', () => {
    show();
    fireEvent.click(heap('Maja ees'));
    expect(onAnswer.mock.calls).toEqual([[false, { revealed: false, item: 'behind rock' }]]);
    expect(said()).toContain('Mina olen part!');
    // While someone is out no other heap opens.
    fireEvent.click(heap('Kivi taga'));
    expect(onAnswer).toHaveBeenCalledTimes(1);
    wait(1700);
    expect(heap('Maja ees')).toBeInTheDocument();
    fireEvent.click(heap('Kivi taga'));
    expect(onAnswer).toHaveBeenLastCalledWith(true, { revealed: true, item: 'behind rock' });
  });

  it('shows a new player the place as a picture, and the fox and where it looks', () => {
    show({ ...problem(), tells: 'picture' });
    const prompt = () => screen.getByTestId('hide-prompt');
    const drawn = () => prompt().querySelectorAll('[data-place]').length;
    expect(prompt().textContent).toBe('');
    expect(drawn()).toBe(1);
    // A screen reader still has the sentence.
    expect(said()).toBe('Siil on kivi taga.');
    findAll();
    expect(prompt().textContent).toBe('Nüüd peida sina orav!');
    wait(1500);
    expect(prompt().textContent).toBe('Peida orav mujale!');
    expect(drawn()).toBe(2);
    expect(prompt().querySelectorAll('img[src*="magnifier"]')).toHaveLength(2);
  });

  it('puts the sentence by the picture, and then leaves only whom to find', () => {
    show({ ...problem(), tells: 'both' });
    const prompt = () => screen.getByTestId('hide-prompt');
    expect(prompt().textContent).toBe('Siil on kivi taga.');
    expect(prompt().querySelectorAll('[data-place]')).toHaveLength(1);
    cleanup();
    show();
    expect(prompt().textContent).toBe('Siil on kivi taga.');
    expect(prompt().querySelectorAll('[data-place]')).toHaveLength(0);
  });

  it('says what the place is not', () => {
    show(problem([{ heap: 0, not: ['toadstool'] }, ...[1, 2, 3, 4].map((i) => ({ heap: i }))]));
    expect(said()).toBe('Siil on millegi taga, aga mitte seene taga.');
  });

  it('says two places it is not', () => {
    const others = [1, 2, 3, 4].map((i) => ({ heap: i }));
    show(problem([{ heap: 0, not: ['toadstool', 'house'] }, ...others]));
    expect(said()).toBe('Siil on millegi taga, aga mitte seene taga ega maja taga.');
  });

  it.each<[Clue, string]>([
    [{ heap: 1, not: ['stump'] }, 'Öökull on millegi peal, aga mitte kännu peal.'],
    [
      { heap: 0, tale: { kind: 'moved', from: 2, nowFirst: false } },
      'Enne oli siil puu all. Nüüd on ta kivi taga.',
    ],
    [
      { heap: 0, tale: { kind: 'moved', from: 2, nowFirst: true } },
      'Nüüd on siil kivi taga. Enne oli ta puu all.',
    ],
    [
      { heap: 0, tale: { kind: 'chain', from: 2, then: 3 } },
      'Siil oli puu all. Siis läks ta maja ette. Sealt läks ta kivi taha.',
    ],
    [
      { heap: 0, tale: { kind: 'follow', other: 3 } },
      'Part oli kivi taga. Siis läks ta maja ette. Siil läks sinna, kus part oli enne. Leia siil!',
    ],
    [
      { heap: 0, tale: { kind: 'swap', other: 3 } },
      'Part oli kivi taga. Siil oli maja ees. Siis vahetasid nad kohad. Leia siil!',
    ],
  ])('tells of %j', (clue, words) => {
    const others = [0, 1, 2, 3, 4].filter((i) => i !== clue.heap).map((i) => ({ heap: i }));
    show(problem([clue, ...others]));
    expect(said()).toBe(words);
  });

  it('lets the child hide, and the fox look only where it said', () => {
    show();
    findAll();
    expect(said()).toBe('Nüüd peida sina orav!');
    wait(1500);
    expect(said()).toBe('Rebane vaatab kivi taha ja puu alla. Peida orav mujale!');
    fireEvent.click(heap('Maja ees'));
    expect(onAnswer).toHaveBeenCalledTimes(5);
    wait(5600);
    expect(onAnswer).toHaveBeenCalledTimes(6);
    expect(onAnswer).toHaveBeenLastCalledWith(true, undefined);
    expect(said()).toBe('Rebane ei leidnud oravat!');
    wait(3600);
    expect(said()).toContain('Rebane vaatab kivi peale, maja ette ja kännu peale.');
  });

  it('catches the squirrel where the fox said it would look, and lets it hide again', () => {
    show();
    findAll();
    wait(1500);
    fireEvent.click(heap('Puu all'));
    wait(5000);
    expect(onAnswer).toHaveBeenLastCalledWith(false, undefined);
    expect(said()).toBe('Rebane leidis orava üles! Ta vaatas puu alla.');
    wait(2700);
    expect(said()).toBe('Peida orav uuesti!');
  });

  it('stays as it is once the round is lost', () => {
    show();
    usePlaySessionStore.setState({ round: { status: 'lost' } as never });
    fireEvent.click(heap('Maja ees'));
    wait(5000);
    expect(said()).toContain('Mina olen part!');
  });

  it('blows half of the wrong heaps away for a star, once a task', () => {
    show();
    takeHint('blow_leaves');
    expect(spendStars).toHaveBeenCalledWith(1);
    expect(screen.getAllByTestId('hide-heap')).toHaveLength(3);
    expect(heap('Kivi taga')).toBeInTheDocument();
    expect(hintsOffered()).toEqual([]);
    find('Kivi taga');
    expect(screen.getAllByTestId('hide-heap')).toHaveLength(5);
    expect(hintsOffered()).toEqual(['blow_leaves']);
  });

  it('gives the focus to a heap again after one opened by a key', () => {
    show();
    heap('Maja ees').focus();
    fireEvent.click(heap('Maja ees'), { detail: 0 });
    expect(document.body).toHaveFocus();
    wait(1700);
    expect(screen.getAllByTestId('hide-heap')).toContain(document.activeElement);
  });

  it('leaves the fox by the squirrel it caught, whatever is drawn anew', () => {
    const change = show();
    findAll();
    wait(1500);
    fireEvent.click(heap('Puu all'));
    wait(4200);
    const fox = () => screen.getByTestId('hide-fox').style.transform;
    const there = fox();
    expect(there).not.toContain('translate(-');
    change({ stars: 3 });
    expect(fox()).toBe(there);
  });

  it('holds still under a sheet', () => {
    const change = show();
    fireEvent.click(heap('Kivi taga'));
    change({ paused: true });
    wait(20_000);
    expect(said()).toContain('Siin ma olen!');
    fireEvent.click(heap('Kivi peal'));
    expect(onAnswer).toHaveBeenCalledTimes(1);
    change({ paused: false });
    wait(1500);
    expect(said()).toBe('Öökull on kivi peal.');
  });
});
