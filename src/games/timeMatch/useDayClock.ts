/**
 * A round of Keera kella: the child sets the hands for five things of the day, the day runs by
 * itself as a film, and then a running clock is stopped in time. All its time is the game loop's, so
 * a sheet stops it.
 */
import { useRef, useState } from 'react';
import { callOut, useVoices } from '../../components/animals/voices';
import { playMoment, playSound } from '../../engine/audio';
import {
  DAWN,
  DAY,
  dayTime,
  EVENTS_IN_DAY,
  inDayOrder,
  judgeStop,
  readHands,
  restAt,
  stopGoal,
  STOPS,
  sameHour,
  type DayEventId,
  type Stopped,
  timeName,
} from '../../engine/dayClock';
import { useGameLoop } from '../../hooks/useGameLoop';
import { usePhases } from '../../hooks/usePhases';
import { keptOf, usePlaySessionStore } from '../../stores/playSessionStore';
import type { TimeMatchProblem } from '../../types/game';
import type { GameViewProps } from '../registry';
import { HAPPENINGS } from './pictures';

/**
 * `set` while the child turns the hands, `came` when the thing happens, `film` as the day runs,
 * `ready` before the clock runs by itself, `run` until it is `stopped`.
 */
type Phase = 'set' | 'came' | 'film' | 'ready' | 'run' | 'stopped';

export interface Day {
  phase: Phase;
  /** Which thing of the day, or which time to stop at, a missed one counted too. */
  turn: number;
  /** Where the hands last came to rest, and how often they did at a wrong time. */
  at: number;
  rests: number;
  reading: 'half' | 'wrong' | null;
  /** The hint set the hour. */
  hinted: boolean;
  shown: DayEventId | null;
  goal: number;
  result: Stopped | null;
}

const LASTS = { came: 2.2, ready: 1.6, stopped: 2.3 };
const FILM = { dawn: 0.9, least: 0.3, minute: 0.005, hold: 1.2, stillHold: 1.4 };
/** The hint turns the hands this long. */
const TURN_S = 0.6;
/** Wrong rests after which a right one is no longer the child's first try. */
const TRIES = 2;

/** A round left before its end: the hands where they rested, or a clock that gets ready to run again. */
const goOn = (day: Day): Day => {
  const { phase, turn } = day;
  if (phase === 'came') return day;
  // A hint cut short had not set the hour yet, so it can be asked for again.
  if (phase === 'set') return { ...day, hinted: day.hinted && sameHour(day.at, day.goal) };
  return {
    ...day,
    phase: 'ready',
    turn: phase === 'film' ? 0 : phase === 'stopped' ? turn + 1 : turn,
    shown: null,
    result: null,
  };
};

/** `paint` shows a time on the clock and in the wood; on every frame, past React. */
export function useDayClock(
  problem: TimeMatchProblem,
  {
    ready,
    paused,
    still,
    soundEnabled,
    onAnswer,
  }: {
    ready: boolean;
    paused: boolean;
    /** Less motion: the film goes from one thing to the next. */
    still: boolean;
    soundEnabled: boolean;
    onAnswer: GameViewProps['onAnswer'];
  },
  paint: (minutes: number) => void,
) {
  useVoices(problem.events.map(({ id }) => id));
  const [kept] = useState(() => keptOf<{ day: Day; stops: number }>('round', problem.uid));
  const stopsRef = useRef(kept?.stops ?? 0);
  const {
    now: day,
    nowRef: dayRef,
    sinceRef,
    change,
  } = usePhases<Day>(
    () =>
      kept
        ? goOn(kept.day)
        : {
            phase: 'set',
            turn: 0,
            at: problem.start,
            rests: 0,
            reading: null,
            hinted: false,
            shown: null,
            goal: problem.events[0]!.at,
            result: null,
          },
    (now) =>
      usePlaySessionStore
        .getState()
        .keep('round', problem.uid, { day: now, stops: stopsRef.current }),
  );
  const timeRef = useRef(day.phase === 'ready' ? DAWN : day.at);
  /** The hands on their own way to a time, and what comes when they are there. */
  const glideRef = useRef<{ from: number; to: number; lasts: number; then: () => void } | null>(
    null,
  );
  /** The film's things still to come. */
  const filmRef = useRef<{ id: DayEventId; at: number }[]>([]);

  const glide = (to: number, lasts: number, then: () => void) => {
    sinceRef.current = 0;
    glideRef.current = { from: timeRef.current, to, lasts: still ? 0 : lasts, then };
  };

  /** `byHint` when the hint alone brought the hands here. */
  const rest = (byHint = false) => {
    const at = restAt(timeRef.current, problem.step);
    timeRef.current = at;
    const { goal, rests, turn } = dayRef.current;
    if (at === dayRef.current.at) return;
    const reading = readHands(at, goal);
    if (reading !== 'right') {
      // The right hands in the wrong half of the day are on their way, and no wrong try.
      change({ at, reading, rests: reading === 'half' ? rests : rests + 1 });
      playSound('tap', soundEnabled);
      if (reading !== 'half') usePlaySessionStore.getState().noteMiss();
      return;
    }
    change({ phase: 'came', at, reading: null, shown: problem.events[turn]!.id });
    playMoment('right', soundEnabled);
    callIn(problem.events[turn]!.id);
    onAnswer(true, { revealed: byHint || rests >= TRIES, item: timeName(goal) });
  };

  const askEvent = (turn: number) => {
    change({
      phase: 'set',
      turn,
      rests: 0,
      reading: null,
      hinted: false,
      shown: null,
      goal: problem.events[turn]!.at,
    });
    usePlaySessionStore.getState().startTask();
  };
  const getReady = () => {
    glideRef.current = null;
    timeRef.current = DAWN;
    change({ phase: 'ready', turn: 0, shown: null });
  };
  /** One that sleeps is let sleep. */
  const callIn = (id: DayEventId) => {
    if (HAPPENINGS[id].act !== 'sleep') callOut(id, soundEnabled);
  };
  const comes = (id: DayEventId) => {
    change({ shown: id });
    callIn(id);
  };
  const nextOfFilm = () => {
    const next = filmRef.current.shift();
    const to = next ? DAWN + dayTime(next.at - DAWN) : DAWN + DAY;
    const lasts = FILM.least + (to - timeRef.current) * FILM.minute;
    glide(to, lasts, next ? () => comes(next.id) : getReady);
  };
  const playFilm = () => {
    change({ phase: 'film', shown: null });
    filmRef.current = inDayOrder(problem.events);
    glide(timeRef.current + dayTime(DAWN - timeRef.current), FILM.dawn, () => {
      timeRef.current = DAWN;
      nextOfFilm();
    });
  };
  const runTo = (turn: number) => {
    timeRef.current = dayTime(timeRef.current);
    change({ phase: 'run', turn, goal: stopGoal(problem, turn, timeRef.current), result: null });
    usePlaySessionStore.getState().startTask();
  };

  const tick = (dt: number) => {
    const { phase, turn } = dayRef.current;
    const hour = Math.floor(timeRef.current / 60);
    const since = (sinceRef.current += dt);
    const way = glideRef.current;
    if (way) {
      const share = way.lasts ? Math.min(1, since / way.lasts) : 1;
      timeRef.current = way.from + (way.to - way.from) * share;
      if (share < 1) return;
      glideRef.current = null;
      sinceRef.current = 0;
      way.then();
    } else if (phase === 'came' && since >= LASTS.came) {
      if (turn + 1 < EVENTS_IN_DAY) askEvent(turn + 1);
      else playFilm();
    } else if (phase === 'film' && since >= (still ? FILM.stillHold : FILM.hold)) nextOfFilm();
    else if (phase === 'ready' && since >= LASTS.ready) runTo(turn);
    else if (phase === 'run') {
      timeRef.current += dt * problem.pace;
      if (Math.floor(timeRef.current / 60) !== hour) playSound('tap', soundEnabled);
    } else if (phase === 'stopped' && since >= LASTS.stopped && stopsRef.current < STOPS) {
      // A lost round stays as it is until its end screen.
      if (usePlaySessionStore.getState().round?.status !== 'lost') runTo(turn + 1);
    }
  };

  useGameLoop(ready && !paused, (dt) => {
    const before = timeRef.current;
    tick(dt);
    if (timeRef.current !== before) paint(timeRef.current);
  });

  const sets = () => dayRef.current.phase === 'set' && !glideRef.current;
  return {
    day,
    timeRef,
    /** Turns the hands by so many minutes; `rest` lets them go. */
    turn: (minutes: number) => {
      if (!sets() || paused) return;
      const hour = Math.floor(timeRef.current / 60);
      timeRef.current = dayTime(timeRef.current + minutes);
      if (Math.floor(timeRef.current / 60) !== hour) playSound('tap', soundEnabled);
      paint(timeRef.current);
    },
    /** Under a sheet too: a finger may let go after it has opened. */
    rest: () => {
      if (sets()) rest();
      paint(timeRef.current);
    },
    stop: () => {
      if (dayRef.current.phase !== 'run' || paused) return;
      const result = judgeStop(timeRef.current, dayRef.current.goal);
      const right = result.stars > 0;
      if (right) stopsRef.current += 1;
      change({ phase: 'stopped', result });
      playMoment(right ? 'right' : 'wrong', soundEnabled);
      onAnswer(right);
    },
    skip: () => {
      if (dayRef.current.phase === 'film' && !paused) getReady();
    },
    /** Sets the hour if `pay` goes through; the minutes stay the child's. */
    setHour: (pay: () => boolean) => {
      const { hinted, goal } = dayRef.current;
      const now = restAt(timeRef.current, problem.step);
      if (!sets() || paused || hinted || sameHour(now, goal) || !pay()) return;
      change({ hinted: true });
      const to = goal - (goal % 60) + (now % 60);
      glide(to, TURN_S, () => {
        if (goal === to) rest(true);
        else change({ at: to, reading: null });
      });
    },
  };
}
