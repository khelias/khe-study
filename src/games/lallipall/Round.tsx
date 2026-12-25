/** The round: three tracks, one in each place, each with a few throws. */
import React, { useEffect, useRef, useState } from 'react';
import { Users } from 'lucide-react';
import {
  endFirstMove,
  markAsked,
  markFirst,
  markNudge,
  useFirstMove,
} from '../../components/markFirst';
import { PaidHintButtons } from '../../components/shared';
import { WorldFrame } from '../../components/world/WorldFrame';
import { playMoment, playSound } from '../../engine/audio';
import { clearTrack } from '../../engine/lallipall';
import { usePhases } from '../../hooks/usePhases';
import { useProfileText } from '../../hooks/useProfileText';
import { useTranslation } from '../../i18n/useTranslation';
import { useGameStore } from '../../stores/gameStore';
import { keptOf, usePlaySessionStore } from '../../stores/playSessionStore';
import type { LallipallProblem } from '../../types/game';
import { fill } from '../../utils/fill';
import { GAME_CONFIG } from '../data';
import type { GameViewProps } from '../registry';
import { useAct, type OnField } from './act';
import { Crates, Goal, Throws } from './Counter';
import { Flights } from './Flights';
import { useFlights } from './useFlights';
import { useThrowing } from './useThrowing';
import { HatIcon } from './HatIcon';
import { Pad } from './Pad';
import { fullPull } from './pull';
import { afterThrow, freshPlay, goOn, type Phase, type Play } from './play';
import { callAll, playEvent } from './sounds';
import { trackOf, type Track } from './tracks';

/** Seconds: how long joy lasts, when a lost track is told of, and when it is laid again. */
const LASTS = { joy: 2.1, tells: 0.9, lost: 2.9 };
/** How often the marks for the hand are put where he is. */
const LOOKS = 0.25;

interface RoundProps extends OnField {
  problem: LallipallProblem;
  onAnswer: GameViewProps['onAnswer'];
  stars: number;
  spendStars?: (count: number) => boolean;
  onTwo: () => void;
  onHats: () => void;
}

interface Marks {
  x: number;
  y: number;
  /** The box of the crates and of the way to them. */
  crates: { left: number; top: number; width: number; height: number };
}

export const Round: React.FC<RoundProps> = ({
  problem: { uid, tracks },
  fieldRef,
  actRef,
  made,
  paused,
  calm,
  soundEnabled,
  hat,
  onAnswer,
  stars,
  spendStars,
  onTwo,
  onHats,
}) => {
  const t = useTranslation();
  const text = t.games.lallipall;
  const { formatText } = useProfileText();
  const toShow = useFirstMove();
  const hints = GAME_CONFIG.lallipall?.paidHints ?? [];
  const changeBall = useGameStore((state) => state.changeBall);
  const begun = usePlaySessionStore(({ round }) => !round || round.answered > 0 || round.lostLife);
  const { now, nowRef, sinceRef, change } = usePhases<Play>(
    () => {
      const kept = keptOf<Play>('round', uid);
      return kept ? goOn(kept, tracks.length) : freshPlay(0);
    },
    (play) => usePlaySessionStore.getState().keep('round', uid, play),
  );
  const { phase, turn, throws, left, laid, past } = now;
  const track = trackOf(tracks[turn]!);
  const ice = track.place === 'ice';
  const { held, pad } = useThrowing({
    fieldRef,
    soundEnabled,
    made: () => nowRef.current.throws,
    change,
    onLaunched: () => toShow && endFirstMove(),
  });
  const [marks, setMarks] = useState<Marks | null>(null);
  const { flights, fly, land, counterRef } = useFlights(calm);
  const lookedRef = useRef(0);
  const demoRef = useRef(0);

  const enter = (next: Phase, leftNow: number) => {
    const field = fieldRef.current;
    if (next === 'joy') {
      const { ball, hat: brought } = clearTrack(
        useGameStore.getState().activeLearnerProfile.ball,
        tracks[nowRef.current.turn]!,
      );
      // Stored at once: a child who goes away now has cleared it all the same. A field laid again
      // brings no hat a second time, so the one it brought is kept.
      changeBall(() => ball);
      change({ phase: 'joy', left: leftNow, hat: brought ?? nowRef.current.hat });
      field?.setMood('joy');
      playMoment('right', soundEnabled);
      callAll(soundEnabled);
    } else if (next === 'lost') {
      change({ phase: 'lost', left: leftNow });
      field?.setMood('sad');
    } else change({ phase: next, left: leftNow });
  };

  // The field is laid by the throws made on it: anew for each track, and again for a child who comes
  // back or when the graphics were lost.
  const layRef = useRef<() => void>(() => undefined);
  useEffect(() => {
    layRef.current = () => {
      const field = fieldRef.current;
      if (!field) return;
      const { throws: done, past: sees, turn: at } = nowRef.current;
      const here = trackOf(tracks[at]!);
      field.jumper(null);
      field.wear(hat, true);
      const stand = field.lay(here, done);
      field.setPast(sees);
      enter(done.length === 0 ? 'aim' : afterThrow(stand, done.length, here.throws), stand);
    };
  });
  useEffect(() => {
    layRef.current();
  }, [made, laid]);

  const next = () => {
    const { turn: at, laid: times } = nowRef.current;
    change({ told: true });
    onAnswer(true, { item: tracks[at]! });
    if (at === tracks.length - 1) return;
    change(freshPlay(at + 1, times + 1));
    usePlaySessionStore.getState().startTask();
  };

  const look = () => {
    const field = fieldRef.current;
    if (!field) return;
    const spots = field.crates().map((crate) => field.locate(crate));
    if (spots.length === 0) return;
    const { x, y } = field.locate({ x: 0, y: 0.75, z: 0 });
    const [xs, ys] = [spots.map((spot) => spot.x), spots.map((spot) => spot.y)];
    const [near, high] = [Math.min(...xs) - 26, Math.min(...ys) - 26];
    const crates = {
      left: Math.round(near),
      top: Math.round(high),
      width: Math.round(Math.max(...xs) + 26 - near),
      // Down to him, so that the dots he flies along are lit as well.
      height: Math.round(Math.max(Math.max(...ys) + 26, y - 60) - high),
    };
    const found = { x: Math.round(x), y: Math.round(y), crates };
    setMarks((old) => (JSON.stringify(old) === JSON.stringify(found) ? old : found));
  };

  useAct(actRef, {
    onEvent: (event) => {
      playEvent(event, soundEnabled);
      if (event.what !== 'gone') return;
      change({ left: event.left });
      const from = fieldRef.current?.locate({ x: event.x, y: 0, z: event.z });
      if (from) fly(from);
    },
    onStill: (stands) => {
      change({ phase: 'back', left: stands });
      const over = afterThrow(stands, nowRef.current.throws.length, track.throws);
      if (over === 'lost') fieldRef.current?.setMood('sad');
      playSound('hop', soundEnabled);
    },
    onHome: () => {
      const { left: stands, throws: done } = nowRef.current;
      enter(afterThrow(stands, done.length, track.throws), stands);
      usePlaySessionStore.getState().restartProblemTimer();
    },
    onFrame: (dt) => {
      const since = (sinceRef.current += dt);
      const { phase: at, told, hat: brought, turn: which, laid: times } = nowRef.current;
      if (at === 'aim') {
        if ((lookedRef.current -= dt) <= 0) {
          lookedRef.current = LOOKS;
          look();
        }
        // While the hand shows the pull, the dots show what it does.
        if (toShow && !held) {
          demoRef.current += dt;
          const pull = 0.24 - 0.24 * Math.cos((demoRef.current * Math.PI * 2) / 2.6);
          fieldRef.current?.setAim({ pull, turn: 0 });
        }
      }
      if (at === 'joy' && since >= LASTS.joy && !told) {
        if (!brought) return next();
        change({ phase: 'hat' });
        fieldRef.current?.clear(track.place);
        fieldRef.current?.wear(brought, true);
        fieldRef.current?.setMood('joy');
        playMoment('star', soundEnabled);
      }
      if (at !== 'lost') return;
      if (since >= LASTS.tells && !told) {
        change({ told: true });
        // No skill is wrong here, so it is no wrong answer either; it costs a life.
        onAnswer(false, { item: tracks[which]!, revealed: true });
      }
      // A lost round stays as it is until its end screen.
      if (since < LASTS.lost || usePlaySessionStore.getState().round?.status !== 'playing') return;
      change({ ...freshPlay(which, times + 1), past: nowRef.current.past });
    },
  });

  // Nothing is pulled any more once the hand is gone.
  useEffect(() => {
    if (!toShow) fieldRef.current?.setAim(null);
  }, [toShow, fieldRef]);

  const waits = phase === 'aim' && !held;
  const opens = waits && !begun && turn === 0 && throws.length === 0;
  const line = formatText(saying(now, track, toShow, text));
  const shownThrows = track.throws - throws.length;
  return (
    <>
      <div data-phase={phase} data-track={track.id} data-testid="lalli-round" className="contents">
        <WorldFrame
          className="lalli-over"
          taskKey={`${uid} ${turn} ${laid}`}
          ready
          status={line}
          prompt={
            phase === 'hat' ? null : (
              <div className="flex flex-col items-center gap-1 low:flex-row low:gap-4">
                {line && (
                  <p className="flex items-center justify-center gap-2.5 text-balance">
                    {phase === 'aim' && throws.length === 0 && !toShow && <Goal ice={ice} />}
                    <span>{line}</span>
                  </p>
                )}
                <p ref={counterRef} className="flex items-center justify-center gap-4">
                  <Throws
                    left={shownThrows}
                    all={track.throws}
                    label={fill(text.throws, { count: shownThrows })}
                  />
                  <Crates left={left} label={fill(text.crates, { count: left })} />
                </p>
              </div>
            )
          }
          hint={
            phase === 'hat' ? null : (
              <PaidHintButtons
                hints={hints}
                stars={stars}
                isOff={() => phase !== 'aim' || past}
                onHintClick={() => {
                  if (!spendStars?.(hints[0]?.cost ?? 0)) return;
                  change({ past: true });
                  fieldRef.current?.setPast(true);
                }}
                placement="inline"
              />
            )
          }
        >
          {(screen, safe) => (
            <div className="absolute inset-0 select-none">
              {phase !== 'hat' && (
                <Pad label={text.field} aims={phase === 'aim'} off={paused} {...pad} />
              )}
              {waits && marks && (
                <>
                  <span
                    aria-hidden
                    {...markFirst(toShow)}
                    {...markNudge(!toShow)}
                    className="lalli-mark"
                    style={{ left: marks.x, top: marks.y }}
                  />
                  <span
                    aria-hidden
                    {...markFirst(toShow, 'to')}
                    {...markNudge(!toShow, 'to')}
                    className="lalli-mark"
                    style={{
                      left: marks.x,
                      top: Math.min(
                        screen.height - 24,
                        marks.y + fullPull(window.innerHeight) * 0.6,
                      ),
                    }}
                  />
                  {toShow && (
                    <span
                      aria-hidden
                      {...markAsked}
                      className="pointer-events-none absolute"
                      style={marks.crates}
                    />
                  )}
                </>
              )}
              {opens && !toShow && (
                <div
                  className="pointer-events-none absolute flex justify-between"
                  style={{ left: safe.left + 12, width: safe.width - 24, bottom: 18 }}
                >
                  <SideSign label={text.hats} onClick={onHats}>
                    <HatIcon size={36} />
                  </SideSign>
                  <SideSign label={text.two} onClick={onTwo}>
                    <Users size={32} strokeWidth={2.6} aria-hidden />
                  </SideSign>
                </div>
              )}
            </div>
          )}
        </WorldFrame>
        <Flights flights={flights} onLand={land} />
      </div>
      {phase === 'hat' && now.hat && now.hat !== 'none' && (
        <div className="lalli-foot" data-testid="lalli-new-hat">
          <h2 className="ui-title ui-title-cut">{text.got[now.hat]}</h2>
          <button
            type="button"
            className="ui-btn ui-btn-primary min-w-44"
            onClick={() => {
              playSound('tap', soundEnabled);
              next();
            }}
          >
            {text.goOn}
          </button>
        </div>
      )}
    </>
  );
};

/** A thing to go to before the round begins, with its name under it. */
const SideSign: React.FC<{ label: string; onClick: () => void; children: React.ReactNode }> = ({
  label,
  onClick,
  children,
}) => (
  <button
    type="button"
    onClick={onClick}
    className="pointer-events-auto flex flex-col items-center gap-2"
  >
    <span className="ui-sign" style={{ width: 64, height: 64 }}>
      {children}
    </span>
    <span className="world-say rounded-lg px-2 text-lg font-bold leading-snug text-ink">
      {label}
    </span>
  </button>
);

/** What to do now, or what has happened; nothing while he is in the air. */
function saying(
  { phase, throws, left }: Play,
  { place, wind, beasts, bouncers }: Track,
  toShow: boolean,
  text: ReturnType<typeof useTranslation>['games']['lallipall'],
): string {
  const on = place === 'ice' ? 'ice' : 'water';
  const count = (one: string, other: string) => (left === 1 ? one : fill(other, { count: left }));
  if (phase === 'joy') return text.cleared[on];
  if (phase === 'lost') return count(text.stayed_one, text.stayed_other);
  if (phase !== 'aim') return '';
  if (throws.length > 0) return count(text.left_one, text.left_other);
  if (toShow) return text.pull;
  const first = beasts[0]?.beast;
  if (first) return text.meets[first];
  if (bouncers.length > 0) return text.throwsUp[place];
  return wind ? text.wind : text.goal[on];
}
