/**
 * A draft (`?proov`): friends stand on the track and give him their skill. A cleared track brings two more
 * of him hopping, and a cleared level a crate with whoever helps on the next one.
 */
import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Eye, RotateCcw, Star } from 'lucide-react';
import { playMoment, playSinger, playSound } from '../../engine/audio';
import type { Flyer, Friend } from '../../engine/lallipall';
import { useLeaveGame } from '../../features/routing/useLeaveGame';
import { usePhases } from '../../hooks/usePhases';
import { useTranslation } from '../../i18n/useTranslation';
import { useGameStore } from '../../stores/gameStore';
import { draftKeyOf } from '../../utils/draft';
import { useAct, type OnField } from './act';
import { Back } from './Back';
import { Crates } from './Counter';
import { ThrowPad } from './FlightPad';
import type { Flight } from './play';
import { BRINGS, COMES, LADDER, type Rung } from './ladder';
import { isBest, withFriends, type Placed } from './powerTracks';
import { callWin } from './sounds';
import type { Throw } from './stage/sim';
import { FALLS } from './stage/measures';
import { useHeard, useLaying } from './useLaying';
import { useThrowing } from './useThrowing';

interface DraftPlay {
  /** Cleared is `done`; then the crate `falls`, is `shut` till it is touched, and `open`. */
  phase: Flight | 'done' | 'falls' | 'shut' | 'open';
  throws: readonly Throw[];
  left: number;
  who: Flyer;
  /** Touches of this throw before he had the friend's skill. */
  before: number;
}
const FRESH: DraftPlay = { phase: 'aim', throws: [], left: 0, who: 'lalli', before: 0 };
const touchesOf = (throws: readonly Throw[]): number => {
  const last = throws[throws.length - 1];
  return (last?.taps.length ?? 0) + (last?.steers?.length ?? 0);
};
const NEAR = 64;
const TOUCH: Partial<Record<Flyer, string>> = {
  nunnu: 'Puuduta, ja ta tormab edasi!',
  ossu: 'Puuduta, ja temast saab kolm!',
  liisu: 'Hoia sõrme ekraanil ja juhi teda!',
  krastu: 'Puuduta, kui kastid on küljes!',
  muki: 'Puuduta, ja aeg jääb seisma!',
};

/** The first version kept one progress for every learner: whoever comes first takes it. */
const SHARED = 'lallipall_draft';
interface Kept {
  at: number;
  /** The best of each cleared track: `BEST`, or less when it took more throws than it is made for. */
  won: Readonly<Record<number, number>>;
  /** The levels whose crate has been opened. */
  opened: readonly number[];
}
const BEST = 3;
const readKept = (learner: string): Kept => {
  try {
    const kept = JSON.parse(
      localStorage.getItem(draftKeyOf(learner)) ?? localStorage.getItem(SHARED) ?? '',
    ) as Partial<Kept>;
    return {
      at: LADDER[kept.at ?? 0] ? (kept.at ?? 0) : 0,
      won: { ...kept.won },
      opened: Array.isArray(kept.opened) ? kept.opened : [],
    };
  } catch {
    return { at: 0, won: {}, opened: [] };
  }
};
/** Seconds the three of them hop before the crate comes down. */
const HOPS = 2.4;
const THROWS = ['ühe viskega', 'kahe viskega', 'kolme viskega'];

export const Powers: React.FC<OnField> = (props) => {
  const onQuit = useLeaveGame();
  const learner = useGameStore((state) => state.activeLearnerId);
  const [kept, setKept] = useState(() => readKept(learner));
  const { at, won, opened } = kept;
  useEffect(() => {
    try {
      localStorage.setItem(draftKeyOf(learner), JSON.stringify(kept));
      localStorage.removeItem(SHARED);
    } catch {
      // Without room for it the draft is played from the start the next time.
    }
  }, [kept, learner]);
  return (
    <DraftTrack
      key={at}
      {...props}
      onQuit={onQuit}
      number={at}
      won={won}
      onWon={(balls) =>
        setKept((old) => ({ ...old, won: { ...old.won, [at]: Math.max(old.won[at] ?? 0, balls) } }))
      }
      isOpened={opened.includes(LADDER[at]!.level)}
      onOpen={() => setKept((old) => ({ ...old, opened: [...old.opened, LADDER[old.at]!.level] }))}
      onPick={(next) => setKept((old) => ({ ...old, at: next }))}
    />
  );
};

interface DraftTrackProps extends OnField {
  onQuit: () => void;
  number: number;
  won: Readonly<Record<number, number>>;
  onWon: (balls: number) => void;
  /** Whether the crate of this level has been opened. */
  isOpened: boolean;
  onOpen: () => void;
  onPick: (number: number) => void;
}

const Turn: React.FC<{ to: number; next?: boolean; onPick: (number: number) => void }> = ({
  to,
  next = false,
  onPick,
}) => (
  <button
    type="button"
    className="lalli-turns"
    aria-label={next ? 'Järgmine tase' : 'Eelmine tase'}
    disabled={!LADDER[to]}
    onClick={() => onPick(to)}
  >
    {next ? <ChevronRight aria-hidden /> : <ChevronLeft aria-hidden />}
  </button>
);

const DraftTrack: React.FC<DraftTrackProps> = ({
  number,
  won,
  onWon,
  isOpened,
  onOpen,
  onPick,
  onQuit,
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
  const spots = track.spots ?? [];
  const comes = COMES[level];
  const { now, nowRef, sinceRef, change } = usePhases<DraftPlay>(FRESH, () => undefined);
  const { phase, throws, left, who } = now;
  const [placed, setPlaced] = useState<Placed>(() => spots.map(() => null));
  const placedRef = useRef<Placed>(placed);
  /** The friend the child has picked up, and where the finger has them. */
  const [pickedUp, setPicked] = useState<Friend | null>(null);
  const [drag, setDrag] = useState<{ who: Friend; x: number; y: number; moved: boolean } | null>(
    null,
  );
  const [marks, setMarks] = useState<readonly { x: number; y: number }[]>([]);
  const lookRef = useRef(0);
  /** The browser makes a click of the end of a drag too. */
  const draggedRef = useRef(false);
  const { held, pad } = useThrowing({ fieldRef, soundEnabled, change });

  /** Tracks of this level that are not cleared yet, the ones after this first. */
  const ahead = [1, 2, 3]
    .map((by) => (level - 1) * 3 + ((number + by) % 3))
    .filter((one) => !won[one]);
  const isDue = comes !== undefined && !isOpened && ahead.length === 0;
  const isAhead = comes !== undefined && !isOpened && !isDue;
  const bring = () => {
    fieldRef.current?.bring(comes!.who);
    playSound('take', soundEnabled);
    change({ phase: 'falls' });
  };

  const goOn = (stand: number) => {
    const field = fieldRef.current;
    if (stand > 0) return change({ phase: 'aim', left: stand, who: 'lalli' });
    const best = isBest(track, nowRef.current.throws.length);
    change({ phase: 'done', left: 0, who: 'lalli' });
    field?.setMood('joy');
    field?.feast(best);
    playMoment(best ? 'streak' : 'right', soundEnabled);
    callWin(soundEnabled);
    onWon(best ? BEST : 1);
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
      // One that was left unopened is there when the child comes back.
      if (isDue) bring();
      else fieldRef.current?.peek();
    },
  });
  // Heads take long to make, so they are ready before the win.
  const expected = isOpened ? undefined : comes?.who;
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
      sinceRef.current += dt;
      if (nowRef.current.phase === 'done' && isDue && sinceRef.current > HOPS) {
        bring();
      } else if (nowRef.current.phase === 'falls' && sinceRef.current > FALLS) {
        playSound('splash', soundEnabled);
        change({ phase: 'shut' });
      }
      if (!(picked || drag) || (lookRef.current -= dt) > 0) return;
      lookRef.current = 0.12;
      const field = fieldRef.current;
      if (!field) return;
      const found = spots.map(({ x, z }) => {
        const { x: sx, y: sy } = field.locate({ x, y: 0.2, z });
        return { x: Math.round(sx), y: Math.round(sy) };
      });
      setMarks((old) => (JSON.stringify(old) === JSON.stringify(found) ? old : found));
    },
  });
  const chooses = spots.length > 0 && phase === 'aim' && !held;
  const opens = phase === 'falls' || phase === 'shut' || phase === 'open';
  const done = phase === 'done' || opens;
  const best = isBest(track, throws.length);
  const open = () => {
    fieldRef.current?.open();
    playMoment('levelUp', soundEnabled);
    if (comes?.who === 'frog') playSinger('frog', soundEnabled);
    change({ phase: 'open' });
    onOpen();
  };
  const throwsMeant = THROWS[track.gold - 1]!;
  /** What is said before the first throw: what the level brings, whom to choose, or how few throws do. */
  const asks = () => {
    if (throws.length > 0 || held) return '';
    if (number % 3 === 0) return BRINGS[level - 1]!;
    if (spots.length === 0 || placed.some((one) => one !== null))
      return `Selle raja saab ${throwsMeant}.`;
    return spots.length === 1 ? 'Kes siin aitab? Pane ta kivile!' : 'Pane sõbrad kividele!';
  };
  const title = () => {
    if (phase === 'open') return comes!.was;
    if (opens) return 'Mis on kastis?';
    const made = best && THROWS[throws.length - 1];
    return made ? `${made[0]!.toUpperCase()}${made.slice(1)}!` : 'Kõik maas!';
  };
  const afterWin = () => {
    if (isDue) return '';
    if (isAhead) return `Veel ${ahead.length === 1 ? 'üks rada' : 'kaks rada'}, siis avaneb kast!`;
    return best ? '' : `Selle raja saab ${throwsMeant}.`;
  };
  const says: Partial<Record<DraftPlay['phase'], string>> = {
    done: afterWin(),
    shut: 'Puuduta kasti!',
    again: words.again_pull,
    swing: words.swing,
    point: 'Näita, kuhu ta lendab!',
    fly: who === 'lalli' || touchesOf(throws) > now.before ? '' : TOUCH[who],
    aim: asks(),
  };

  /** Two stones may be closer together than a finger is wide. */
  const drop = (friend: Friend, x: number, y: number) => {
    const far = marks.map((mark) => Math.hypot(mark.x - x, mark.y - y));
    const least = Math.min(...far);
    if (least < NEAR) place(friend, far.indexOf(least));
  };
  return (
    <div
      data-testid="lalli-draft"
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
        off={paused || done || drag !== null}
        pad={pad}
      />
      <div className="lalli-top">
        <Back onClick={onQuit} />
        <nav className="lalli-steps" aria-label="Rajad">
          <Turn to={(level - 2) * 3} onPick={onPick} />
          {[0, 1, 2].map((one) => {
            const i = (level - 1) * 3 + one;
            return (
              <button
                key={one}
                type="button"
                aria-label={`Tase ${level}, rada ${one + 1}${!won[i] ? '' : won[i] === BEST ? ', parim' : ', tehtud'}`}
                aria-current={i === number}
                onClick={() => onPick(i)}
              >
                {level}.{one + 1}
                {won[i] === BEST ? (
                  <Star size={16} strokeWidth={2.4} className="lalli-best" aria-hidden />
                ) : (
                  <i className={won[i] ? 'lalli-has' : ''} aria-hidden />
                )}
              </button>
            );
          })}
          <Turn to={level * 3} next onPick={onPick} />
        </nav>
        <button
          type="button"
          className="ui-icon-btn shrink-0"
          aria-label={words.again}
          disabled={throws.length === 0 || phase === 'fly'}
          onClick={again}
        >
          <RotateCcw size={24} strokeWidth={2.8} aria-hidden />
        </button>
      </div>
      <div className="lalli-said lalli-draft-said">
        {!done && (
          <div className="lalli-side lalli-plays">
            <Crates left={left} />
            {track.walls.length > 0 && (
              <button
                type="button"
                className="lalli-peek"
                aria-label="Vaata üle müüri"
                disabled={phase !== 'aim'}
                onClick={({ currentTarget }) => {
                  currentTarget.blur();
                  fieldRef.current?.peek(true);
                }}
              >
                <Eye size={24} strokeWidth={2.8} aria-hidden />
              </button>
            )}
          </div>
        )}
        {done && (
          <h2 key={title()} className="ui-title ui-title-cut lalli-cheer">
            {title()}
          </h2>
        )}
        {chooses && (
          <div role="group" aria-label="Sõbrad" className="lalli-cast">
            {choice.map((one) => (
              <button
                key={one}
                type="button"
                data-friend={one}
                aria-pressed={picked === one}
                aria-label={words.friends.names[one]}
                className={`lalli-drags ${placed.includes(one) ? 'lalli-placed' : ''}`}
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
        <p role="status">{says[phase] && <span className="world-say">{says[phase]}</span>}</p>
      </div>
      {chooses &&
        (picked || drag?.moved) &&
        marks.map((mark, i) => (
          <button
            key={i}
            type="button"
            aria-label={`Kivi ${i + 1}`}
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
        <button type="button" className="lalli-gift" aria-label="Ava kast" onClick={open} />
      )}
      {done && !isDue && (
        <div className="lalli-foot" data-testid="lalli-draft-end">
          <div className="flex flex-wrap justify-center gap-3">
            {!opens && (
              <button
                type="button"
                className={`ui-btn ${number < LADDER.length - 1 ? '' : 'ui-btn-primary'}`}
                onClick={again}
              >
                <RotateCcw size={22} strokeWidth={3} aria-hidden />
                {words.again}
              </button>
            )}
            {number < LADDER.length - 1 && (
              <button
                type="button"
                className="ui-btn ui-btn-primary"
                onClick={() => onPick(opens ? level * 3 : isAhead ? ahead[0]! : number + 1)}
              >
                {opens ? comes!.go : words.next}
                <ArrowRight size={22} strokeWidth={3} aria-hidden />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
