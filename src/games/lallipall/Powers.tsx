/** A draft (`?proov`): friends stand on the track and give him their skill; three balls instead of a golden crate. */
import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Eye, RotateCcw } from 'lucide-react';
import { playMoment, playSound } from '../../engine/audio';
import type { Flyer, Friend } from '../../engine/lallipall';
import { usePhases } from '../../hooks/usePhases';
import { useTranslation } from '../../i18n/useTranslation';
import { useAct, type OnField } from './act';
import { Back } from './Back';
import { Crates, Throws } from './Counter';
import { ThrowPad } from './FlightPad';
import type { Flight } from './play';
import { BRINGS, LADDER, type Rung } from './ladder';
import { ballsFor, withFriends, type Placed } from './powerTracks';
import { callWin } from './sounds';
import type { Throw } from './stage/sim';
import { useHeard, useLaying } from './useLaying';
import { useThrowing } from './useThrowing';

interface DraftPlay {
  phase: Flight | 'done';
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

const KEPT = 'lallipall_draft';
const readKept = (): { at: number; won: Readonly<Record<number, number>> } => {
  try {
    const kept = JSON.parse(localStorage.getItem(KEPT) ?? '') as {
      at: number;
      won: Record<number, number>;
    };
    return { at: LADDER[kept.at] ? kept.at : 0, won: { ...kept.won } };
  } catch {
    return { at: 0, won: {} };
  }
};

interface PowersProps extends OnField {
  onQuit: () => void;
}

export const Powers: React.FC<PowersProps> = (props) => {
  const [kept, setKept] = useState(readKept);
  const { at, won } = kept;
  useEffect(() => {
    try {
      localStorage.setItem(KEPT, JSON.stringify(kept));
    } catch {
      // Without room for it the draft is played from the start the next time.
    }
  }, [kept]);
  return (
    <DraftTrack
      key={at}
      {...props}
      number={at}
      won={won}
      onWon={(balls) =>
        setKept((old) => ({ ...old, won: { ...old.won, [at]: Math.max(old.won[at] ?? 0, balls) } }))
      }
      onPick={(next) => setKept((old) => ({ ...old, at: next }))}
    />
  );
};

interface DraftTrackProps extends PowersProps {
  number: number;
  won: Readonly<Record<number, number>>;
  onWon: (balls: number) => void;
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
  const { now, nowRef, change } = usePhases<DraftPlay>(FRESH, () => undefined);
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

  const goOn = (stand: number) => {
    const field = fieldRef.current;
    if (stand > 0) return change({ phase: 'aim', left: stand, who: 'lalli' });
    const balls = ballsFor(track, nowRef.current.throws.length);
    change({ phase: 'done', left: 0, who: 'lalli' });
    field?.setMood('joy');
    playMoment(balls === 3 ? 'streak' : 'right', soundEnabled);
    callWin(soundEnabled);
    onWon(balls);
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
      fieldRef.current?.peek();
    },
  });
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
  const done = phase === 'done';
  const made3 = ballsFor(track, throws.length + (phase === 'aim' ? 1 : 0));
  const throwsMeant = ['ühe viskega', 'kahe viskega', 'kolme viskega'][track.gold - 1]!;
  /** What is said before the first throw: what the level brings, whom to choose, or how few throws do. */
  const asks = () => {
    if (throws.length > 0 || held) return '';
    if (number % 3 === 0) return BRINGS[level - 1]!;
    if (spots.length === 0 || placed.some((one) => one !== null))
      return `Selle raja saab ${throwsMeant}.`;
    return spots.length === 1 ? 'Kes siin aitab? Pane ta kivile!' : 'Pane sõbrad kividele!';
  };
  const says: Partial<Record<DraftPlay['phase'], string>> = {
    done: made3 === 3 ? 'Kolm palli!' : `Kõik maas! Kas ${throwsMeant} ka?`,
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
      data-balls={made3}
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
                aria-label={`Tase ${level}, rada ${one + 1}, palle ${won[i] ?? 0}`}
                aria-current={i === number}
                onClick={() => onPick(i)}
              >
                {level}.{one + 1}
                <span aria-hidden>
                  {[0, 1, 2].map((ball) => (
                    <i key={ball} className={ball < (won[i] ?? 0) ? 'lalli-has' : ''} />
                  ))}
                </span>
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
        <div className="lalli-side lalli-plays">
          <Throws left={made3} all={3} fades large={done} label="Palle: {count}" />
          {!done && <Crates left={left} />}
          {!done && track.walls.length > 0 && (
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
      {done && (
        <div className="lalli-foot" data-testid="lalli-draft-end">
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              className={`ui-btn ${made3 === 3 && number < LADDER.length - 1 ? '' : 'ui-btn-primary'}`}
              onClick={again}
            >
              <RotateCcw size={22} strokeWidth={3} aria-hidden />
              {words.again}
            </button>
            {number < LADDER.length - 1 && (
              <button
                type="button"
                className={`ui-btn ${made3 === 3 ? 'ui-btn-primary' : ''}`}
                onClick={() => onPick(number + 1)}
              >
                {words.next}
                <ArrowRight size={22} strokeWidth={3} aria-hidden />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
