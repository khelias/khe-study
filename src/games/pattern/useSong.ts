/**
 * A round of Laulurong: four trains whose empty cars the child fills, a song of its own, and three
 * trains where the magpie swapped a singer. All its time is the game loop's, so a sheet stops it.
 */
import { useRef } from 'react';
import { playMoment, playSinger, playSound } from '../../engine/audio';
import {
  CARS,
  FILLS,
  seatsOf,
  withSinger,
  type Seats,
  type Singer,
  type SongTask,
} from '../../engine/songTrain';
import { useGameLoop } from '../../hooks/useGameLoop';
import { usePhases } from '../../hooks/usePhases';
import { keptOf, usePlaySessionStore } from '../../stores/playSessionStore';
import type { PatternProblem } from '../../types/game';
import { smooth } from '../../utils/smooth';
import type { GameViewProps } from '../registry';
import { eased } from './layout';

/**
 * `listen` to the train that came, `seat` who is missing and `ride` round with the song. A wrong
 * singer brings the train to a `halt` and it rolls `home`; a song that fits ends in `joy`. The magpie
 * `covers` the cars with leaves, the child has to `find` whom it swapped, and one who is right says
 * so (`nope`) before that one is put right (`mend`).
 */
type Phase =
  'listen' | 'seat' | 'ride' | 'halt' | 'home' | 'joy' | 'covers' | 'find' | 'nope' | 'mend';

export interface Song {
  phase: Phase;
  turn: number;
  /** Between the halves the child makes a song of its own, which nobody judges. */
  own: boolean;
  /** The train left for it, when the child began it before its turn. */
  left: Seats | null;
  seats: Seats;
  /** The car whose singer sings now. */
  sings: number | null;
  /** The cars whose singers hop off. */
  leaving: number[];
  /** The car last tapped when it was not that one. */
  tapped: number | null;
  /** The cars that the hint says are right. */
  known: number[];
  /** The heaps on the cars under which the magpie swaps, and those leaves as they fly off. */
  leaves: 'on' | 'off' | null;
  /** The child missed on this train or was helped, so it is not right the first time. */
  helped: boolean;
  /** Where on its lap the engine let off steam. */
  puffs: number[];
}

/** Seconds: from one singer to the next, past an empty car, and from the whistle to the start. */
const BEAT = 0.42;
const PAST = 0.16;
const WHISTLE = 0.5;
const LAP = CARS * BEAT + 0.5;
const PUFF = 0.26;
const HALT = { hop: 0.7, all: 1.2 };
const COVERS = { on: 0.5, off: 1.5, all: 2.3 };
const MEND = { hop: 0.45, all: 1.2 };
const LASTS = { joy: 1.2, nope: 1.5 };
const HINTS = 4;
/** From when a train came to its first singer. */
const FIRST = 0.5;

const fresh = (tasks: readonly SongTask[], turn: number): Song => ({
  phase: 'listen',
  turn,
  own: false,
  left: null,
  seats: seatsOf(tasks[turn]!),
  sings: null,
  leaving: [],
  tapped: null,
  known: [],
  leaves: null,
  helped: false,
  puffs: [],
});

/** The cars the child fills. */
export const mineOf = ({ own, seats }: Song, task: SongTask): number[] => {
  if (own) return seats.map((_, i) => i);
  return task.kind === 'fill' ? task.empty : [];
};

/** Whether the train can go: every car is taken, or in the child's own song any of them. */
export const isFull = ({ own, seats }: Song): boolean =>
  own ? seats.some(Boolean) : seats.every(Boolean);

const nobody = (): Seats => Array<null>(CARS).fill(null);

/** After the last train to fill the child makes a song of its own, and then the magpie comes. */
const following = (song: Song, tasks: readonly SongTask[]): Song =>
  song.turn === FILLS - 1 && !song.own
    ? { ...song, phase: 'seat', own: true, seats: nobody() }
    : fresh(tasks, song.turn + 1);

/** A round left before its end: a train that was right is over, and one that halted is mended. */
const goOn = (song: Song, tasks: readonly SongTask[]): Song => {
  const { phase, turn, own, seats } = song;
  const task = tasks[turn]!;
  const rests = { sings: null, leaving: [], puffs: [] };
  if (own) return { ...song, ...rests, phase: 'seat' };
  if (phase === 'listen' || phase === 'covers')
    return { ...fresh(tasks, turn), seats: phase === 'listen' ? seats : task.right };
  if (phase === 'find' || phase === 'nope')
    return { ...song, ...rests, phase: 'find', tapped: null };
  if (phase === 'joy' || task.kind === 'swap') return following(song, tasks);
  const halted = phase === 'halt' || phase === 'home';
  return {
    ...song,
    ...rests,
    phase: 'seat',
    seats: seats.map((who, i) => (halted && who !== task.right[i] ? null : who)),
  };
};

/** `roll` puts the train at a share of its lap, on every frame, past React. */
export function useSong(
  { uid, tasks }: PatternProblem,
  {
    ready,
    paused,
    soundEnabled,
    onAnswer,
  }: {
    ready: boolean;
    paused: boolean;
    soundEnabled: boolean;
    onAnswer: GameViewProps['onAnswer'];
  },
  roll: (share: number) => void,
) {
  const {
    now: song,
    nowRef: songRef,
    sinceRef,
    change,
  } = usePhases(
    () => {
      const kept = keptOf<Song>('round', uid);
      return kept ? goOn(kept, tasks) : fresh(tasks, 0);
    },
    (now) => usePlaySessionStore.getState().keep('round', uid, now),
  );
  /** Whose turn it is to sing next, and in how many seconds; null when nobody sings. */
  const notesRef = useRef<{ next: number; wait: number } | null>(
    song.phase === 'listen' ? { next: 0, wait: FIRST } : null,
  );
  /** Seconds until whoever sings closes its mouth. */
  const mouthRef = useRef(0);
  const shareRef = useRef(0);
  const taskNow = () => tasks[songRef.current.turn]!;

  const sing = (car: number, flat = false) => {
    const who = songRef.current.seats[car];
    mouthRef.current = BEAT;
    change({ sings: who ? car : null });
    if (who) playSinger(who, soundEnabled, flat);
  };
  const right = () => {
    playMoment('right', soundEnabled);
    onAnswer(true, songRef.current.helped ? { revealed: true } : undefined);
  };
  const wrong = () => {
    change({ helped: true });
    playMoment('wrong', soundEnabled);
    onAnswer(false);
  };
  const next = () => {
    if (songRef.current.turn === tasks.length - 1) return;
    change(following(songRef.current, tasks));
    if (songRef.current.own) return;
    notesRef.current = { next: 0, wait: FIRST };
    playSound('hop', soundEnabled);
    usePlaySessionStore.getState().restartProblemTimer();
  };
  const depart = () => {
    notesRef.current = null;
    shareRef.current = 0;
    change({ phase: 'ride', sings: null, puffs: [0] });
    playSound('whistle', soundEnabled);
  };

  /** The song from the first car on; in a train that rides it stops at the first who is wrong. */
  const singOn = (dt: number) => {
    const notes = notesRef.current;
    if (!notes) return;
    notes.wait -= dt;
    if (notes.wait > 0) return;
    const { phase, seats, own } = songRef.current;
    const car = notes.next;
    if (car === CARS) {
      notesRef.current = null;
      change({ sings: null });
      if (phase !== 'listen') return;
      if (taskNow().kind === 'fill') change({ phase: 'seat' });
      else {
        change({ phase: 'covers' });
        playSound('magpie', soundEnabled);
      }
      return;
    }
    const halts = phase === 'ride' && !own && seats[car] !== taskNow().right[car];
    sing(car, halts);
    notesRef.current = { next: car + 1, wait: notes.wait + (seats[car] ? BEAT : PAST) };
    if (!halts) return;
    notesRef.current = null;
    change({ phase: 'halt' });
    wrong();
  };

  const swap = (car: number, who: Singer | null) => withSinger(songRef.current.seats, car, who);

  useGameLoop(ready && !paused, (dt) => {
    const { phase, own, puffs } = songRef.current;
    const task = taskNow();
    const before = sinceRef.current;
    const since = (sinceRef.current += dt);
    const passes = (at: number) => before < at && since >= at;
    singOn(dt);
    if (songRef.current.sings !== null && (mouthRef.current -= dt) <= 0) change({ sings: null });
    if (songRef.current.phase !== phase) return;
    switch (phase) {
      case 'ride': {
        if (passes(WHISTLE)) notesRef.current = { next: 0, wait: 0 };
        const share = Math.min(1, Math.max(0, since - WHISTLE) / LAP);
        shareRef.current = eased(share);
        roll(shareRef.current);
        if (share > 0 && Math.floor(since / PUFF) > Math.floor(before / PUFF)) {
          change({ puffs: [...puffs.slice(-5), shareRef.current] });
          playSound('puff', soundEnabled);
        }
        if (share < 1 || notesRef.current) return;
        shareRef.current = 0;
        if (own) return change({ phase: 'seat', puffs: [] });
        change({ phase: 'joy', puffs: [] });
        if (task.kind === 'fill') right();
        return;
      }
      case 'halt':
        if (passes(HALT.hop)) {
          const leaving = mineOf(songRef.current, task).filter(
            (car) => songRef.current.seats[car] !== task.right[car],
          );
          change({ leaving, sings: null });
          playSound('hop', soundEnabled);
        }
        // A lost round stays as it is until its end screen.
        if (since < HALT.all || usePlaySessionStore.getState().round?.status === 'lost') return;
        return change({
          phase: 'home',
          puffs: [],
          seats: songRef.current.seats.map((singer, i) =>
            songRef.current.leaving.includes(i) ? null : singer,
          ),
          leaving: [],
        });
      case 'home': {
        const left = 1 - shareRef.current;
        const part = Math.min(1, since / (0.4 + left * 1.4));
        roll(shareRef.current + left * smooth(part));
        if (part < 1) return;
        shareRef.current = 0;
        roll(0);
        return change({ phase: 'seat' });
      }
      case 'joy':
        if (since >= LASTS.joy) next();
        return;
      case 'covers':
        if (task.kind !== 'swap') return;
        if (passes(COVERS.on)) {
          change({ leaves: 'on' });
          playSound('leaves', soundEnabled);
        }
        if (passes(COVERS.off)) {
          change({ leaves: 'off', seats: swap(task.bad, task.now) });
          playSound('leaves', soundEnabled);
        }
        if (since >= COVERS.all) change({ phase: 'find', leaves: null });
        return;
      case 'nope':
        if (since < LASTS.nope || usePlaySessionStore.getState().round?.status === 'lost') return;
        return change({ phase: 'find', tapped: null, sings: null });
      case 'mend':
        if (task.kind !== 'swap') return;
        if (passes(MEND.hop)) {
          change({ leaving: [], seats: swap(task.bad, task.right[task.bad]!) });
          sing(task.bad);
        }
        if (since < MEND.all) return;
        if (songRef.current.turn === tasks.length - 1) change({ phase: 'joy', sings: null });
        else depart();
    }
  });

  const waits = (...phases: Phase[]) => !paused && phases.includes(songRef.current.phase);
  const firstEmpty = () => {
    const { seats } = songRef.current;
    return mineOf(songRef.current, taskNow()).find((car) => !seats[car]);
  };
  const seat = (who: Singer, car = firstEmpty()) => {
    if (car === undefined) return;
    notesRef.current = null;
    change({ phase: 'seat', seats: swap(car, who) });
    sing(car);
  };

  return {
    song,
    shareRef,
    /** Puts a singer in the first empty car, or in the one it was dropped on. */
    seat: (who: Singer, car?: number) => {
      if (waits('listen', 'seat')) seat(who, car);
    },
    tapCar: (car: number) => {
      const task = taskNow();
      const { seats } = songRef.current;
      if (!seats[car]) return;
      if (waits('listen', 'seat')) {
        if (!mineOf(songRef.current, task).includes(car)) return sing(car);
        change({ phase: 'seat', seats: swap(car, null), sings: null });
        playSound('take', soundEnabled);
        return;
      }
      if (!waits('find') || task.kind !== 'swap') return;
      notesRef.current = null;
      if (car === task.bad) {
        change({ phase: 'mend', leaving: [car], sings: null });
        playSound('hop', soundEnabled);
        right();
        return;
      }
      sing(car);
      change({ phase: 'nope', tapped: car });
      wrong();
    },
    go: () => {
      if (waits('seat') && isFull(songRef.current)) depart();
    },
    /** Sings the train that stands there once more. */
    hear: () => {
      if (waits('seat', 'find')) notesRef.current = { next: 0, wait: 0 };
    },
    /** Leaves a train to fill for a song of the child's own. */
    singFree: () => {
      const { own, seats } = songRef.current;
      if (own || !waits('listen', 'seat') || taskNow().kind !== 'fill') return;
      notesRef.current = null;
      change({ phase: 'seat', own: true, left: seats, seats: nobody(), sings: null });
      playSound('hop', soundEnabled);
    },
    /** Ends the child's own song; a train left for it comes back as it was. */
    goOn: () => {
      const { own, left } = songRef.current;
      if (!waits('seat') || !own) return;
      if (!left) return next();
      notesRef.current = null;
      change({ own: false, left: null, seats: left, sings: null });
      playSound('hop', soundEnabled);
      usePlaySessionStore.getState().restartProblemTimer();
    },
    /** Seats one who belongs, or tells some who are in the right place, if `pay` goes through. */
    help: (pay: () => boolean) => {
      const task = taskNow();
      const { own, seats, known } = songRef.current;
      if (own) return;
      if (task.kind === 'fill') {
        const car = task.empty.find((i) => seats[i] !== task.right[i]);
        if (!waits('listen', 'seat') || car === undefined || !pay()) return;
        change({ helped: true });
        seat(task.right[car]!, car);
      } else if (waits('find') && known.length === 0 && pay()) {
        const cars = task.right.map((_, i) => i).filter((i) => i !== task.bad);
        change({ helped: true, known: cars.slice(0, HINTS) });
      }
    },
  };
}
