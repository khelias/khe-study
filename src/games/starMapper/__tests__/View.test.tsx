import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import '../../../curriculum';
import { getPackItems } from '../../../curriculum';
import { ASTRONOMY_VISIBLE_FROM_ESTONIA_PACK } from '../../../curriculum/packs/astronomy/visibleFromEstonia';
import '../../registrations';
import { playScaleNote } from '../../../engine/audio';
import { usePlaySessionStore } from '../../../stores/playSessionStore';
import type { Constellation, StarMapperProblem, StarTask } from '../../../types/game';
import { isUp } from '../generator';
import { estonianLocalToUtc, eveningHour } from '../sky/astro';
import { onStage } from '../sky/stage';
import * as paint from '../paint';
import { StarMapperView } from '../View';

vi.mock('../../../engine/audio', () => ({
  playSound: vi.fn(),
  playMoment: vi.fn(),
  playChord: vi.fn(),
  playScaleNote: vi.fn(),
}));
vi.mock('../../../components/world/pictureSet', async (original) => ({
  ...(await original<object>()),
  pictureSet: () => ({ fetch: () => [], image: () => undefined, useReady: () => true }),
}));
vi.mock('../sky/SkyRenderer', () => ({ createSkyRenderer: () => null }));

const sceneUtc = eveningHour(estonianLocalToUtc(2026, 12, 24, 12));
const PACK = getPackItems<Constellation>(ASTRONOMY_VISIBLE_FROM_ESTONIA_PACK.id);
const one = (id: string) => PACK.find((item) => item.id === id)!;
const task = (id: string, kind: StarTask['kind']): StarTask => ({
  constellation: one(id),
  kind,
  turn: 50,
});
const problem = (tasks: StarTask[], more: Partial<StarMapperProblem> = {}): StarMapperProblem => ({
  type: 'star_mapper',
  uid: 'night',
  tasks,
  sceneUtc,
  lit: 'always',
  rung: 1,
  others: PACK.filter((c) => c.difficulty === 'easy' && isUp(c, sceneUtc)),
  foundIds: ['ursa_major', 'leo'],
  ...more,
});
const CARRY = problem([task('cassiopeia', 'carry'), task('cygnus', 'carry')]);
const FIND = problem([task('cassiopeia', 'find'), task('cygnus', 'find')]);

const onAnswer = vi.fn();
const show = (of: StarMapperProblem, more = {}) =>
  render(<StarMapperView problem={of} onAnswer={onAnswer} soundEnabled {...more} />);
const wait = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms);
  });
const sky = () => screen.getByTestId('star-sky');
const phase = () => sky().dataset.phase;
const said = () => screen.getByRole('status').textContent;

/** Turns the sky with the arrow keys until the figure is home. */
const turnHome = () => {
  for (let i = 0; i < 80 && phase() === 'seek'; i++) {
    const way = document.querySelector<HTMLElement>('[data-qa-way]')!.dataset.qaWay!;
    const { x, y } = JSON.parse(way) as { x: number; y: number };
    const across = Math.abs(x) > Math.abs(y);
    const key = across ? (x < 0 ? 'ArrowLeft' : 'ArrowRight') : y < 0 ? 'ArrowUp' : 'ArrowDown';
    fireEvent.keyDown(sky(), { key });
    wait(20);
  }
};

beforeEach(() => {
  vi.useFakeTimers({ now: sceneUtc });
  vi.clearAllMocks();
  usePlaySessionStore.getState().resetSessionState();
  usePlaySessionStore.getState().startGame('star_mapper');
});
afterEach(() => vi.useRealTimers());

describe('Tähistaevas', () => {
  it('brings a figure home by turning the sky, and goes on from its card', () => {
    show(CARRY);
    wait(1700);
    expect(phase()).toBe('seek');
    expect(said()).toBe('Vii Kassiopeia koju');
    turnHome();
    expect(phase()).toBe('fit');
    vi.mocked(playScaleNote).mockClear();
    wait(2000);
    expect(phase()).toBe('home');
    // Each of its five stars has rung.
    expect(vi.mocked(playScaleNote).mock.calls.map(([step]) => step)).toEqual([0, 1, 2, 3, 4]);
    expect(screen.getByRole('heading')).toHaveTextContent('Kassiopeia');
    expect(onAnswer).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId('star-next'));
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith(true, {
      asked: { label: 'Kassiopeia', fact: 'cassiopeia' },
      item: 'cassiopeia',
    });
    expect(said()).toBe('Vii Luik koju');
  });

  it('plays higher notes as the figure nears its stars', () => {
    show(CARRY);
    wait(1700);
    turnHome();
    const steps = vi.mocked(playScaleNote).mock.calls.map(([step]) => step);
    expect(steps.length).toBeGreaterThan(0);
    expect(steps).toEqual([...steps].sort((a, b) => a - b));
  });

  it('says the name of a wrong one, costs nothing, and counts the right one', () => {
    show(FIND);
    wait(1700);
    expect(said()).toBe('Kus on Kassiopeia?');
    const button = (id: string) => document.querySelector(`[data-pinned="${id}"]`)!;
    fireEvent.click(button('ursa_major'));
    expect(said()).toBe('See on Suur Vanker');
    wait(2300);
    expect(said()).toBe('Kus on Kassiopeia?');
    expect(onAnswer).not.toHaveBeenCalled();
    fireEvent.click(button('cassiopeia'));
    expect(phase()).toBe('fit');
    wait(2000);
    fireEvent.click(screen.getByTestId('star-next'));
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith(true, expect.objectContaining({}));
  });

  it('gives the lamp once, and has the lines back in the picture', () => {
    show({ ...FIND, rung: 3 });
    wait(1700);
    const lines = () => document.querySelectorAll('.star-pattern line').length;
    expect(lines()).toBe(0);
    fireEvent.click(screen.getByTestId('star-lamp'));
    expect(lines()).toBeGreaterThan(0);
    expect(screen.getByTestId('star-lamp')).toBeDisabled();
  });

  it('opens a treasure while a figure is carried, never while one is looked for', () => {
    const { unmount } = show(CARRY);
    wait(1700);
    const treasure = () => document.querySelector('[data-pinned="mizar_alcor"]');
    fireEvent.click(treasure()!);
    expect(screen.getByRole('heading')).toHaveTextContent('Miitsar ja Alkor');
    fireEvent.click(screen.getByTestId('star-book'));
    expect(screen.getByTestId('star-story')).toHaveTextContent('Härg ja Hunt');
    expect(screen.getByTestId('star-story')).toHaveTextContent('Sandivanker');
    fireEvent.click(screen.getByTestId('star-close'));
    expect(phase()).toBe('seek');
    unmount();
    usePlaySessionStore.getState().keep('round', null, null);
    show(FIND);
    wait(1700);
    expect(treasure()).toBeNull();
  });

  describe('as painted', () => {
    /** What the last frame shows. */
    let shown: () => paint.Shown;
    beforeEach(() => {
      const painted = vi.spyOn(paint, 'paintNight').mockReturnValue([]);
      vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
        setTransform: () => undefined,
      } as unknown as CanvasRenderingContext2D);
      shown = () => painted.mock.lastCall![1];
    });
    afterEach(() => vi.restoreAllMocks());

    const untilMeteor = () => {
      for (let i = 0; i < 400 && !shown().meteor; i++) wait(100);
    };

    it('opens a meteor that is tapped as it falls', () => {
      show(CARRY);
      wait(1700);
      untilMeteor();
      const { meteor, camera, stage } = shown();
      const { x, y } = onStage(camera, stage)(meteor!.to);
      const at = { pointerId: 1, isPrimary: true, clientX: x, clientY: y };
      fireEvent.pointerDown(sky(), at);
      fireEvent.pointerUp(sky(), at);
      expect(screen.getByRole('heading')).toHaveTextContent('Meteoor');
    });

    it('lets a meteor go out also when Minu taevas opens over it', () => {
      show(CARRY);
      wait(1700);
      untilMeteor();
      expect(shown().meteor).not.toBeNull();
      fireEvent.click(screen.getByTestId('star-my-sky'));
      wait(2000);
      expect(shown().meteor).toBeNull();
    });

    it('has no meteor while a figure is looked for', () => {
      show(FIND);
      wait(1700);
      untilMeteor();
      expect(phase()).toBe('seek');
      expect(shown().meteor).toBeNull();
    });

    const away = () => {
      const way = document.querySelector<HTMLElement>('[data-qa-way]')!.dataset.qaWay!;
      return (JSON.parse(way) as { away: number }).away;
    };

    it('is not home by the way to Minu taevas and back', () => {
      show({ ...CARRY, foundIds: ['cassiopeia'] });
      wait(1700);
      const from = away();
      fireEvent.click(screen.getByTestId('star-my-sky'));
      fireEvent.click(screen.getByRole('button', { name: 'Kassiopeia' }));
      wait(2000);
      expect(away()).toBeLessThan(5);
      fireEvent.click(screen.getByTestId('star-close'));
      fireEvent.click(screen.getByTestId('star-shelf-close'));
      wait(6000);
      expect(phase()).toBe('seek');
      expect(away()).toBeCloseTo(from, 0);
    });

    it('sets out from its own place when it is touched as it comes up', () => {
      show(CARRY);
      wait(1700);
      turnHome();
      wait(3000);
      fireEvent.click(screen.getByTestId('star-next'));
      wait(100);
      fireEvent.pointerDown(sky(), { pointerId: 1, isPrimary: true, clientX: 200, clientY: 200 });
      wait(100);
      const touched = shown().camera;
      fireEvent.pointerUp(sky(), { pointerId: 1, isPrimary: true, clientX: 200, clientY: 200 });
      wait(3000);
      expect(phase()).toBe('seek');
      expect(shown().camera).toEqual(touched);
      expect(away()).toBeGreaterThan(20);
    });

    it('glides home though the finger that brought it is lifted', () => {
      show(CARRY);
      wait(1700);
      const finger = { pointerId: 1, isPrimary: true, buttons: 1 };
      fireEvent.pointerDown(sky(), { ...finger, clientX: 200, clientY: 200 });
      turnHome();
      expect(phase()).toBe('fit');
      wait(100);
      fireEvent.pointerUp(sky(), { ...finger, clientX: 200, clientY: 200 });
      wait(1500);
      expect(away()).toBeLessThan(2);
    });

    it('shows the hand until the sky is first turned', () => {
      show(CARRY);
      wait(6000);
      expect(shown().hand).not.toBeNull();
      fireEvent.keyDown(sky(), { key: 'ArrowLeft' });
      wait(3000);
      expect(shown().hand).toBeNull();
    });
  });

  it('draws its own stars when the phone drops the sky', () => {
    show(CARRY);
    wait(100);
    const canvas = document.querySelector('.night-sky canvas')!;
    fireEvent(canvas, new Event('webglcontextlost'));
    expect(document.querySelector('.night-sky')).toHaveAttribute('data-webgl', 'failed');
    wait(1700);
    expect(phase()).toBe('seek');
  });

  it('keeps the story behind the book, with its source', () => {
    show(problem([task('ursa_major', 'carry')]));
    wait(1700);
    turnHome();
    wait(3000);
    expect(screen.queryByTestId('star-story')).toBeNull();
    fireEvent.click(screen.getByTestId('star-book'));
    expect(screen.getByTestId('star-story')).toHaveTextContent('Peedu');
    expect(screen.getByTestId('star-story')).toHaveTextContent('Allikas:');
  });

  it('shows what was found in Minu taevas, also what is not up tonight', () => {
    show(CARRY);
    wait(1700);
    fireEvent.click(screen.getByTestId('star-my-sky'));
    expect(screen.getByTestId('star-shelf')).toHaveTextContent('2/38');
    fireEvent.click(screen.getByRole('button', { name: 'Lõvi' }));
    expect(screen.getByRole('heading')).toHaveTextContent('Lõvi');
    fireEvent.click(screen.getByTestId('star-close'));
    fireEvent.click(screen.getByTestId('star-shelf-close'));
    expect(phase()).toBe('seek');
    expect(said()).toBe('Vii Kassiopeia koju');
  });

  it('goes on with the same figure when the child comes back', () => {
    const { unmount } = show(CARRY);
    wait(1700);
    turnHome();
    wait(3000);
    fireEvent.click(screen.getByTestId('star-next'));
    wait(300);
    unmount();
    show(CARRY);
    expect(said()).toBe('Vii Luik koju');
    expect(phase()).toBe('rise');
  });

  it('stands still while a sheet covers it', () => {
    show(CARRY, { paused: true });
    wait(5000);
    expect(phase()).toBe('rise');
  });
});
