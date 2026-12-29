/**
 * A round of Laulurong: four trains whose empty cars the child fills, a song of its own, and three
 * trains where the magpie swapped a singer. From grade 2 on (`grown`) the own song has high and low
 * notes, and the last train is one whose song the child repeats (`engine/echo.ts`). All its time is
 * the game loop's, so a sheet stops it.
 */
import { useRef, useState } from 'react';
import { playMoment, playNote, playSinger, playSound } from '../../engine/audio';
import { ECHO_FIRST, ECHO_MOST, echoBeat, firstEcho, withOneMore } from '../../engine/echo';
import { createRng } from '../../engine/rng';
import { BEAT, OWN_HEIGHT, songOf, withSong } from '../../engine/song';
import {
  CARS,
  FILLS,
  seatsOf,
  SINGERS,
  SWAPS,
  withSinger,
  type FillTrain,
  type Seats,
  type Singer,
  type SongTask,
} from '../../engine/songTrain';
import { useGameLoop } from '../../hooks/useGameLoop';
import { usePhases } from '../../hooks/usePhases';
import { useGameStore } from '../../stores/gameStore';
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
 *
 * A song to repeat `sounds`, the child `echoes` it, it `grows` by one, and at the first `slip` or when
 * no more fit in it (`whole`) it ends.
 */
type Phase =
  | 'listen'
  | 'seat'
  | 'ride'
  | 'halt'
  | 'home'
  | 'joy'
  | 'covers'
  | 'find'
  | 'nope'
  | 'mend'
  | EchoPhase;
type EchoPhase = 'sounds' | 'echoes' | 'grows' | 'slip' | 'whole';

/** The song the child repeats. */
export interface Echo {
  song: readonly Singer[];
  /** The place in it that sounds now, or that the child sings next. */
  at: number;
  /** After a slip: whoever it was has shown itself. */
  shown: boolean;
  /** Who sings inside the rails, and which note of it this is. */
  voice: { who: Singer; note: number } | null;
}

export interface Song {
  phase: Phase;
  turn: number;
  /** Between the halves the child makes a song of its own, which nobody judges. */
  own: boolean;
  /** The train left for it, when the child began it before its turn. */
  left: Seats | null;
  seats: Seats;
  /** Of the own song on the board: how high each place's singer sings, and whom a tap puts there. */
  heights: readonly number[];
  picked: Singer;
  /** The board's place that sounds now, an empty one too. */
  lit: number | null;
  /** What came of keeping the own song, until it changes. */
  said: 'kept' | 'full' | null;
  echo: Echo | null;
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

/** Seconds: past an empty car, and from the whistle to the start. */
const PAST = 0.16;
const WHISTLE = 0.5;
const LAP = CARS * BEAT + 0.5;
const PUFF = 0.26;
const HALT = { hop: 0.7, all: 1.2 };
const COVERS = { on: 0.5, off: 1.5, all: 2.3 };
const MEND = { hop: 0.45, all: 1.2 };
const LASTS = { joy: 1.2, nope: 1.5 };
/** After a song repeated until the longer one, and after a slip until the right one sings and all is over. */
const GROWS = 1.1;
const SLIP = { shows: 0.6, all: 2.4 };
const WHOLE = 1.8;
const HINTS = 4;
/** From when a train came to its first singer. */
const FIRST = 0.5;

const level = (): number[] => Array<number>(CARS).fill(OWN_HEIGHT);

const anEcho = (song: readonly Singer[]): Echo => ({ song, at: 0, shown: false, voice: null });
/** Another one each time, also when it is opened again in the same round. */
const newEcho = (): Echo => anEcho(firstEcho(createRng(Date.now())));

/** For the older ones the last train is a song to repeat. */
const isEcho = (tasks: readonly SongTask[], turn: number, grown: boolean): boolean =>
  grown && turn === FILLS + SWAPS - 1 && turn === tasks.length - 1;

const fresh = (tasks: readonly SongTask[], turn: number, grown: boolean): Song => ({
  phase: isEcho(tasks, turn, grown) ? 'sounds' : 'listen',
  turn,
  own: false,
  left: null,
  seats: seatsOf(tasks[turn]!),
  heights: level(),
  picked: SINGERS[0],
  lit: null,
  said: null,
  echo: isEcho(tasks, turn, grown) ? newEcho() : null,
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

/** How many animals' song the child has repeated in this one; 0 before the first whole one. */
export const repeatedOf = ({ song, at }: Echo): number => {
  if (at === song.length) return at;
  return song.length > ECHO_FIRST ? song.length - 1 : 0;
};

/** Whether the train can go: every car is taken, or in the child's own song any of them. */
export const isFull = ({ own, seats }: Song): boolean =>
  own ? seats.some(Boolean) : seats.every(Boolean);

const nobody = (): Seats => Array<null>(CARS).fill(null);

/** After the last train to fill the child makes a song of its own, and then the magpie comes. */
const following = (song: Song, tasks: readonly SongTask[], grown: boolean): Song =>
  song.turn === FILLS - 1 && !song.own
    ? { ...song, phase: 'seat', own: true, seats: nobody(), heights: level() }
    : fresh(tasks, song.turn + 1, grown);

/** The train on which one animal in sizes sings now, and nothing else instead. */
export const familyOf = ({ own, echo }: Song, task: SongTask): FillTrain | null =>
  !own && !echo && task.kind === 'fill' && task.cast ? task : null;

/** Whether these are the seats of that train: the draft has other trains than the game. */
const areOf = (seats: Seats, task: SongTask): boolean =>
  task.kind === 'swap' || seatsOf(task).every((who, i) => !who || seats[i] === who);

/** A round left before its end: a train that was right is over, and one that halted is mended. */
const goOn = (song: Song, tasks: readonly SongTask[], grown: boolean): Song => {
  const { phase, turn, own, seats, echo } = song;
  const task = tasks[turn]!;
  const left = song.left && !areOf(song.left, task) ? seatsOf(task) : song.left;
  const rests = { sings: null, leaving: [], puffs: [], lit: null, left };
  // A train that was right is over, also when another has come in its place.
  if (phase !== 'joy' && !own && !echo && !areOf(seats, task)) return fresh(tasks, turn, grown);
  if (echo) {
    // The same song once more, unless it is over or the child is at another school stage by now.
    const over = phase === 'slip' || phase === 'whole' || !grown;
    if (!over) return { ...song, ...rests, phase: 'sounds', echo: anEcho(echo.song) };
    return left
      ? { ...song, ...rests, phase: 'seat', echo: null, left: null, seats: left }
      : fresh(tasks, turn, grown);
  }
  if (own) return { ...song, ...rests, phase: 'seat' };
  if (phase === 'listen' || phase === 'covers')
    return { ...fresh(tasks, turn, grown), seats: phase === 'listen' ? seats : task.right };
  if (phase === 'find' || phase === 'nope')
    return { ...song, ...rests, phase: 'find', tapped: null };
  if (phase === 'joy' || task.kind === 'swap') return following(song, tasks, grown);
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
  { uid, tasks }: { uid: PatternProblem['uid']; tasks: readonly SongTask[] },
  {
    ready,
    paused,
    soundEnabled,
    grown,
    onAnswer,
  }: {
    ready: boolean;
    paused: boolean;
    soundEnabled: boolean;
    /** From grade 2 on. */
    grown: boolean;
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
      return kept ? goOn(kept, tasks, grown) : fresh(tasks, 0, grown);
    },
    (now) => usePlaySessionStore.getState().keep('round', uid, now),
  );
  /** Whose turn it is to sing next, and in how many seconds; null when nobody sings. */
  const notesRef = useRef<{ next: number; wait: number } | null>(
    song.phase === 'listen' || song.phase === 'sounds' ? { next: 0, wait: FIRST } : null,
  );
  /** Seconds until whoever sings closes its mouth. */
  const mouthRef = useRef(0);
  const shareRef = useRef(0);
  const [rng] = useState(() => createRng(Date.now()));
  const taskNow = () => tasks[songRef.current.turn]!;

  const sing = (car: number, flat = false) => {
    const who = songRef.current.seats[car];
    mouthRef.current = BEAT;
    change({ sings: who ? car : null });
    if (!who) return;
    const note = familyOf(songRef.current, taskNow())?.cast?.[who];
    if (note) playNote(note, soundEnabled, flat);
    else playSinger(who, soundEnabled, flat);
  };
  /** A place of the board sounds. */
  const singPlace = (place: number) => {
    const { seats, heights } = songRef.current;
    const who = seats[place];
    mouthRef.current = BEAT;
    change({ sings: who ? place : null });
    if (who) playNote({ who, height: heights[place]! }, soundEnabled);
  };
  /** Someone sings inside the rails, in the song to repeat. */
  const voice = (who: Singer, more: Partial<Echo> = {}, flat = false) => {
    const echo = songRef.current.echo!;
    mouthRef.current = BEAT;
    change({ echo: { ...echo, ...more, voice: { who, note: (echo.voice?.note ?? 0) + 1 } } });
    playSinger(who, soundEnabled, flat);
  };
  /**
   * The end of a song to repeat. The last train's step is done, but not as an answer: it says nothing of
   * the patterns the game is to teach. One opened at another train only leads back to it.
   */
  const reportEcho = () => {
    if (!songRef.current.left) onAnswer(true, { revealed: true });
  };
  const leaveEcho = () => {
    const { left } = songRef.current;
    if (!left) return;
    notesRef.current = null;
    change({ phase: 'seat', echo: null, left: null, seats: left, sings: null });
    playSound('hop', soundEnabled);
    usePlaySessionStore.getState().restartProblemTimer();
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
    change(following(songRef.current, tasks, grown));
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

  /** The child's song on the board, where an empty place is a rest. */
  const singBoard = (notes: { next: number; wait: number }) => {
    const { seats } = songRef.current;
    if (!seats.slice(notes.next).some(Boolean)) {
      notesRef.current = null;
      return change({ lit: null, sings: null });
    }
    change({ lit: notes.next });
    singPlace(notes.next);
    notesRef.current = { next: notes.next + 1, wait: notes.wait + BEAT };
  };
  const singEcho = (notes: { next: number; wait: number }) => {
    const echo = songRef.current.echo!;
    const who = echo.song[notes.next];
    if (!who) {
      notesRef.current = null;
      change({ phase: 'echoes', echo: { ...echo, at: 0, voice: null } });
      return usePlaySessionStore.getState().restartProblemTimer();
    }
    voice(who, { at: notes.next });
    notesRef.current = { next: notes.next + 1, wait: notes.wait + echoBeat(echo.song.length) };
  };

  /** The song from the first car on; in a train that rides it stops at the first who is wrong. */
  const singOn = (dt: number) => {
    const notes = notesRef.current;
    if (!notes) return;
    notes.wait -= dt;
    if (notes.wait > 0) return;
    const { phase, seats, own } = songRef.current;
    if (phase === 'sounds') return singEcho(notes);
    if (own && grown) return singBoard(notes);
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
    const { sings, echo } = songRef.current;
    if ((sings !== null || echo?.voice) && (mouthRef.current -= dt) <= 0)
      change({ sings: null, ...(echo && { echo: { ...echo, voice: null } }) });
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
      case 'grows':
        if (since < GROWS) return;
        change({ phase: 'sounds', echo: anEcho(withOneMore(songRef.current.echo!.song, rng)) });
        notesRef.current = { next: 0, wait: FIRST };
        return;
      case 'slip': {
        const { song: whole, at } = songRef.current.echo!;
        if (passes(SLIP.shows)) voice(whole[at]!, { shown: true });
        if (since >= SLIP.all) leaveEcho();
        return;
      }
      case 'whole':
        if (since >= WHOLE) leaveEcho();
        return;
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
    change({ phase: 'seat', seats: swap(car, who), said: null });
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
        change({ phase: 'seat', seats: swap(car, null), sings: null, said: null });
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
      if (!waits('seat') || !isFull(songRef.current)) return;
      if (songRef.current.own && grown) notesRef.current = { next: 0, wait: 0 };
      else depart();
    },
    /** On the board: whom a tap puts there. */
    pick: (who: Singer) => {
      if (!waits('seat')) return;
      change({ picked: who });
      playSinger(who, soundEnabled);
    },
    /** Puts the picked singer there, or takes away the one who is there. */
    place: (place: number, height: number) => {
      const { own, seats, heights, picked } = songRef.current;
      if (!waits('seat') || !own) return;
      notesRef.current = null;
      if (seats[place] && heights[place] === height) {
        change({ seats: swap(place, null), sings: null, lit: null, said: null });
        return playSound('take', soundEnabled);
      }
      change({
        seats: swap(place, picked),
        heights: heights.map((one, i) => (i === place ? height : one)),
        lit: null,
        said: null,
      });
      singPlace(place);
    },
    /** Keeps the own song with the learner, if there is room for it. */
    keepSong: () => {
      const { own, seats, heights } = songRef.current;
      if (!waits('seat') || !own || !isFull(songRef.current)) return;
      const { changeSongs, activeLearnerProfile } = useGameStore.getState();
      const songs = withSong(activeLearnerProfile.songs, songOf(seats, heights));
      if (songs) changeSongs(() => songs);
      change({ said: songs ? 'kept' : 'full' });
      if (songs) playMoment('star', soundEnabled);
    },
    /** Leaves a train to fill for a song to repeat. */
    echoNow: () => {
      const { own, echo, seats } = songRef.current;
      if (!grown || own || echo || !waits('listen', 'seat') || taskNow().kind !== 'fill') return;
      change({ phase: 'sounds', echo: newEcho(), left: seats, sings: null });
      notesRef.current = { next: 0, wait: FIRST };
      playSound('hop', soundEnabled);
    },
    /** The child sings one of the song. */
    echoes: (who: Singer) => {
      const { echo } = songRef.current;
      if (!waits('echoes') || !echo) return;
      const next = echo.at + 1;
      if (echo.song[echo.at] !== who) {
        voice(who, {}, true);
        change({ phase: 'slip' });
        return reportEcho();
      }
      voice(who, { at: next });
      if (next < echo.song.length) return;
      usePlaySessionStore.getState().noteRecord(next);
      playMoment('right', soundEnabled, BEAT);
      if (next < ECHO_MOST) return change({ phase: 'grows' });
      change({ phase: 'whole' });
      reportEcho();
    },
    /** Enough of repeating: the best is kept already. */
    echoDone: () => {
      const { echo, left } = songRef.current;
      if (!echo || !repeatedOf(echo) || !waits('sounds', 'echoes', 'grows')) return;
      notesRef.current = null;
      if (left) return leaveEcho();
      change({ phase: 'whole', echo: { ...echo, voice: null } });
      reportEcho();
    },
    /** Sings the train that stands there once more. */
    hear: () => {
      if (waits('seat', 'find')) notesRef.current = { next: 0, wait: 0 };
      const { echo } = songRef.current;
      if (!waits('echoes') || !echo) return;
      change({ phase: 'sounds', echo: anEcho(echo.song) });
      notesRef.current = { next: 0, wait: 0 };
    },
    /** Leaves a train to fill for a song of the child's own. */
    singFree: () => {
      const { own, seats, echo } = songRef.current;
      if (own || echo || !waits('listen', 'seat') || taskNow().kind !== 'fill') return;
      notesRef.current = null;
      change({
        phase: 'seat',
        own: true,
        left: seats,
        seats: nobody(),
        heights: level(),
        sings: null,
        said: null,
      });
      playSound('hop', soundEnabled);
    },
    /** Ends the child's own song; a train left for it comes back as it was. */
    goOn: () => {
      const { own, left } = songRef.current;
      if (!waits('seat') || !own) return;
      if (!left) return next();
      notesRef.current = null;
      change({ own: false, left: null, seats: left, sings: null, lit: null });
      playSound('hop', soundEnabled);
      usePlaySessionStore.getState().restartProblemTimer();
    },
    /** Seats one who belongs, or tells some who are in the right place, if `pay` goes through. */
    help: (pay: () => boolean) => {
      const task = taskNow();
      const { own, seats, known, echo } = songRef.current;
      if (own || echo) return;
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
