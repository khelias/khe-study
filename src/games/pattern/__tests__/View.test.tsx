import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { playSinger, playSound } from '../../../engine/audio';
import { createRound } from '../../../engine/round';
import type { Singer, SongTask } from '../../../engine/songTrain';
import { usePlaySessionStore } from '../../../stores/playSessionStore';
import { takeHint } from '../../../test/takeHint';
import { PatternView } from '../View';

vi.mock('../../../engine/audio', () => ({
  playSound: vi.fn(),
  playMoment: vi.fn(),
  playSinger: vi.fn(),
}));
vi.mock('../../../components/world/pictureSet', async (original) => ({
  ...(await original<object>()),
  pictureSet: () => ({ fetch: () => [], image: () => undefined, useReady: () => true }),
}));

const song = (row: string): Singer[] =>
  [...row].map((c) => ({ k: 'bear', p: 'duck', h: 'mouse' })[c] as Singer);
const fill: SongTask = { kind: 'fill', right: song('kpkpkpkp'), empty: [6, 7] };
const swap: SongTask = { kind: 'swap', right: song('kphkphkp'), bad: 4, now: 'bear' };

const onAnswer = vi.fn();
const spendStars = vi.fn(() => true);
const show = (...tasks: SongTask[]) => {
  const view = (more = {}) => (
    <PatternView
      problem={{ type: 'pattern', uid: 'songs', tasks }}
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
  for (let past = 0; past < ms; past += 100) {
    act(() => {
      vi.advanceTimersByTime(100);
    });
  }
};
const tap = (...names: string[]) =>
  names.forEach((name) => fireEvent.click(screen.getByRole('button', { name })));
const help = () => takeHint('show_place');
const said = () => screen.getByRole('status').textContent;
const cars = () => screen.getAllByTestId('train-car').map((car) => car.getAttribute('aria-label'));
const [LISTENS, LAP] = [4200, 4700];

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  usePlaySessionStore.getState().resetSessionState();
});
afterEach(() => vi.useRealTimers());

describe('PatternView', () => {
  it('sings the train that came, and asks who is missing', () => {
    show(fill);
    expect(said()).toContain('Kuula laulu!');
    expect(cars()[0]).toBe('1. vagun: karu');
    expect(cars()[7]).toBe('8. vagun on tühi');
    wait(LISTENS);
    expect(vi.mocked(playSinger).mock.calls.map(([who]) => who)).toEqual(song('kpkpkp'));
    expect(said()).toBe('Kes on puudu?');
    expect(screen.getByRole('button', { name: 'Sõida!' })).toBeDisabled();
  });

  it('takes a song that fits round the clearing, and then lets the child make its own', () => {
    show(fill, fill, fill, fill, swap);
    for (let train = 0; train < 4; train++) {
      // Who knows it already need not hear it to the end.
      tap('karu', 'part', 'Sõida!');
      expect(onAnswer).toHaveBeenCalledTimes(train);
      wait(LAP);
      expect(onAnswer).toHaveBeenLastCalledWith(true, undefined);
      expect(said()).toBe('Laul klapib!');
      wait(1300);
    }
    expect(said()).toBe('Tee oma laul!');
    tap('öökull', 'Sõida!');
    wait(LAP);
    expect(onAnswer).toHaveBeenCalledTimes(4);
    tap('Edasi');
    expect(cars()[0]).toBe('1. vagun: karu');
    wait(LISTENS);
    expect(said()).toBe('Harakas teeb vempe!');
  });

  it('lets the child sing freely at any train to fill, which then comes back as it was', () => {
    show(fill, fill, fill, fill, swap);
    tap('karu', 'Tee oma laul!');
    expect(cars().every((name) => name?.endsWith('on tühi'))).toBe(true);
    expect(said()).toBe('Tee oma laul!');
    tap('öökull', 'Sõida!');
    wait(LAP);
    expect(onAnswer).not.toHaveBeenCalled();
    tap('Edasi');
    expect(said()).toBe('Kes on puudu?');
    expect(cars().slice(6)).toEqual(['7. vagun: karu', '8. vagun on tühi']);
    tap('part', 'Sõida!');
    wait(LAP);
    expect(onAnswer.mock.calls).toEqual([[true, undefined]]);
  });

  it('halts at the first wrong singer for a life, and leaves those who are right on the train', () => {
    show(fill);
    tap('karu', 'karu');
    // One that is taken back costs nothing.
    tap('8. vagun: karu', 'karu', 'Sõida!');
    wait(4000);
    expect(onAnswer.mock.calls).toEqual([[false]]);
    expect(playSinger).toHaveBeenLastCalledWith('bear', true, true);
    expect(said()).toBe('Laul läks sassi!');
    wait(3000);
    expect(said()).toBe('Kes on puudu?');
    expect(cars().slice(6)).toEqual(['7. vagun: karu', '8. vagun on tühi']);
    tap('part', 'Sõida!');
    wait(LAP);
    expect(onAnswer).toHaveBeenLastCalledWith(true, { revealed: true });
  });

  it('marks the way off for the hand once every car is taken', () => {
    show(fill);
    tap('karu');
    expect(document.querySelector('[data-nudge]')).toBeNull();
    tap('karu');
    expect(document.querySelector('[data-nudge]')).toHaveAccessibleName('Sõida!');
  });

  it('stays where it halted when that was the last life', () => {
    show(fill);
    tap('part', 'part', 'Sõida!');
    act(() =>
      usePlaySessionStore.setState({
        round: { ...createRound({ kind: 'tasks', size: 7 }), status: 'lost' },
      }),
    );
    wait(9000);
    expect(said()).toBe('Laul läks sassi!');
  });

  it('has the magpie swap one under the leaves, and asks who it was', () => {
    show(swap);
    wait(LISTENS);
    expect(playSound).toHaveBeenCalledWith('magpie', true);
    wait(2400);
    expect(said()).toBe('Kes on vales vagunis?');
    expect(cars()[4]).toBe('5. vagun: karu');
    tap('1. vagun: karu');
    expect(onAnswer.mock.calls).toEqual([[false]]);
    expect(said()).toBe('Siin on karu õiges kohas.');
    // It says so first.
    tap('5. vagun: karu');
    expect(onAnswer).toHaveBeenCalledTimes(1);
    wait(1600);
    tap('5. vagun: karu');
    expect(onAnswer).toHaveBeenLastCalledWith(true, { revealed: true });
    expect(said()).toBe('Siia käib part!');
    wait(1000);
    expect(cars()[4]).toBe('5. vagun: part');
  });

  it('seats one who belongs for a star, and tells some who are right after a swap', () => {
    show(fill);
    help();
    expect(spendStars).toHaveBeenCalledWith(1);
    expect(cars().slice(6)).toEqual(['7. vagun: karu', '8. vagun on tühi']);
    help();
    tap('Sõida!');
    wait(LAP);
    expect(onAnswer).toHaveBeenLastCalledWith(true, { revealed: true });
  });

  it('lets a singer close its mouth after its note', () => {
    show(fill);
    wait(LISTENS);
    tap('karu');
    const sings = () => document.querySelectorAll('.rider-sings').length;
    expect(sings()).toBe(1);
    wait(600);
    expect(sings()).toBe(0);
    tap('7. vagun: karu', 'part', '7. vagun: part', '1. vagun: karu');
    expect(sings()).toBe(1);
  });

  it('goes on where a round was left: what was right is over, and who was wrong is off', () => {
    usePlaySessionStore.setState({ round: createRound({ kind: 'tasks', size: 7 }) });
    const tasks = [fill, fill, fill, fill, swap, swap];
    const comeBack = () => {
      cleanup();
      show(...tasks);
    };
    show(...tasks);
    tap('karu');
    comeBack();
    expect(said()).toBe('Kes on puudu?');
    expect(cars().slice(6)).toEqual(['7. vagun: karu', '8. vagun on tühi']);
    tap('karu', 'Sõida!');
    wait(4000);
    expect(said()).toBe('Laul läks sassi!');
    comeBack();
    expect(cars().slice(6)).toEqual(['7. vagun: karu', '8. vagun on tühi']);
    tap('part', 'Sõida!');
    wait(LAP);
    comeBack();
    // The next train is heard first, and the one after the fourth is the child's own.
    expect(said()).toBe('Kuula laulu!');
    for (let train = 1; train < 4; train++) {
      tap('karu', 'part', 'Sõida!');
      wait(LAP);
      if (train < 3) wait(1300);
    }
    comeBack();
    expect(said()).toBe('Tee oma laul!');
    tap('Edasi');
    wait(LISTENS + 1000);
    comeBack();
    expect(cars()[4]).toBe('5. vagun: part');
    wait(LISTENS + 2400);
    comeBack();
    expect(said()).toBe('Kes on vales vagunis?');
    tap('5. vagun: karu');
    comeBack();
    expect(said()).toBe('Kuula laulu!');
    expect(onAnswer).toHaveBeenCalledTimes(6);
  });

  it('shows a new child who is missing, and the car, once the song is heard', () => {
    usePlaySessionStore.setState({ firstMove: true });
    show(fill);
    expect(document.querySelector('[data-first-move]')).toBeNull();
    wait(LISTENS);
    expect(screen.getByRole('button', { name: 'karu' })).toHaveAttribute('data-first-move', 'from');
    expect(cars()[6]).toBe('7. vagun on tühi');
    expect(screen.getAllByTestId('train-car')[6]).toHaveAttribute('data-first-move', 'to');
    expect(document.querySelectorAll('[data-first-move]')).toHaveLength(2);
  });

  it('sings again when asked, and stops under a sheet', () => {
    const again = show(fill);
    wait(LISTENS);
    vi.mocked(playSinger).mockClear();
    tap('Kuula uuesti');
    wait(300);
    again({ paused: true });
    wait(5000);
    expect(playSinger).toHaveBeenCalledTimes(1);
    again({ paused: false });
    wait(LISTENS);
    expect(playSinger).toHaveBeenCalledTimes(6);
  });

  it('seats a singer in the car it was dropped on', () => {
    show(fill);
    wait(LISTENS);
    const stage = within(screen.getByTestId('world-stage'));
    const duck = stage.getByRole('button', { name: 'part' });
    const { left, top, width } = duck.style;
    const car = stage.getByTestId('train-car-7');
    const [, x = 0, y = 0] = /translate\(([\d.]+)px, ([\d.]+)px\)/.exec(car.style.transform) ?? [];
    const from = [
      parseFloat(left) + parseFloat(width) / 2,
      parseFloat(top) + parseFloat(width) / 2,
    ];
    const at = (dx: number, dy: number) => ({ pointerId: 1, button: 0, clientX: dx, clientY: dy });
    fireEvent.pointerDown(duck, at(0, 0));
    fireEvent.pointerMove(duck, at(Number(x) - from[0]!, Number(y) - from[1]!));
    fireEvent.pointerUp(duck, at(Number(x) - from[0]!, Number(y) - from[1]!));
    expect(cars().slice(6)).toEqual(['7. vagun on tühi', '8. vagun: part']);
  });
});
