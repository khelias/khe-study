import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  EMPTY_FOREST,
  FOREST_ANIMALS,
  type Forest,
  type ForestTask,
} from '../../../engine/ownForest';
import { createRng } from '../../../engine/rng';
import { setLocale } from '../../../i18n';
import { useGameStore } from '../../../stores/gameStore';
import { usePlaySessionStore } from '../../../stores/playSessionStore';
import type { OwnForestProblem } from '../../../types/game';
import '../../registrations';
import { generateOwnForest } from '../generator';
import { validateOwnForest } from '../validator';
import { OwnForestView } from '../View';

const forest = () => useGameStore.getState().activeLearnerProfile.forest;
const cards = () => screen.getAllByTestId('forest-card');
const rightCard = () => cards().find((card) => card.dataset.qaCorrect === 'true')!;
const wrongCard = () =>
  cards().find((card) => card.dataset.qaCorrect === 'false' && !card.hasAttribute('disabled'))!;
const prompt = () => screen.getByTestId('forest-prompt').textContent;

const pass = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms);
  });

function play(level: number, start: Forest = EMPTY_FOREST, date = new Date(2026, 5, 10, 12)) {
  vi.setSystemTime(date);
  useGameStore.getState().setForest(start);
  const problem = generateOwnForest(level, createRng(11));
  const session = usePlaySessionStore.getState();
  session.startGame('own_forest');
  session.setProblem(problem);
  const onAnswer = vi.fn();
  const show = (paused = false) => (
    <OwnForestView problem={problem} onAnswer={onAnswer} soundEnabled={false} paused={paused} />
  );
  const view = render(show());
  // The pictures never arrive in happy-dom; the game begins without them.
  pass(6000);
  return { problem, onAnswer, view, show };
}

beforeEach(() => {
  vi.useFakeTimers();
  setLocale('et');
});
afterEach(() => vi.useRealTimers());

describe('OwnForestView', () => {
  it('lets an animal in once its sign, its home and its food are right', () => {
    const { onAnswer } = play(1, { ...EMPTY_FOREST, guests: [{ id: 'duck', step: 'sign' }] });
    expect(prompt()).toContain('Kes siin käis?');
    fireEvent.click(rightCard());
    expect(prompt()).toBe('See oli part!');
    expect(onAnswer).toHaveBeenLastCalledWith(true, { revealed: false, item: 'sign duck' });
    pass(1600);
    expect(prompt()).toContain('Kus part elab?');
    fireEvent.click(rightCard());
    expect(forest().things).toEqual(['pond']);
    pass(3000);
    expect(prompt()).toContain('Mida part sööb?');
    fireEvent.click(rightCard());
    // It is the learner's before anything has been told of it.
    expect(forest().homes).toEqual({ duck: '2026-06-10' });
    pass(3000);
    expect(prompt()).toContain('Part kolis sinu metsa!');
    fireEvent.click(screen.getByTestId('forest-next'));
    expect(cards()).toHaveLength(3);
    expect(forest().guests).toHaveLength(1);
  });

  it('shows what a wrong one leaves, and the right answer then counts as shown', () => {
    const { onAnswer } = play(9, { ...EMPTY_FOREST, guests: [{ id: 'fox', step: 'home' }] });
    expect(prompt()).toBe('Kus rebane elab?');
    const wrong = wrongCard();
    fireEvent.click(wrong);
    expect(wrong).toBeDisabled();
    expect(onAnswer).toHaveBeenLastCalledWith(false, { item: 'home fox' });
    expect(prompt()).toContain('Rebase pojad kasvavad suureks maa-aluses urus.');
    fireEvent.click(rightCard());
    expect(onAnswer).toHaveBeenLastCalledWith(true, { revealed: true, item: 'home fox' });
  });

  it('waits while a sheet lies over it', () => {
    const { view, show } = play(1, { ...EMPTY_FOREST, guests: [{ id: 'duck', step: 'sign' }] });
    fireEvent.click(rightCard());
    view.rerender(show(true));
    pass(20_000);
    expect(prompt()).toBe('See oli part!');
    view.rerender(show(false));
    pass(1600);
    expect(prompt()).toContain('Kus part elab?');
  });

  it('has a book of all sixteen, and looking into it is help', () => {
    play(1, { things: ['pond'], homes: { duck: '2026-06-09' }, guests: [] });
    fireEvent.click(screen.getByTestId('forest-book'));
    expect(usePlaySessionStore.getState().round?.hinted).toBe(true);
    const animals = screen.getAllByTestId('forest-book-animal');
    expect(animals).toHaveLength(16);
    expect(animals.filter((one) => one.dataset.here === 'true')).toHaveLength(1);
    fireEvent.click(animals.find((one) => one.dataset.here === 'true')!);
    expect(screen.getByRole('dialog').textContent).toContain('Part elab vee peal ja vee ääres.');
    // Of one still to come it tells what it needs, and keeps the rest for the day it moves in.
    fireEvent.click(screen.getByRole('button', { name: 'Tagasi' }));
    fireEvent.click(screen.getAllByTestId('forest-book-animal')[0]!);
    const page = screen.getByRole('dialog');
    expect(page.textContent).toContain('Hiire urg on vana kännu all.');
    expect(page.textContent).not.toContain('pesakasti');
  });

  it('shows the night, the snow and who sleeps', () => {
    play(
      1,
      {
        things: ['leaves', 'pond'],
        homes: { hedgehog: '2026-09-01', duck: '2026-09-01' },
        guests: [],
      },
      new Date(2027, 0, 10, 18),
    );
    expect(screen.getByTestId('forest-scene').dataset.season).toBe('winter');
    expect(screen.getByTestId('forest-night')).toBeInTheDocument();
    expect(screen.getByText('z z z')).toBeInTheDocument();
    expect(screen.queryAllByTestId('forest-resident')).toHaveLength(0);
  });

  it('says the name of one that is tapped, and then lets it sleep on', () => {
    play(1, { things: ['leaves'], homes: { hedgehog: '2026-06-01' }, guests: [] });
    const name = () => document.querySelector('.forest-name');
    expect(name()).toBeNull();
    fireEvent.click(screen.getByTestId('forest-resident'));
    expect(name()).toHaveTextContent('Siil');
    pass(2300);
    expect(name()).toBeNull();
  });

  it('sees the bat fly home by day before it sleeps', () => {
    play(1, {
      things: ['oldtree', 'meadow'],
      homes: {},
      guests: [{ id: 'bat', step: 'food' }],
    });
    fireEvent.click(rightCard());
    pass(3000);
    expect(prompt()).toContain('Nahkhiir kolis sinu metsa!');
    pass(1900);
    expect(screen.getByTestId('forest-resident').dataset.animal).toBe('bat');
    pass(20_000);
    expect(screen.queryByTestId('forest-resident')).toBeNull();
    expect(screen.getByText('z z z')).toBeInTheDocument();
  });

  it('asks something else once the sun has set over who is up', () => {
    const all = Object.fromEntries(FOREST_ANIMALS.map((one) => [one, '2026-05-01']));
    const start: Forest = { things: [], homes: all, guests: [] };
    const problem = { ...generateOwnForest(11, createRng(1)) };
    vi.setSystemTime(new Date(2026, 5, 10, 22, 30));
    useGameStore.getState().setForest(start);
    const session = usePlaySessionStore.getState();
    session.startGame('own_forest');
    session.setProblem(problem);
    const task: ForestTask = {
      kind: 'awake',
      animal: 'squirrel',
      right: 'squirrel',
      options: ['squirrel', 'owl', 'lynx'],
      guest: false,
    };
    session.keep('round', problem.uid, { phase: 'ask', task, day: '2026-06-10' });
    render(<OwnForestView problem={problem} onAnswer={vi.fn()} soundEnabled={false} />);
    pass(6000);
    expect(rightCard().dataset.option).toBe('squirrel');
    pass(15 * 60_000);
    const up = rightCard().dataset.option;
    expect(cards().map((card) => card.dataset.option)).not.toEqual(['squirrel', 'owl', 'lynx']);
    expect(up).toBeDefined();
  });

  it('goes on with the task the child left, but not on another day', () => {
    const { problem, view } = play(9, { ...EMPTY_FOREST, guests: [{ id: 'fox', step: 'home' }] });
    const asked = cards().map((card) => card.dataset.option);
    view.unmount();
    const again = () => {
      const next = render(
        <OwnForestView problem={problem} onAnswer={vi.fn()} soundEnabled={false} />,
      );
      pass(6000);
      return next;
    };
    const back = again();
    expect(cards().map((card) => card.dataset.option)).toEqual(asked);
    back.unmount();
    vi.setSystemTime(new Date(2026, 11, 11, 12));
    again();
    expect(screen.getByTestId('forest-scene').dataset.season).toBe('winter');
    expect(prompt()).toBe('Kus rebane elab?');
  });

  it('is judged by the view', () => {
    const problem: OwnForestProblem = generateOwnForest(3, createRng(1));
    expect(validateOwnForest(problem, true)).toBe(true);
    expect(validateOwnForest(problem, 'fox')).toBe(false);
  });
});
