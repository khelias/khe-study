/** One track of the map, from its first throw to the card with its stars. */
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowRight, Eye, RotateCcw } from 'lucide-react';
import { MovingHand } from '../../components/FirstMove';
import { markNudge } from '../../components/markFirst';
import { playMoment, playSinger, playSound } from '../../engine/audio';
import {
  CRATES,
  lastOf,
  TRACKS_A_LEVEL,
  type Climb,
  type Flyer,
  type Friend,
} from '../../engine/lallipall';
import { usePhases } from '../../hooks/usePhases';
import { useTranslation } from '../../i18n/useTranslation';
import { fill } from '../../utils/fill';
import { useAct, type OnField } from './act';
import { Back } from './Back';
import { afterOf, crateOf, isPast, leftIn, nextOf, starsOf, type Stars } from './climbUp';
import { ThrowPad } from './FlightPad';
import { LADDER, type Rung } from './ladder';
import type { Flight } from './play';
import { withFriends, type Placed } from './powerTracks';
import { fullPull } from './pull';
import { callWin } from './sounds';
import { FALLS, HAT_LANDS } from './stage/measures';
import type { Throw } from './stage/sim';
import { StarRow } from './StarRow';
import { useHeard, useLaying } from './useLaying';
import { useThrowing } from './useThrowing';
import { WinCard } from './WinCard';

interface LadderPlay {
  /** Cleared is `done`; a crate then `falls`, is `shut` till it is touched, and `open`; the `card` is last. */
  phase: Flight | 'done' | 'falls' | 'shut' | 'open' | 'card';
  throws: readonly Throw[];
  left: number;
  who: Flyer;
  /** Touches of this throw before he had the friend's skill. */
  before: number;
  /** The crate has been opened by now. */
  brought: boolean;
}
const FRESH: LadderPlay = {
  phase: 'aim',
  throws: [],
  left: 0,
  who: 'lalli',
  before: 0,
  brought: false,
};
const touchesOf = (throws: readonly Throw[]): number => {
  const last = throws[throws.length - 1];
  return (last?.taps.length ?? 0) + (last?.steers?.length ?? 0);
};
const NEAR = 64;
/** Seconds he hops before what comes next, and those who came out of a crate are looked at. */
const HOPS = 1.5;
const LOOKED_AT = 2;
/** Seconds between two looks at where things are on the screen. */
const LOOKS = 0.12;
/** The pull the hand shows, of all his strength, and how long one takes, as the hand does. */
const SHOWN_PULL = 0.6;
const PULL_LASTS = 2.6;

type At = { x: number; y: number };

interface LadderTrackProps extends OnField {
  at: number;
  climb: Climb;
  onWon: (stars: Stars) => void;
  /** A throw left crates standing. */
  onMissed: () => void;
  /** The crate of this level is opened. */
  onOpen: () => void;
  /** On to the next track; from the card what the day's round has brought may come first. */
  onOn: (from: 'card' | 'track') => void;
  /** There is something to go on to from the card though every track is cleared. */
  hasEnd: boolean;
  onMap: () => void;
  /** The first throw of all, before the child knows of the map: `onMap` and every way on lead home. */
  isFirstOfAll?: boolean;
}

export const LadderTrack: React.FC<LadderTrackProps> = ({
  at: number,
  climb,
  hasEnd,
  onWon,
  onMissed,
  onOpen,
  onOn,
  onMap,
  isFirstOfAll = false,
  fieldRef,
  actRef,
  made,
  paused,
  soundEnabled,
  hat,
  portraits,
}) => {
  const words = useTranslation().games.lallipall;
  const { track, choice, level }: Rung = LADDER[number]!;
  const { gold } = track;
  const spots = track.spots ?? [];
  const comes = CRATES[level];
  const { now, nowRef, sinceRef, change } = usePhases<LadderPlay>(FRESH, () => undefined);
  const { phase, throws, who, brought } = now;
  const [placed, setPlaced] = useState<Placed>(() => spots.map(() => null));
  const placedRef = useRef<Placed>(placed);
  /** The friend the child has picked up, and where the finger has them. */
  const [pickedUp, setPicked] = useState<Friend | null>(null);
  const [drag, setDrag] = useState<{ who: Friend; x: number; y: number; moved: boolean } | null>(
    null,
  );
  /** Where he and the stones are on the screen. */
  const [seen, setSeen] = useState<{ him: At; stones: readonly At[]; tray: At | null } | null>(
    null,
  );
  const boxRef = useRef<HTMLDivElement>(null);
  const lookRef = useRef(0);
  const demoRef = useRef(0);
  /** The browser makes a click of the end of a drag too. */
  const draggedRef = useRef(false);
  const { held, pad } = useThrowing({ fieldRef, soundEnabled, change });

  const crate = crateOf(climb, level);
  /** Until a track of the map is cleared, a hand shows how he is pulled on the one the child begins with. */
  const toShow = Object.keys(climb.won).length === 0 && number === nextOf(climb);
  const bring = () => {
    fieldRef.current?.bring(comes!.who ?? comes!.hat);
    playSound('take', soundEnabled);
    change({ phase: 'falls' });
  };

  const goOn = (stand: number) => {
    const field = fieldRef.current;
    const thrown = nowRef.current.throws.length;
    if (stand > 0) {
      if (starsOf(gold, thrown + 1) < starsOf(gold, thrown)) playSound('tilt', soundEnabled);
      onMissed();
      return change({ phase: 'aim', left: stand, who: 'lalli' });
    }
    const stars = starsOf(gold, thrown);
    change({ phase: 'done', left: 0, who: 'lalli' });
    field?.setMood('joy');
    field?.feast(stars === 3);
    playMoment(stars === 3 ? 'streak' : 'right', soundEnabled);
    callWin(soundEnabled);
    onWon(stars);
  };
  const lay = useLaying({
    fieldRef,
    made,
    change,
    lay: (field) => {
      field.jumper(null);
      field.wear(hat, true);
      return field.lay(withFriends(track, placedRef.current));
    },
    onLaid: (stand) => {
      change({ ...FRESH, left: stand });
      // One that was left unopened is there when the child comes for it.
      if (crate === 'earned') bring();
      else fieldRef.current?.peek();
    },
  });
  // Heads take long to make, so they are ready before the win.
  const expected = crate === 'open' ? undefined : comes?.who;
  useEffect(() => {
    const timer = setTimeout(() => fieldRef.current?.expect(expected), 900);
    return () => clearTimeout(timer);
  }, [fieldRef, made, expected]);
  const again = () => {
    playSound('tap', soundEnabled);
    lay();
  };
  const place = (friend: Friend | null, spot: number) => {
    if (nowRef.current.phase !== 'aim') return;
    const next = placedRef.current.map((one, i) =>
      i === spot ? friend : one === friend ? null : one,
    );
    placedRef.current = next;
    setPlaced(next);
    setPicked(null);
    playSound('lay', soundEnabled);
    fieldRef.current?.restand(withFriends(track, next));
  };
  const picked = phase === 'aim' ? pickedUp : null;
  const waits = phase === 'aim' && !held;
  /** Nobody stands on a stone yet, so the way there is shown. */
  const isBare = spots.length > 0 && placed.every((one) => one === null);

  const look = () => {
    const field = fieldRef.current;
    if (!field) return;
    const on = (at: { x: number; y: number; z: number }): At => {
      const { x, y } = field.locate(at);
      return { x: Math.round(x), y: Math.round(y) };
    };
    const found = {
      him: on(field.he()),
      stones: spots.map(({ x, z }) => on({ x, y: 0.2, z })),
      tray: trayIn(boxRef.current),
    };
    setSeen((old) => {
      // The camera goes back with the pull, and a hand that is moved starts anew: it is only at its start.
      const isShowing = toShow && !held && demoRef.current % PULL_LASTS > 0.25;
      const next = old && isShowing ? { ...found, him: old.him } : found;
      return JSON.stringify(old) === JSON.stringify(next) ? old : next;
    });
  };
  const heard = useHeard(fieldRef, soundEnabled, change);
  useAct(actRef, {
    ...heard,
    onEvent: (event) => {
      heard.onEvent(event);
      if (['charge', 'split', 'shake', 'stop'].includes(event.what))
        change({ throws: fieldRef.current?.made() ?? nowRef.current.throws });
      if (event.what !== 'gains') return;
      const flown = fieldRef.current?.made() ?? nowRef.current.throws;
      change({ who: event.who, throws: flown, before: touchesOf(flown) });
      playSound('take', soundEnabled);
    },
    onHome: () => goOn(nowRef.current.left),
    onFrame: (dt) => {
      const since = (sinceRef.current += dt);
      const at = nowRef.current.phase;
      if (at === 'done' && since > HOPS) {
        if (crate === 'earned') bring();
        else change({ phase: 'card' });
      } else if (at === 'falls' && since > FALLS) {
        playSound('splash', soundEnabled);
        change({ phase: 'shut' });
      } else if (at === 'open') {
        if (comes?.hat && since > HAT_LANDS && since - dt <= HAT_LANDS) {
          fieldRef.current?.wear(comes.hat, true);
          fieldRef.current?.bounce();
          playSound('hop', soundEnabled);
        }
        if (since > (comes?.hat ? HAT_LANDS + 0.8 : LOOKED_AT)) change({ phase: 'card' });
      }
      if (at !== 'aim') return;
      // While the hand shows the pull, the dots show what it does.
      if (toShow && !held) {
        demoRef.current += dt;
        const half = SHOWN_PULL / 2;
        const pull = half - half * Math.cos((demoRef.current * Math.PI * 2) / PULL_LASTS);
        fieldRef.current?.setAim({ pull, turn: 0 });
      }
      if (held) {
        // Nothing is shown meanwhile, and all of it starts anew once he is let go.
        demoRef.current = lookRef.current = 0;
        return;
      }
      if ((lookRef.current -= dt) > 0) return;
      lookRef.current = LOOKS;
      look();
    },
  });
  const chooses = spots.length > 0 && waits;
  // The picture goes up for what lies over its foot, and stays while he is pulled.
  const covers =
    phase === 'card' ? '.lalli-card' : phase === 'aim' && spots.length > 0 ? '.lalli-tray' : '';
  useLayoutEffect(() => {
    const field = fieldRef.current;
    const tell = () => {
      const over = covers ? boxRef.current?.querySelector<HTMLElement>(covers) : null;
      field?.cover(over ? shareUnder(over) : 0);
    };
    tell();
    window.addEventListener('resize', tell);
    return () => {
      window.removeEventListener('resize', tell);
      // Before the next track tells of its own.
      field?.cover(0);
    };
  }, [covers, fieldRef, made]);
  const isCleared = ['done', 'falls', 'shut', 'open', 'card'].includes(phase);
  // What clearing it with the next throw would bring; once it is cleared, what it has brought.
  const lit = starsOf(gold, throws.length + (phase === 'aim' ? 1 : 0));
  /** Only a crate was come back for, so there are no stars to tell of. */
  const isUnplayed = isCleared && throws.length === 0;
  const open = () => {
    fieldRef.current?.open();
    playMoment('levelUp', soundEnabled);
    if (comes?.who === 'frog') playSinger('frog', soundEnabled);
    change({ phase: 'open', brought: true });
    onOpen();
  };
  const isFirst = number % TRACKS_A_LEVEL === 0;
  const tells = isFirstOfAll ? words.pullMe : (words.brings[level - 1] ?? '');
  const says: Partial<Record<LadderPlay['phase'], string>> = {
    aim: isFirst && throws.length === 0 && !held ? tells : '',
    shut: words.touchCrate,
    again: words.again_pull,
    swing: words.swing,
    point: words.point,
    fly: who === 'lalli' || touchesOf(throws) > now.before ? '' : words.friends.touch[who],
  };
  const after = afterOf(climb, number);
  const canGoPast = waits && isPast(climb, number) && after !== null;
  // Whoever came out of the crate plays on the level's next track, unless the day's end comes first.
  const onward =
    !hasEnd && brought && comes?.who && after === lastOf(level) + 1
      ? words.crate[comes.who].go
      : words.goOn;
  const pulls = waits && !isBare && !drag && seen;
  const down = fullPull(window.innerHeight) * SHOWN_PULL;

  const marks = seen?.stones ?? [];
  /** Two stones may be closer together than a finger is wide. */
  const drop = (friend: Friend, x: number, y: number) => {
    const far = marks.map((mark) => Math.hypot(mark.x - x, mark.y - y));
    const least = Math.min(...far);
    if (least < NEAR) place(friend, far.indexOf(least));
  };
  return (
    <div
      ref={boxRef}
      data-testid="lalli-track"
      data-phase={phase}
      data-number={number + 1}
      className="absolute inset-0"
    >
      <ThrowPad
        text={words}
        fieldRef={fieldRef}
        phase={phase}
        who={who}
        // Another finger does not throw while a friend is carried to a stone.
        off={paused || isCleared || drag !== null}
        pad={pad}
      />
      {pulls && (
        <>
          <span
            aria-hidden
            {...markNudge(!toShow)}
            className="lalli-mark"
            style={{ left: seen.him.x, top: seen.him.y }}
          />
          <span
            aria-hidden
            {...markNudge(!toShow, 'to')}
            className="lalli-mark"
            style={{ left: seen.him.x, top: seen.him.y + down }}
          />
        </>
      )}
      {pulls && toShow && (
        <div aria-hidden data-testid="lalli-hand" className="lalli-hand">
          <Way from={seen.him} to={{ x: seen.him.x, y: seen.him.y + down }} />
          <MovingHand x={seen.him.x} y={seen.him.y} dx={0} dy={down} />
        </div>
      )}
      <div className="lalli-top justify-between">
        <Back onClick={onMap} home={isFirstOfAll} />
        {phase !== 'card' && !isUnplayed && !isFirstOfAll && (
          <p className="lalli-score" data-testid="lalli-score">
            <span className="sr-only">{words.track}</span>
            <b>{number + 1}</b>
            <StarRow lit={lit} size={28} />
          </p>
        )}
        {!isFirstOfAll && (
          <button
            type="button"
            className="ui-icon-btn shrink-0"
            aria-label={words.again}
            disabled={throws.length === 0 || phase === 'fly' || isCleared}
            onClick={({ currentTarget }) => {
              currentTarget.blur();
              again();
            }}
          >
            <RotateCcw size={24} strokeWidth={2.8} aria-hidden />
          </button>
        )}
      </div>
      <div className={`lalli-said ${isFirstOfAll ? 'lalli-said-first' : ''}`}>
        {(phase === 'falls' || phase === 'shut') && (
          <h2 className="ui-title ui-title-cut lalli-cheer">{words.whatIsIn}</h2>
        )}
        <p role="status">{says[phase] && <span className="world-say">{says[phase]}</span>}</p>
        {track.walls.length > 0 && waits && (
          <button
            type="button"
            className="ui-icon-btn lalli-peek"
            aria-label={words.peek}
            onClick={({ currentTarget }) => {
              currentTarget.blur();
              fieldRef.current?.peek(true);
            }}
          >
            <Eye size={26} strokeWidth={2.8} aria-hidden />
          </button>
        )}
        {canGoPast && (
          <button
            type="button"
            className="ui-btn pointer-events-auto"
            onClick={() => onOn('track')}
          >
            {isFirstOfAll ? words.goOn : words.nextTrack}
            <ArrowRight size={22} strokeWidth={3} aria-hidden />
          </button>
        )}
      </div>
      {chooses && isBare && !picked && !drag && seen?.tray && (
        <Way
          from={seen.tray}
          to={marks.reduce((near, one) => (one.y > near.y ? one : near))}
          bends
        />
      )}
      {chooses && (
        <div role="group" aria-label={words.friends.title} className="lalli-tray">
          {choice.map((one) => (
            <button
              key={one}
              type="button"
              data-friend={one}
              aria-pressed={picked === one}
              aria-label={words.friends.names[one]}
              className={placed.includes(one) ? 'lalli-placed' : ''}
              onPointerDown={(event) => {
                if (drag) return;
                draggedRef.current = false;
                event.currentTarget.setPointerCapture(event.pointerId);
                setDrag({ who: one, x: event.clientX, y: event.clientY, moved: false });
              }}
              onPointerMove={(event) => {
                if (drag?.who !== one) return;
                const moved =
                  drag.moved || Math.hypot(event.clientX - drag.x, event.clientY - drag.y) > 10;
                if (moved) setDrag({ who: one, x: event.clientX, y: event.clientY, moved });
              }}
              onPointerUp={(event) => {
                if (drag?.who !== one) return;
                draggedRef.current = drag.moved;
                if (drag.moved) drop(one, event.clientX, event.clientY);
                setDrag(null);
              }}
              onPointerCancel={() => drag?.who === one && setDrag(null)}
              onClick={({ currentTarget }) => {
                currentTarget.blur();
                if (draggedRef.current) return void (draggedRef.current = false);
                playSound('tap', soundEnabled);
                if (placed.includes(one)) return place(null, placed.indexOf(one));
                if (spots.length === 1) return place(one, 0);
                setPicked(picked === one ? null : one);
              }}
            >
              {portraits[one] && <img src={portraits[one]} alt="" draggable={false} />}
            </button>
          ))}
        </div>
      )}
      {chooses &&
        (picked || drag?.moved) &&
        marks.map((mark, i) => (
          <button
            key={i}
            type="button"
            aria-label={fill(words.ring, { count: i + 1 })}
            className="lalli-spot"
            style={{ left: mark.x, top: mark.y }}
            onClick={({ detail, clientX, clientY }) => {
              if (!picked) return;
              // Pressed by a key it has no place.
              if (detail === 0) place(picked, i);
              else drop(picked, clientX, clientY);
            }}
          />
        ))}
      {chooses && drag?.moved && portraits[drag.who] && (
        <img
          src={portraits[drag.who]}
          alt=""
          className="lalli-dragged"
          style={{ left: drag.x, top: drag.y }}
        />
      )}
      {phase === 'shut' && (
        <button type="button" className="lalli-gift" aria-label={words.openCrate} onClick={open} />
      )}
      {phase === 'card' && (
        <WinCard
          title={
            brought
              ? words.crate[comes!.who ?? comes!.hat].was
              : isFirstOfAll
                ? words.hit
                : fill(words.trackDone, { count: number + 1 })
          }
          stars={isUnplayed ? null : lit}
          toCrate={crate === 'closed' && !isFirstOfAll ? leftIn(climb, level) : null}
          on={after === null && !hasEnd ? null : onward}
          onOn={() => onOn('card')}
          {...(!isFirstOfAll && { onAgain: again, onMap })}
        />
      )}
    </div>
  );
};

/** How much of the screen's foot this takes, with what stands out over its top; nothing when it is at the side. */
const shareUnder = (over: HTMLElement): number => {
  const middle = window.innerWidth / 2;
  if (over.offsetLeft > middle || over.offsetLeft + over.offsetWidth < middle) return 0;
  const top = over.offsetTop + Math.min(0, (over.firstElementChild as HTMLElement).offsetTop);
  return Math.max(0, 1 - top / window.innerHeight);
};

/** Where the way of a friend to a stone begins: over the first of them, or beside them at the side. */
const trayIn = (box: HTMLElement | null): At | null => {
  const first = box?.querySelector('.lalli-tray > button')?.getBoundingClientRect();
  if (!first) return null;
  return first.left < window.innerWidth / 2
    ? { x: Math.round((first.left + first.right) / 2), y: Math.round(first.top - 10) }
    : { x: Math.round(first.left - 10), y: Math.round((first.top + first.bottom) / 2) };
};

/** A dotted way with an arrow at its end; one that bends goes round him. */
const Way: React.FC<{ from: At; to: At; bends?: boolean }> = ({ from, to, bends = false }) => {
  const end = bends ? { x: to.x - 34, y: to.y + 12 } : to;
  // Halfway it has gone half the way to its side, which is still to be on the screen.
  const furthest = 2 * 16 - (from.x + end.x) / 2;
  const side = bends ? Math.max(furthest, Math.min(from.x, to.x) - 190) : from.x;
  const d = `M${from.x} ${from.y}Q${side} ${(from.y + end.y) / 2} ${end.x} ${end.y}`;
  return (
    <svg aria-hidden className="lalli-arrow-way">
      <defs>
        <marker
          id="lalli-arrow-head"
          viewBox="0 0 20 20"
          refX="10"
          refY="10"
          markerWidth="4"
          markerHeight="4"
          orient="auto"
        >
          <path d="M4 3 14 10 4 17" />
        </marker>
      </defs>
      <path d={d} markerEnd="url(#lalli-arrow-head)" />
    </svg>
  );
};
