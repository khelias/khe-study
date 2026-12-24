/**
 * A round of Tähistaevas: the child turns the sky until a figure stands on its stars, or looks for one
 * in it. The camera and the picture move on the sky's own frames, past React; `now` changes only when
 * something happened.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { playChord, playMoment, playScaleNote, playSound } from '../../engine/audio';
import { usePhases } from '../../hooks/usePhases';
import { useGameStore } from '../../stores/gameStore';
import { keptOf, usePlaySessionStore } from '../../stores/playSessionStore';
import type { Constellation, StarMapperProblem, StarTask } from '../../types/game';
import { clamp } from '../../utils/clamp';
import type { GameViewProps } from '../registry';
import { CATCH, paintNight, RISE, type Phase, type Shown } from './paint';
import { keepRung, nextRung, RUNG, rungOf } from './rungs';
import {
  bestEveningUtc,
  horizontalToVector,
  vectorToHorizontal,
  wrap360,
  type Camera,
  type Vec3,
} from './sky/astro';
import { skyFigure, type SkyFigure } from './sky/figure';
import type { Point } from './sky/frame';
import { useSkyMotion } from './sky/useSkyMotion';
import {
  awayFrom,
  degreesPerPx,
  HOME_WITHIN,
  homeOf,
  horizonY,
  nearestTo,
  nearness,
  onStage,
  pickAt,
  turnOf,
  wayTo,
  type Box,
  type Stage,
} from './sky/stage';
import { METEOR_ID } from './treasures';

export interface Stars {
  phase: Phase;
  /** Which of the round's figures. */
  turn: number;
  /** Tapped wrong ones, and whether the lamp was taken. */
  misses: number;
  helped: boolean;
  /** The one tapped by mistake, while its name is said. */
  wrong: string | null;
  /** A treasure's card. */
  treasure: string | null;
  /** Minu taevas: at which moment, and whose card is open. */
  sky: { utcMs: number; shown: string | null } | null;
}

/** Seconds after which a finding task's figure lights up by itself. */
const SHOWS_AFTER = 45;
/** Sparks would only point at what is on the screen already. */
const IN_SIGHT = 12;
const HAND_AFTER = 1.8;
const WRONG_SAID_MS = 2200;
/** How fast the camera goes to a place, in ms. */
const GLIDE = { home: 160, start: 420 };
/** Pixels a finger may move and still tap, and how near a star it plays it. */
const TAP = 9;
const STRUM = 34;
const KEY_STEP = 5;
const METEOR = { lasts: 1.6, gap: 9, more: 22, tap: 60 };

const FRESH = { misses: 0, helped: false, wrong: null, treasure: null };

/** Which pair of keys turns the sky which way, in degrees. */
const KEYS: Record<string, readonly [yaw: number, pitch: number]> = {
  ArrowLeft: [-KEY_STEP, 0],
  ArrowRight: [KEY_STEP, 0],
  ArrowUp: [0, KEY_STEP],
  ArrowDown: [0, -KEY_STEP],
};

/** Coming back goes on with the same figure, from the start if it was not home. */
const goOn = (kept: Stars): Stars => ({
  ...kept,
  ...FRESH,
  sky: null,
  phase: kept.phase === 'home' || kept.phase === 'fit' ? 'home' : 'rise',
});

export function useStars(
  problem: StarMapperProblem,
  {
    ready,
    still,
    soundEnabled,
    onAnswer,
    nameOf,
    pack,
    drawnStars,
  }: {
    ready: boolean;
    /** Less motion. */
    still: boolean;
    soundEnabled: boolean;
    onAnswer: GameViewProps['onAnswer'];
    nameOf: (id: string) => string;
    /** Every constellation there is, for Minu taevas. */
    pack: readonly Constellation[];
    /** The sky has no stars of its own. */
    drawnStars: boolean;
  },
) {
  const { now, nowRef, sinceRef, change } = usePhases<Stars>(
    () => {
      const kept = keptOf<Stars>('round', problem.uid);
      return kept ? goOn(kept) : { phase: 'rise', turn: 0, sky: null, ...FRESH };
    },
    (state) => usePlaySessionStore.getState().keep('round', problem.uid, state),
  );
  const learnerId = useGameStore((state) => state.activeLearnerId) ?? '';
  const [rung, setRung] = useState(() => rungOf(learnerId, problem.rung));

  const task = problem.tasks[now.turn]!;
  const finds = task.kind === 'find';
  const figures = useMemo(
    () => new Map(problem.others.map((one) => [one.id, skyFigure(one, problem.sceneUtc)])),
    [problem],
  );
  const figure = figures.get(task.constellation.id)!;
  const atHome = now.turn + (now.phase === 'home' ? 1 : 0);
  const known = useMemo(() => {
    const ids = new Set(problem.foundIds);
    for (const { constellation } of problem.tasks.slice(0, atHome)) ids.add(constellation.id);
    return pack.filter(({ id }) => ids.has(id));
  }, [atHome, pack, problem]);
  const skyAt = now.sky?.utcMs;
  const found = useMemo(
    () => (skyAt === undefined ? [] : known.map((one) => skyFigure(one, skyAt))),
    [known, skyAt],
  );
  /** Those that have not set, not even in part: the camp lies in front of the rest. */
  const standing = useMemo(
    () => found.filter(({ stars }) => stars.every((star) => vectorToHorizontal(star).alt > 0)),
    [found],
  );

  const stageRef = useRef<Stage | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const campRef = useRef<HTMLDivElement>(null);
  /** Buttons that stand on something in the sky, with its direction. */
  const pinned = useRef(new Map<string, { element: HTMLElement; v: Vec3 }>());
  const roomRef = useRef<Box | null>(null);
  const sceneUtcRef = useRef(problem.sceneUtc);

  const motion = useSkyMotion(still);
  const { cameraRef } = motion;
  const pointerRef = useRef<{ id: number; x: number; y: number; from: Point; at: number } | null>(
    null,
  );
  /** Seconds the game has run, when it was last touched, and the last note on the way. */
  const clockRef = useRef(0);
  const touchedRef = useRef({ at: 0, ever: false });
  const noteRef = useRef(0);
  const caughtRef = useRef(0);
  const drawnRef = useRef<Point[]>([]);
  const struckRef = useRef<{ last: number; at: number[] }>({ last: -1, at: [] });
  const meteorRef = useRef<{ from: Vec3; to: Vec3; start: number } | null>(null);
  const nextMeteorRef = useRef(METEOR.gap);
  const lastFrameRef = useRef<number | null>(null);
  /** Which task the camera was last set for. */
  const setForRef = useRef(-1);
  const beforeSkyRef = useRef<Camera | null>(null);
  const wrongTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(wrongTimer.current), []);

  const clearStruck = () => {
    struckRef.current = { last: -1, at: [] };
  };

  /** The sky at the task's start: to the side of the figure, low enough for the camp to be seen. */
  const setOut = (stage: Stage) => {
    const turnIndex = nowRef.current.turn;
    const first = setForRef.current < 0;
    setForRef.current = turnIndex;
    clearStruck();
    caughtRef.current = 0;
    touchedRef.current = { at: clockRef.current, ever: turnIndex > 0 };
    const home = homeOf(figure, stage);
    if (nowRef.current.phase === 'home') {
      motion.goTo(home);
      return;
    }
    const start = {
      yaw: wrap360(home.yaw + task.turn),
      pitch: stage.width < stage.height ? 14 : 13,
      fov: home.fov,
    };
    motion.goTo(start, first ? 0 : GLIDE.start);
  };

  const bringHome = () => {
    const stage = stageRef.current;
    if (!stage) return;
    caughtRef.current = 0;
    // The finger that brought it is done: lifted, it must not stop the glide.
    pointerRef.current = null;
    change({ phase: 'fit', wrong: null });
    motion.goTo(homeOf(figure, stage), GLIDE.home);
  };

  const pick = (one: SkyFigure | null) => {
    const { phase, misses, helped } = nowRef.current;
    if (!one || phase !== 'seek' || !finds) return;
    if (one.id === figure.id) {
      const to = nextRung(rung, misses === 0 && !helped);
      setRung(to);
      keepRung(learnerId, problem.rung, to);
      bringHome();
      return;
    }
    playSound('tap', soundEnabled);
    change({ wrong: one.id, misses: misses + 1 });
    clearTimeout(wrongTimer.current);
    wrongTimer.current = setTimeout(() => change({ wrong: null }), WRONG_SAID_MS);
  };

  const strum = ([x, y]: Point) => {
    let [star, least] = [-1, STRUM];
    drawnRef.current.forEach((p, i) => {
      const far = Math.hypot(p[0] - x, p[1] - y);
      if (far < least) [star, least] = [i, far];
    });
    const struck = struckRef.current;
    if (star >= 0 && star !== struck.last) {
      playScaleNote(star, soundEnabled);
      struck.at[star] = clockRef.current;
    }
    struck.last = star;
  };

  const flyMeteor = (camera: Camera) => {
    const clock = clockRef.current;
    if (meteorRef.current || still || finds || clock < nextMeteorRef.current) return;
    const alt = clamp(camera.pitch + 6 + Math.random() * camera.fov * 0.25, 14, 80);
    const az = camera.yaw + (Math.random() - 0.5) * camera.fov * 0.5;
    const side = Math.random() < 0.5 ? -10 : 10;
    meteorRef.current = {
      from: horizontalToVector(alt, az),
      to: horizontalToVector(alt - 10, az + side),
      start: clock,
    };
  };

  /** What the task's own time brings, while no card and no other sky is over it. */
  const play = (dt: number, near: number, away: number) => {
    const { phase } = nowRef.current;
    const since = (sinceRef.current += dt);
    const clock = clockRef.current;
    if (phase === 'rise' && since > (still ? 0.1 : RISE + 0.2)) {
      touchedRef.current.at = clock;
      change({ phase: 'seek' });
    } else if (phase === 'seek') {
      // Not when the camera goes by on its own way back from Minu taevas.
      if (!finds && away < HOME_WITHIN && !motion.glides()) bringHome();
      // Warmer and colder, to be heard: the notes climb and hurry as the figure nears its stars.
      else if (!finds && near > 0.05 && clock - touchedRef.current.at < 2.5) {
        if (clock - noteRef.current > noteGap(near)) {
          noteRef.current = clock;
          playScaleNote(noteFor(near), soundEnabled);
        }
      }
    } else if (phase === 'fit') {
      const stars = figure.stars.length;
      while (caughtRef.current < stars && since > CATCH.first + caughtRef.current * CATCH.each) {
        playScaleNote(caughtRef.current, soundEnabled);
        caughtRef.current += 1;
      }
      if (since > CATCH.first + 0.3 + stars * CATCH.each) {
        playChord(soundEnabled);
        change({ phase: 'home' });
      }
    }
    if (phase === 'seek') flyMeteor(cameraRef.current);
  };

  /** Called by the sky before it draws each frame. */
  const frame = (timeMs: number) => {
    const dt = clamp((timeMs - (lastFrameRef.current ?? timeMs)) / 1000, 0, 0.05);
    lastFrameRef.current = timeMs;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !ready) return;
    clockRef.current += dt;
    const { sky, treasure } = nowRef.current;
    if (setForRef.current !== nowRef.current.turn) setOut(stage);

    motion.step(dt * 1000, pointerRef.current !== null);
    const camera = cameraRef.current;
    const away = awayFrom(camera, figure);
    const near = nearness(away);
    const clock = clockRef.current;
    if (meteorRef.current && clock - meteorRef.current.start > METEOR.lasts) {
      meteorRef.current = null;
      nextMeteorRef.current = clock + METEOR.gap + Math.random() * METEOR.more;
    }
    if (!sky && !treasure) play(dt, near, away);

    const horizon = horizonY(camera, stage);
    if (campRef.current) campRef.current.style.transform = `translate3d(0, ${horizon}px, 0)`;
    const at = onStage(camera, stage);
    const lowest = Math.min(horizon, stage.height);
    for (const { element, v } of pinned.current.values()) {
      const p = at(v);
      const seen = p.visible && p.x > 0 && p.x < stage.width && p.y > stage.top && p.y < lowest;
      element.style.visibility = seen ? 'visible' : 'hidden';
      element.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -50%)`;
    }

    if (import.meta.env.DEV && canvas) tellChecks(canvas, figure, camera, stage);
    const g = canvas?.getContext('2d');
    if (!canvas || !g) return;
    const scale = canvas.width / Math.max(1, stage.width);
    g.setTransform(scale, 0, 0, scale, 0, 0);
    drawnRef.current = paintNight(g, show(stage, camera, away, near));
  };

  const show = (stage: Stage, camera: Camera, away: number, near: number): Shown => {
    const { phase, misses, helped, wrong, sky, treasure } = nowRef.current;
    const clock = clockRef.current;
    const since = sinceRef.current;
    const aided = misses > 0 || helped;
    const idle = helped ? Infinity : clock - touchedRef.current.at;
    const seeks = phase === 'seek' && !treasure && !sky && !pointerRef.current;
    const looks = finds && (phase === 'seek' || phase === 'rise') && !sky;
    const meteor = meteorRef.current;
    const shownId = sky?.shown;
    const inCard = shownId ? found.find(({ id }) => id === shownId) : undefined;
    return {
      stage,
      camera,
      time: clock,
      since,
      phase: sky ? (inCard ? 'home' : 'seek') : phase,
      figure: inCard ?? figure,
      held: !finds && !sky,
      near,
      lit: sky ? 0 : litness(task.kind, problem.lit, { near, misses, since }),
      among: looks && (rung < RUNG.plain || aided) ? [...figures.values()] : [],
      joined: rung === RUNG.lines || aided,
      wrong: wrong ? (figures.get(wrong) ?? null) : null,
      sparks:
        seeks &&
        away > (finds ? IN_SIGHT : 0) &&
        idle > sparksAfter(task.kind, problem.lit, misses),
      hand:
        seeks && !touchedRef.current.ever && since > HAND_AFTER && nowRef.current.turn === 0
          ? since - HAND_AFTER
          : null,
      room: sky && !inCard ? null : roomRef.current,
      struck: struckRef.current.at,
      meteor: meteor && {
        from: meteor.from,
        to: meteor.to,
        at: Math.min(1, (clock - meteor.start) / METEOR.lasts),
      },
      found: sky ? standing.filter(({ id }) => id !== shownId) : [],
      still,
      starsAt: drawnStars ? sceneUtcRef.current : null,
    };
  };

  /** Minu taevas opens on tonight's sky, or on the best evening of a figure that is not up. */
  const openSky = (utcMs = problem.sceneUtc, shown: string | null = null) => {
    beforeSkyRef.current ??= motion.bound();
    sceneUtcRef.current = utcMs;
    motion.stop();
    clearStruck();
    change({ sky: { utcMs, shown }, treasure: null });
  };
  const closeSky = () => {
    sceneUtcRef.current = problem.sceneUtc;
    if (beforeSkyRef.current) motion.goTo(beforeSkyRef.current, GLIDE.start);
    beforeSkyRef.current = null;
    touchedRef.current.at = clockRef.current;
    clearStruck();
    change({ sky: null });
  };
  const lookAt = (one: Constellation) => {
    const up = problem.others.some(({ id }) => id === one.id);
    const utcMs = up ? problem.sceneUtc : bestEveningUtc(one.bestEvening);
    openSky(utcMs, one.id);
    const stage = stageRef.current;
    if (stage) motion.goTo(homeOf(skyFigure(one, utcMs), stage), GLIDE.home);
    playSound('tap', soundEnabled);
  };

  const makeRoom = useCallback((card: HTMLElement, surface: HTMLElement) => {
    const stage = stageRef.current;
    if (stage) roomRef.current = roomBeside(card, surface, stage);
  }, []);

  const pointOf = (event: React.PointerEvent): Point => {
    const { left, top } = event.currentTarget.getBoundingClientRect();
    return [event.clientX - left, event.clientY - top];
  };
  const playsStars = () => {
    const { phase, sky } = nowRef.current;
    return sky ? sky.shown !== null : phase === 'home';
  };

  const bind = {
    onPointerDown: (event: React.PointerEvent) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      if (playsStars()) {
        struckRef.current.last = -1;
        strum(pointOf(event));
        return;
      }
      const { phase, sky, treasure } = nowRef.current;
      if ((pointerRef.current && !event.isPrimary) || treasure || (!sky && phase === 'fit')) return;
      if (!sky && phase === 'rise') change({ phase: 'seek' });
      if (sky) motion.stop();
      else motion.land();
      const from = pointOf(event);
      pointerRef.current = {
        id: event.pointerId,
        x: from[0],
        y: from[1],
        from,
        at: event.timeStamp,
      };
    },
    onPointerMove: (event: React.PointerEvent) => {
      if (playsStars()) {
        if (event.buttons > 0) strum(pointOf(event));
        return;
      }
      const held = pointerRef.current;
      const stage = stageRef.current;
      if (!held || !stage || event.pointerId !== held.id) return;
      const [x, y] = pointOf(event);
      // Taken only once it moves, so a tap still reaches a button that stands in the sky.
      if (
        Math.hypot(x - held.from[0], y - held.from[1]) > TAP &&
        !event.currentTarget.hasPointerCapture?.(held.id)
      ) {
        capture(event.currentTarget, held.id);
      }
      if (nowRef.current.phase === 'fit' && !nowRef.current.sky) return;
      const { yaw, pitch } = turnOf(cameraRef.current, x - held.x, y - held.y, stage);
      const ms = Math.max(1, event.timeStamp - held.at);
      motion.turn(yaw, pitch, ms);
      pointerRef.current = { ...held, x, y, at: event.timeStamp };
      touchedRef.current = { at: clockRef.current, ever: true };
    },
    onPointerUp: (event: React.PointerEvent) => {
      const held = pointerRef.current;
      if (!held || event.pointerId !== held.id) return;
      pointerRef.current = null;
      if (event.timeStamp - held.at > 80) motion.stop();
      const at = pointOf(event);
      if (Math.hypot(at[0] - held.from[0], at[1] - held.from[1]) <= TAP) tap(at);
    },
    onPointerCancel: () => {
      if (!pointerRef.current) return;
      pointerRef.current = null;
      motion.stop();
    },
    onKeyDown: (event: React.KeyboardEvent) => {
      const by = KEYS[event.key];
      if (!by || playsStars() || (nowRef.current.phase === 'fit' && !nowRef.current.sky)) return;
      event.preventDefault();
      if (nowRef.current.phase === 'rise') change({ phase: 'seek' });
      if (!nowRef.current.sky) motion.land();
      motion.turn(by[0], by[1]);
      touchedRef.current = { at: clockRef.current, ever: true };
    },
  };

  const tap = (point: Point) => {
    const stage = stageRef.current;
    const camera = cameraRef.current;
    if (!stage) return;
    const { sky } = nowRef.current;
    if (sky) {
      const one = pickAt(point, standing, '', camera, stage);
      const item = one && known.find(({ id }) => id === one.id);
      if (item) lookAt(item);
      return;
    }
    const meteor = meteorRef.current;
    if (meteor) {
      const at = onStage(camera, stage);
      const near = [at(meteor.from), at(meteor.to)].some(
        (p) => p.visible && Math.hypot(p.x - point[0], p.y - point[1]) < METEOR.tap,
      );
      if (near) {
        openTreasure(METEOR_ID);
        return;
      }
    }
    pick(pickAt(point, [...figures.values()], figure.id, camera, stage));
  };

  const openTreasure = (id: string) => {
    meteorRef.current = null;
    motion.stop();
    playMoment('star', soundEnabled);
    change({ treasure: id });
  };

  /** From the card on: the answer counts, and the next figure comes up. */
  const next = () => {
    const { phase, turn } = nowRef.current;
    if (phase !== 'home' || usePlaySessionStore.getState().round?.status !== 'playing') return;
    const { id } = task.constellation;
    if (turn + 1 < problem.tasks.length) change({ phase: 'rise', turn: turn + 1, ...FRESH });
    onAnswer(true, { asked: { label: nameOf(id), fact: id }, item: id });
  };

  const help = () => {
    playSound('tap', soundEnabled);
    change({ helped: true });
  };

  return {
    now,
    task,
    figure,
    figures,
    known,
    /** Less is shown in the picture of what to look for. */
    bare: rung >= RUNG.dots && now.misses === 0 && !now.helped,
    cameraRef,
    sceneUtcRef,
    stageRef,
    canvasRef,
    campRef,
    makeRoom,
    pinned,
    frame,
    bind,
    next,
    help,
    pick,
    openTreasure,
    closeTreasure: () => change({ treasure: null }),
    found,
    openMySky: () => {
      openSky();
      const stage = stageRef.current;
      const up = known.flatMap(({ id }) => figures.get(id) ?? []);
      const nearest = nearestTo(cameraRef.current, up);
      if (stage && nearest) motion.goTo(homeOf(nearest, stage), GLIDE.start);
    },
    closeSky,
    lookAt,
    closeCard: () => {
      const { sky } = nowRef.current;
      if (sky) change({ sky: { ...sky, shown: null } });
    },
  };
}

/** Seconds without a touch before sparks show the way; at once after a second wrong one. */
export function sparksAfter(
  kind: StarTask['kind'],
  lit: StarMapperProblem['lit'],
  misses: number,
): number {
  if (kind === 'find') return misses > 1 ? 0 : 15;
  return lit === 'always' ? 1.4 : 14;
}

/** How brightly the figure's own stars shine: looked for, only when the child needs it. */
export function litness(
  kind: StarTask['kind'],
  lit: StarMapperProblem['lit'],
  { near, misses, since }: { near: number; misses: number; since: number },
): number {
  if (kind === 'find') return misses > 1 || since > SHOWS_AFTER ? 0.9 : 0;
  return lit === 'always' ? 1 : Math.max(0, near * 1.6 - 0.5);
}

/** The nearer the figure, the higher the note and the sooner the next one. */
export const noteFor = (near: number): number => Math.floor(near * 9);
export const noteGap = (near: number): number => 0.82 - 0.64 * near;

/** For the checks that play with a finger (dev server only): what is asked, how far off, and which way. */
function tellChecks(canvas: HTMLElement, figure: SkyFigure, camera: Camera, stage: Stage): void {
  const away = awayFrom(camera, figure);
  const [x, y] = wayTo(camera, figure);
  const px = away / degreesPerPx(camera, stage);
  canvas.dataset.qaWay = JSON.stringify({ id: figure.id, away, x, y, px });
}

/** What a card leaves free: above it, or left of it where it stands beside. */
function roomBeside(card: HTMLElement, surface: HTMLElement, stage: Stage): Box {
  const left = card.getBoundingClientRect().left - surface.getBoundingClientRect().left;
  const beside = left > stage.width * 0.4;
  // Not from the rectangle: the card is still coming up when it is measured.
  const bottom = beside ? stage.height : card.offsetTop - surface.offsetTop;
  return {
    x: 12,
    y: stage.top + 8,
    width: (beside ? left : stage.width) - 24,
    height: Math.max(80, bottom - stage.top - 16),
  };
}

/** A pointer that is no longer active refuses to be captured. */
function capture(element: Element, pointerId: number): void {
  try {
    element.setPointerCapture?.(pointerId);
  } catch {
    // It ended before; the drag works without it.
  }
}
