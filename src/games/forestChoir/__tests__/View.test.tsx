import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { barOf, type ChoirTask } from '../../../engine/forestChoir';
import type { ForestAnimal } from '../../../engine/ownForest';
import { playChoir } from '../../../engine/audio';
import { createRound } from '../../../engine/round';
import { callOut, voiceMs } from '../../../components/animals/voices';
import { usePlaySessionStore } from '../../../stores/playSessionStore';
import { hintsOffered, takeHint } from '../../../test/takeHint';
import '../../registrations';
import { ForestChoirView } from '../View';

vi.mock('../../../engine/audio', () => ({
  playSound: vi.fn(),
  playMoment: vi.fn(),
  fetchRecording: vi.fn(() => Promise.resolve({})),
  playChoir: vi.fn(() => () => undefined),
}));
vi.mock('../../../components/animals/voices', async (original) => ({
  ...(await original<object>()),
  callOut: vi.fn(() => true),
}));
vi.mock('../../../components/world/pictureSet', async (original) => ({
  ...(await original<object>()),
  pictureSet: () => ({ fetch: () => [], image: () => undefined, useReady: () => true }),
  usePictures: () => true,
}));

const voiceOf = (id: ForestAnimal) => ({ id, seconds: voiceMs(id) / 1000 });
const task = (
  sort: 'hear' | 'order',
  calls: ForestAnimal[],
  others: ForestAnimal[],
): ChoirTask => ({
  sort,
  shapes: [...calls, ...others].map((id, spot) => ({ id, spot })),
  bar: barOf(calls.map(voiceOf), 'turn'),
});
const silent = (calls: ForestAnimal[], who: ForestAnimal): ChoirTask => ({
  sort: 'silent',
  shapes: [],
  bar: barOf(calls.map(voiceOf), 'over'),
  silent: who,
});

const onAnswer = vi.fn();
const spendStars = vi.fn(() => true);
const view = (tasks: ChoirTask[], more = {}) => (
  <ForestChoirView
    problem={{ type: 'forest_choir', uid: 'night', tasks }}
    level={1}
    onAnswer={onAnswer}
    soundEnabled
    stars={9}
    spendStars={spendStars}
    {...more}
  />
);
const show = (tasks: ChoirTask[], more = {}) => render(view(tasks, more));
const wait = async (ms: number) => {
  for (let past = 0; past < ms; past += 100)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(100);
    });
};
const who = (name: string) => screen.getByRole('button', { name });
const tap = (name: string) => fireEvent.click(who(name));
const said = () => screen.getByRole('status').textContent;
/** After the last voice, everyone goes to the fire and the next task begins. */
const NEXT = 4200;

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  usePlaySessionStore.getState().resetSessionState();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('ForestChoirView', () => {
  it('takes all who call in any order, and then asks for the next', async () => {
    show([task('hear', ['wolf', 'owl'], ['fox']), task('hear', ['duck'], ['fox'])]);
    expect(said()).toContain('Puuduta kõiki, keda kuuled!');
    tap('Kakk');
    expect(callOut).toHaveBeenLastCalledWith('owl', true);
    expect(said()).toContain('Leia veel 1');
    expect(onAnswer).not.toHaveBeenCalled();
    tap('Hunt');
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith(true, { met: ['wolf', 'owl'] });
    await wait(NEXT);
    expect(said()).toContain('Kes hüüab? Puuduta teda!');
    expect(screen.queryByRole('button', { name: 'Hunt' })).toBeNull();
  });

  it('lets a wrong one call, and costs one life however many are wrong', async () => {
    show([task('hear', ['wolf'], ['fox', 'moose']), task('hear', ['duck'], ['fox'])]);
    tap('Rebane');
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith(false);
    await wait(600);
    expect(callOut).toHaveBeenLastCalledWith('fox', true);
    expect(said()).toContain('Kuula veel!');
    tap('Põder');
    tap('Põder');
    expect(onAnswer).toHaveBeenCalledTimes(1);
    tap('Hunt');
    expect(onAnswer).toHaveBeenLastCalledWith(true, { met: ['wolf'], revealed: true });
  });

  it('asks for the order they call in', () => {
    show([task('order', ['wolf', 'owl'], ['fox']), task('hear', ['duck'], ['fox'])]);
    tap('Kakk');
    expect(said()).toContain('Kes on enne?');
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith(false);
    tap('Hunt');
    tap('Kakk');
    expect(onAnswer).toHaveBeenLastCalledWith(true, { met: ['wolf', 'owl'], revealed: true });
  });

  it('sings by the fire until a cloud comes and one falls silent, and ends as a choir of its own', async () => {
    show([task('hear', ['wolf', 'owl', 'duck'], ['fox']), silent(['wolf', 'owl', 'duck'], 'owl')]);
    for (const name of ['Hunt', 'Kakk', 'Part']) tap(name);
    await wait(NEXT);
    expect(said()).toContain('Kuula, kes laulavad.');
    // Two songs go by.
    await wait(2000 * silent(['wolf', 'owl', 'duck'], 'owl').bar.long + 100);
    expect(said()).toContain('Suur pilv');
    await wait(2500);
    expect(said()).toContain('Üks jäi vait. Kes?');
    tap('Hunt');
    expect(said()).toContain('laulab ikka');
    tap('Kakk');
    expect(said()).toContain('Kakk jäi vait!');
    // The round ends when the child leaves its own choir.
    expect(onAnswer).toHaveBeenCalledTimes(2);
    await wait(NEXT);
    expect(said()).toContain('See on sinu metsakoor!');
    expect(who('Hunt')).toHaveAttribute('aria-pressed', 'true');
    tap('Hunt');
    expect(who('Hunt')).toHaveAttribute('aria-pressed', 'false');
    tap('Hunt');
    expect(who('Hunt')).toHaveAttribute('aria-pressed', 'true');
    tap('Valmis');
    expect(onAnswer).toHaveBeenCalledTimes(3);
  });

  it('plays each caller alone when the ear is touched', async () => {
    show([task('hear', ['wolf', 'owl'], ['fox'])]);
    tap('Kuula igaüht eraldi');
    expect(callOut).toHaveBeenLastCalledWith('wolf', true);
    await wait(2200);
    expect(callOut).toHaveBeenLastCalledWith('owl', true);
    expect(onAnswer).not.toHaveBeenCalled();
    // Nothing on the screen tells whose voice it is.
    expect(document.querySelectorAll('.choir-dark')).toHaveLength(3);
    expect(document.querySelector('.deed-name')).toBeNull();
  });

  it.each([{ soundEnabled: false }, { paused: true }])(
    'calls no one after the ear once it is %o',
    async (now) => {
      const tasks = [task('hear', ['wolf', 'owl'], ['fox'])];
      const { rerender } = show(tasks);
      tap('Kuula igaüht eraldi');
      rerender(view(tasks, now));
      await wait(6000);
      expect(callOut).toHaveBeenCalledExactlyOnceWith('wolf', true);
    },
  );

  it('shows whom to touch for a star, once for each', () => {
    show([task('hear', ['wolf', 'owl'], ['fox']), task('hear', ['duck'], ['fox'])]);
    takeHint('show_one');
    expect(spendStars).toHaveBeenCalledExactlyOnceWith(1);
    expect(document.querySelector('.choir-hint')).toHaveAttribute('data-who', 'wolf');
    expect(hintsOffered()).toEqual([]);
    tap('Hunt');
    expect(document.querySelector('.choir-hint')).toBeNull();
    expect(hintsOffered()).toEqual(['show_one']);
    tap('Kakk');
    expect(onAnswer).toHaveBeenLastCalledWith(true, { met: ['wolf', 'owl'], revealed: true });
  });

  it('says in words who calls when there is no sound', () => {
    show([task('hear', ['wolf', 'owl'], ['fox'])], { soundEnabled: false });
    expect(said()).toContain('Keegi ulub, keegi huikab');
  });

  it('says in words who sings, and who still does after the cloud', async () => {
    const song = silent(['wolf', 'owl', 'duck'], 'owl');
    show([task('hear', ['wolf', 'owl', 'duck'], ['fox']), song], { soundEnabled: false });
    for (const name of ['Hunt', 'Kakk', 'Part']) tap(name);
    await wait(NEXT);
    expect(said()).toContain('Keegi ulub, keegi huikab, keegi');
    await wait(2000 * song.bar.long + 2600);
    expect(said()).toContain('Üks jäi vait. Kes?');
    expect(said()).toContain('Keegi ulub, keegi');
    expect(said()).not.toContain('huikab');
  });

  it('is quiet while the page is out of sight, and calls again when it is back', () => {
    const stop = vi.fn();
    vi.mocked(playChoir).mockReturnValue(stop);
    const sight = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
    const turnTo = (hidden: boolean) => {
      sight.mockReturnValue(hidden);
      act(() => void document.dispatchEvent(new Event('visibilitychange')));
    };
    show([task('hear', ['wolf', 'owl'], ['fox'])]);
    expect(playChoir).toHaveBeenCalledTimes(1);
    turnTo(true);
    expect(stop).toHaveBeenCalledTimes(1);
    turnTo(false);
    expect(playChoir).toHaveBeenCalledTimes(2);
    sight.mockRestore();
  });

  it('goes on where the child left it', async () => {
    usePlaySessionStore.setState({ round: createRound({ kind: 'tasks', size: 6 }) });
    const tasks = [task('hear', ['wolf'], ['fox']), task('hear', ['duck', 'owl'], ['fox'])];
    show(tasks);
    tap('Hunt');
    await wait(NEXT);
    tap('Part');
    cleanup();
    show(tasks);
    expect(within(screen.getByTestId('choir')).queryByRole('button', { name: 'Hunt' })).toBeNull();
    expect(screen.getByTestId('choir')).toHaveAttribute('data-turn', '1');
    expect(screen.getByTestId('choir')).toHaveAttribute('data-target', 'owl');
  });
});
