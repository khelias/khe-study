import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { canSing, playNote, playSinger, playSound } from '../../../engine/audio';
import { createRound } from '../../../engine/round';
import type { FillTrain, Singer, SongTask } from '../../../engine/songTrain';
import { usePlaySessionStore } from '../../../stores/playSessionStore';
import { STAGE } from '../../../learner';
import { useGameStore } from '../../../stores/gameStore';
import { setLearner } from '../../../test/utils';
import { takeHint } from '../../../test/takeHint';
import '../../registrations';
import { PatternView } from '../View';

vi.mock('../../../engine/audio', () => ({
  playSound: vi.fn(),
  playMoment: vi.fn(),
  playSinger: vi.fn(),
  playNote: vi.fn(),
  canSing: vi.fn(() => true),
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
  setLearner({ schoolStage: undefined, songs: [], records: {} });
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

const shelf = () => useGameStore.getState().activeLearnerProfile.songs;

describe('a song of a younger child', () => {
  it('is kept as it stands on the train, once until it changes', () => {
    show(fill);
    tap('Tee oma laul!');
    expect(screen.getByRole('button', { name: 'Jäta alles' })).toBeDisabled();
    tap('öökull', 'karu', 'Jäta alles');
    expect(said()).toBe('Laul ootab sind laagris!');
    expect(shelf()).toEqual([
      [{ who: 'owl', height: 2 }, { who: 'bear', height: 2 }, ...Array(6).fill(null)],
    ]);
    expect(screen.getByRole('button', { name: 'Jäta alles' })).toBeDisabled();
    tap('part');
    expect(said()).toBe('Tee oma laul!');
    expect(screen.getByRole('button', { name: 'Jäta alles' })).toBeEnabled();
  });

  it('has no board and no song to repeat', () => {
    for (const schoolStage of [undefined, STAGE.kindergarten, STAGE.grade1]) {
      setLearner({ schoolStage });
      show(fill);
      expect(screen.queryByTestId('train-echo')).toBeNull();
      tap('Tee oma laul!');
      expect(screen.queryByTestId('song-board')).toBeNull();
      cleanup();
      usePlaySessionStore.getState().resetSessionState();
    }
  });
});

describe('from grade 2 on', () => {
  beforeEach(() => setLearner({ schoolStage: STAGE.grade2 }));
  const place = (at: number, height: number) =>
    screen.getByRole('button', { name: new RegExp(`^${at}\\. koht, ${height}\\. kõrgus`) });
  const laid = () =>
    screen
      .getAllByRole('button', { pressed: true })
      .map((one) => one.getAttribute('aria-label'))
      .filter((name) => name?.includes('koht'));

  it('lays the own song on a board, hears it with its rests and keeps it', () => {
    show(fill);
    tap('karu', 'Tee oma laul!', 'öökull');
    fireEvent.click(place(1, 5));
    expect(playNote).toHaveBeenLastCalledWith({ who: 'owl', height: 4 }, true);
    tap('hiir');
    fireEvent.click(place(3, 1));
    fireEvent.click(place(4, 2));
    // One animal a place: another height moves it, and a tap on it takes it away.
    fireEvent.click(place(3, 2));
    fireEvent.click(place(4, 2));
    expect(laid()).toEqual(['1. koht, 5. kõrgus: öökull', '3. koht, 2. kõrgus: hiir']);

    vi.mocked(playNote).mockClear();
    tap('Laula');
    wait(700);
    expect(playNote).toHaveBeenCalledTimes(1);
    wait(1500);
    expect(vi.mocked(playNote).mock.calls.map(([note]) => note.who)).toEqual(['owl', 'mouse']);
    tap('Jäta alles');
    expect(shelf()[0]?.slice(0, 3)).toEqual([
      { who: 'owl', height: 4 },
      null,
      { who: 'mouse', height: 1 },
    ]);
    tap('Edasi');
    expect(cars().slice(6)).toEqual(['7. vagun: karu', '8. vagun on tühi']);
    expect(onAnswer).not.toHaveBeenCalled();
  });

  it('says so when there is no room for another song', () => {
    const songs = Array.from({ length: 24 }, (_, i) =>
      Array.from({ length: 8 }, (_, at) => ({ who: 'bear' as const, height: (i >> at) & 1 })),
    );
    setLearner({ songs });
    show(fill);
    tap('Tee oma laul!', 'öökull');
    fireEvent.click(place(1, 5));
    tap('Jäta alles');
    expect(said()).toContain('Rohkem laule ei mahu.');
    expect(shelf()).toHaveLength(24);
  });

  it('brings the board back as it was when the round is left', () => {
    usePlaySessionStore.setState({ round: createRound({ kind: 'tasks', size: 7 }) });
    show(fill);
    tap('Tee oma laul!', 'öökull');
    fireEvent.click(place(2, 5));
    cleanup();
    show(fill);
    expect(laid()).toEqual(['2. koht, 5. kõrgus: öökull']);
  });

  const names = {
    bear: 'karu',
    frog: 'konn',
    duck: 'part',
    owl: 'öökull',
    rooster: 'kukk',
    mouse: 'hiir',
  };
  const echoSong = () => {
    const goal = document.querySelector('[data-qa-goal]')!.getAttribute('data-qa-goal')!;
    return goal.split(' ')[1]!.split(',') as (keyof typeof names)[];
  };
  const repeat = () => tap(...echoSong().map((who) => names[who]));
  const slip = () => tap(names[echoSong()[0] === 'owl' ? 'bear' : 'owl']);
  const sung = () => wait(9000);
  const startRound = () => {
    usePlaySessionStore.getState().startGame('pattern');
    usePlaySessionStore.setState({ round: createRound({ kind: 'tasks', size: 7 }) });
  };
  /** The last of seven trains, which is the song to repeat. */
  const showLast = (more = {}) => {
    startRound();
    usePlaySessionStore.setState({ problem: { type: 'pattern', uid: 'songs' } as never });
    const again = show(fill, fill, fill, fill, swap, swap, swap);
    again(more);
    for (let train = 0; train < 4; train++) {
      tap('karu', 'part', 'Sõida!');
      wait(LAP + 1300);
    }
    tap('Edasi');
    for (let train = 0; train < 2; train++) {
      wait(LISTENS + 2400);
      tap('5. vagun: karu');
      wait(LAP + 3000);
    }
    onAnswer.mockClear();
    return again;
  };

  it('ends with a song to repeat, which grows until the first slip and costs no life', () => {
    showLast();
    expect(said()).toBe('Kuula ja laula järele!');
    // Nobody can be tapped while they sing.
    slip();
    expect(said()).toBe('Kuula ja laula järele!');
    sung();
    expect(said()).toBe('Laula nüüd järele!');
    expect(screen.queryByRole('button', { name: 'Aitab küll' })).toBeNull();
    const first = echoSong();
    expect(first).toHaveLength(3);
    repeat();
    expect(said()).toBe('Õige! Üks loom tuleb juurde. Praegu 3 Sinu rekord 3');
    sung();
    expect(echoSong().slice(0, 3)).toEqual(first);
    expect(echoSong()).toHaveLength(4);
    expect(onAnswer).not.toHaveBeenCalled();
    slip();
    expect(onAnswer.mock.calls).toEqual([[true, { revealed: true }]]);
    wait(1000);
    expect(said()).toContain(`Siin laulis ${names[echoSong()[0]!]}.`);
    expect(useGameStore.getState().activeLearnerProfile.records).toEqual({ echo: 3 });
    wait(4000);
    expect(onAnswer).toHaveBeenCalledTimes(1);
  });

  it('can be ended by the child after the first song', () => {
    showLast();
    sung();
    repeat();
    sung();
    tap('Aitab küll');
    expect(said()).toContain('Sul oli meeles 3 looma!');
    expect(onAnswer.mock.calls).toEqual([[true, { revealed: true }]]);
  });

  it('ends with joy when twenty are repeated', () => {
    showLast();
    for (let length = 3; length <= 20; length++) {
      // The last one's pause, and the song itself.
      wait(2000 + length * 500);
      repeat();
    }
    expect(said()).toContain('Sul oli meeles 20 looma!');
    expect(onAnswer.mock.calls).toEqual([[true, { revealed: true }]]);
    // Nineteen songs of the game's clock are slow on a busy machine.
  }, 20_000);

  it('sings the same song once more when the round was left in the middle of it', () => {
    showLast();
    sung();
    repeat();
    sung();
    const before = echoSong();
    cleanup();
    show(fill, fill, fill, fill, swap, swap, swap);
    expect(said()).toContain('Kuula ja laula järele!');
    expect(echoSong()).toEqual(before);
  });

  it('opens at any train to fill, keeps its record there and moves no step', () => {
    startRound();
    show(fill);
    tap('karu', 'Kuula ja laula järele!');
    sung();
    repeat();
    sung();
    slip();
    wait(3000);
    expect(onAnswer).not.toHaveBeenCalled();
    expect(useGameStore.getState().activeLearnerProfile.records).toEqual({ echo: 3 });
    expect(said()).toBe('Kes on puudu?');
    expect(cars().slice(6)).toEqual(['7. vagun: karu', '8. vagun on tühi']);
  });

  it('shows who sings, but goes by ear from level 13 on when there is sound', () => {
    const hops = (more: object) => {
      show(fill)(more);
      tap('Kuula ja laula järele!');
      wait(700);
      const seen = screen
        .getAllByTestId('train-singer')
        .some((one) => one.querySelector('.rider-sings'));
      cleanup();
      return seen;
    };
    expect(hops({ level: 12 })).toBe(true);
    expect(hops({ level: 13 })).toBe(false);
    expect(hops({ level: 13, soundEnabled: false })).toBe(true);
  });

  describe('with a family on the train, in the draft', () => {
    const at = (address: string) => window.history.replaceState(null, '', address);
    beforeEach(() => at('/games/pattern?proov'));
    afterEach(() => at('/'));

    /** A big duck is `k` and a small one `p`. */
    const family: FillTrain = {
      kind: 'fill',
      right: song('kpkpkpkp'),
      empty: [6, 7],
      cast: { bear: { who: 'duck', height: 0 }, duck: { who: 'duck', height: 4 } },
    };
    const heights = () => vi.mocked(playNote).mock.calls.map(([{ who, height }]) => [who, height]);
    const showAgain = (families = [family, family], more = {}) => {
      render(
        <PatternView
          problem={{
            type: 'pattern',
            uid: 'families',
            tasks: [fill, fill, fill, fill, swap],
            families,
          }}
          onAnswer={onAnswer}
          soundEnabled
          stars={9}
          spendStars={spendStars}
          {...more}
        />,
      );
    };
    const showFamilies = (families: FillTrain[], more = {}) => {
      showAgain(families, more);
      // The first two trains are the same for everybody.
      for (let train = 0; train < 2; train++) {
        tap('karu', 'part', 'Sõida!');
        wait(LAP + 1300);
      }
      vi.mocked(playNote).mockClear();
    };

    it('sings one animal low and high, and takes the song that fits', () => {
      setLearner({ schoolStage: STAGE.grade2 });
      showFamilies([family, family]);
      expect(said()).toBe('Kuula laulu! Väike laulab kõrgelt, suur madalalt.');
      expect(cars().slice(0, 2)).toEqual(['1. vagun: suur part', '2. vagun: väike part']);
      wait(LISTENS);
      expect(heights().slice(0, 2)).toEqual([
        ['duck', 0],
        ['duck', 4],
      ]);
      tap('suur part', 'väike part', 'Sõida!');
      wait(LAP);
      expect(onAnswer).toHaveBeenCalledTimes(3);
      expect(onAnswer).toHaveBeenLastCalledWith(true, undefined);
    });

    it('halts at one of the wrong size', () => {
      setLearner({ schoolStage: STAGE.grade2 });
      showFamilies([family, family]);
      tap('väike part', 'suur part', 'Sõida!');
      wait(4000);
      expect(onAnswer).toHaveBeenLastCalledWith(false);
      expect(playNote).toHaveBeenLastCalledWith({ who: 'duck', height: 4 }, true, true);
    });

    it('hides those who came with the train, sings one whose leaves are tapped, and shows them in the end', () => {
      setLearner({ schoolStage: STAGE.grade2 });
      showFamilies([{ ...family, hidden: true }, family]);
      expect(said()).toBe('Kes laulab lehtede all? Kuula!');
      expect(cars().slice(5)).toEqual([
        '6. vagunis on keegi lehtede all',
        '7. vagun on tühi',
        '8. vagun on tühi',
      ]);
      wait(LISTENS);
      vi.mocked(playNote).mockClear();
      tap('6. vagunis on keegi lehtede all');
      expect(heights()).toEqual([['duck', 4]]);
      tap('suur part', 'väike part');
      expect(cars().slice(5, 7)).toEqual([
        '6. vagunis on keegi lehtede all',
        '7. vagun: suur part',
      ]);
      tap('Sõida!');
      wait(LAP);
      expect(said()).toBe('Laul klapib!');
      expect(cars()[5]).toBe('6. vagun: väike part');
    });

    it('hides nobody without sound', () => {
      setLearner({ schoolStage: STAGE.grade2 });
      showFamilies([{ ...family, hidden: true }, family], { soundEnabled: false });
      expect(said()).toBe('Kuula laulu! Väike laulab kõrgelt, suur madalalt.');
      expect(cars()[0]).toBe('1. vagun: suur part');
    });

    it('hides nobody whose voice did not come', () => {
      vi.mocked(canSing).mockReturnValue(false);
      setLearner({ schoolStage: STAGE.grade2 });
      showFamilies([{ ...family, hidden: true }, family]);
      expect(cars()[0]).toBe('1. vagun: suur part');
      vi.mocked(canSing).mockReturnValue(true);
    });

    it('goes on after a train that was right, also when the round was begun outside the draft', () => {
      usePlaySessionStore.setState({ round: createRound({ kind: 'tasks', size: 7 }) });
      setLearner({ schoolStage: STAGE.grade2 });
      at('/games/pattern');
      showFamilies([family, family]);
      tap('karu', 'part', 'Sõida!');
      wait(LAP);
      expect(said()).toBe('Laul klapib!');
      expect(onAnswer).toHaveBeenCalledTimes(3);
      cleanup();
      at('/games/pattern?proov');
      showAgain();
      wait(LISTENS);
      tap('suur part', 'väike part', 'Sõida!');
      wait(LAP + 1300);
      expect(onAnswer).toHaveBeenCalledTimes(4);
      expect(said()).toBe('Tee oma laul!');
    });

    it('keeps the song the child was making when the draft is left', () => {
      usePlaySessionStore.setState({ round: createRound({ kind: 'tasks', size: 7 }) });
      setLearner({ schoolStage: STAGE.grade1 });
      showFamilies([family, family]);
      wait(LISTENS);
      tap('Tee oma laul!', 'öökull');
      expect(cars()[0]).toBe('1. vagun: öökull');
      cleanup();
      at('/games/pattern');
      showAgain();
      expect(said()).toBe('Tee oma laul!');
      expect(cars()[0]).toBe('1. vagun: öökull');
      tap('Edasi');
      expect(cars()[0]).toBe('1. vagun: karu');
    });

    it('does not come without ?proov', () => {
      setLearner({ schoolStage: STAGE.grade2 });
      at('/games/pattern');
      showFamilies([family, family]);
      expect(cars()[0]).toBe('1. vagun: karu');
      wait(LISTENS);
      expect(playNote).not.toHaveBeenCalled();
    });
  });
});
