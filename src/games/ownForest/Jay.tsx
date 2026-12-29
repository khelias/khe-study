/** The jay's acorns. Hidden by the child in autumn, dug out of the snow from memory, and grown up in spring. */
import React, { useEffect, useMemo, useState } from 'react';
import { Heart } from 'lucide-react';
import { FlatPiece } from '../../components/world/FlatPiece';
import { playMoment, playSound } from '../../engine/audio';
import type { Season } from '../../engine/ownForest';
import { useTranslation } from '../../i18n/useTranslation';
import { fill } from '../../utils/fill';
import { acornsAt, layWood, snowsAgainAt, TRIES, type Wood } from './acorns';
import { useGoRng, useGoesWrong } from './Help';
import { onGround, type Place } from './layout';
import { everyLook, piece, useLoaded } from './pictures';
import { EndCard, Ground, Hand, Prompt, Stage, Walker, type DeedProps, type Size } from './Stage';
import { layWide } from './things';

type Phase = 'hide' | 'snow' | 'seek' | 'again' | 'spring' | 'card';

export const Jay: React.FC<DeedProps & { onGrown: (count: number) => void }> = (props) => {
  const rng = useGoRng();
  const [wood] = useState(() => layWood(rng));
  const ready = useLoaded(
    () => [
      ...everyLook('jay', 'autumn'),
      piece('acorn'),
      piece('dug-autumn'),
      piece('dug-winter'),
      piece('sprout'),
    ],
    ['autumn', 'winter', 'spring'],
  );
  return <Stage>{(size) => ready && <Hiding {...props} size={size} wood={wood} />}</Stage>;
};

const Hiding: React.FC<
  DeedProps & { size: Size; wood: Wood; onGrown: (count: number) => void }
> = ({ level, soundEnabled, size, wood, onAgain, onQuit, onGrown, onHelped }) => {
  const text = useTranslation().games.own_forest.acorns;
  const count = acornsAt(level);
  const [phase, setPhase] = useState<Phase>('hide');
  const [hidden, setHidden] = useState<readonly number[]>([]);
  const [found, setFound] = useState<readonly number[]>([]);
  /** Where nothing was, and which holes a new snow has covered. */
  const [empty, setEmpty] = useState<readonly { x: number; y: number }[]>([]);
  const [covered, setCovered] = useState({ found: 0, empty: 0 });
  const [jay, setJay] = useState<Place>([0.5, 0.02]);
  const season: Season =
    phase === 'hide' ? 'autumn' : phase === 'spring' || phase === 'card' ? 'spring' : 'winter';

  const goWrong = useGoesWrong(soundEnabled);
  const layout = useMemo(() => layWide(size, 2.1), [size]);
  const { unit } = layout;
  const at = (spot: Place) => onGround(layout, spot);
  /** How near a dig has to be, in pixels: half the way to a neighbour. */
  const reach = Math.max(27, Math.min(layout.ground.width / 5, layout.ground.height / 4) * 0.5);

  const hide = (i: number) => {
    if (phase !== 'hide' || hidden.includes(i) || hidden.length >= count) return;
    setHidden([...hidden, i]);
    setJay(wood.spots[i]!);
    playSound('nut', soundEnabled);
  };
  const hidAll = phase === 'hide' && hidden.length === count;
  useEffect(() => {
    if (!hidAll) return;
    const timer = setTimeout(() => {
      setPhase('snow');
      setJay([0.5, 0.02]);
      playSound('whistle', soundEnabled);
    }, 1700);
    return () => clearTimeout(timer);
  }, [hidAll, soundEnabled]);
  useEffect(() => {
    if (phase !== 'snow' && phase !== 'again') return;
    const covers = setTimeout(() => setCovered({ found: found.length, empty: empty.length }), 1200);
    const timer = setTimeout(() => setPhase('seek'), 2600);
    return () => {
      clearTimeout(covers);
      clearTimeout(timer);
    };
  }, [phase, found.length, empty.length]);
  useEffect(() => {
    if (phase !== 'spring') return;
    const timer = setTimeout(() => setPhase('card'), 4200);
    return () => clearTimeout(timer);
  }, [phase]);

  const over = phase === 'seek' && (found.length === count || empty.length >= TRIES);
  useEffect(() => {
    if (over) onHelped();
    // Once, when it is over.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [over]);
  useEffect(() => {
    if (!over) return;
    const timer = setTimeout(() => {
      setPhase('spring');
      playMoment('roundEnd', soundEnabled);
    }, 1800);
    return () => clearTimeout(timer);
  }, [over, soundEnabled]);
  // Halfway it snows once more, and covers what was dug.
  const again = snowsAgainAt(level) ?? Infinity;
  const snows = phase === 'seek' && !over && found.length >= again && covered.found < again;
  useEffect(() => {
    if (!snows) return;
    const timer = setTimeout(() => {
      setPhase('again');
      playSound('whistle', soundEnabled);
    }, 1100);
    return () => clearTimeout(timer);
  }, [snows, soundEnabled]);

  /** One place for every tap: the spots lie closer than a finger is wide on a low screen, so the nearest is meant. */
  const tap = (event: React.MouseEvent<HTMLElement>) => {
    if (phase !== 'hide' && (phase !== 'seek' || over)) return;
    const box = event.currentTarget.getBoundingClientRect();
    const [x, y] = [event.clientX - box.left, event.clientY - box.top];
    const { ground } = layout;
    const far = (point: { x: number; y: number }) => Math.hypot(point.x - x, point.y - y);
    const nearest = (among: readonly number[]) =>
      among.map((i) => ({ i, far: far(at(wood.spots[i]!)) })).sort((a, b) => a.far - b.far)[0];
    if (phase === 'hide') {
      const spot = nearest(wood.spots.map((_, i) => i));
      if (spot && spot.far < 40) hide(spot.i);
      return;
    }
    const near = nearest(hidden);
    if (near && near.far < reach) {
      if (found.includes(near.i)) return;
      setFound([...found, near.i]);
      setJay(wood.spots[near.i]!);
      playMoment('right', soundEnabled);
      return;
    }
    // Beside the ground there is nothing to dig, and a stray tap costs nothing.
    if (
      x < ground.left - 20 ||
      x > ground.left + ground.width + 20 ||
      y < ground.top - 20 ||
      y > ground.top + ground.height + 20
    )
      return;
    // A hole that is there already is not dug again.
    if (
      empty.some(
        (hole) =>
          far({ x: ground.left + hole.x * ground.width, y: ground.top + hole.y * ground.height }) <
          26,
      )
    )
      return;
    const spot: Place = [(x - ground.left) / ground.width, (y - ground.top) / ground.height];
    setEmpty([...empty, { x: spot[0], y: spot[1] }]);
    if (empty.length + 1 >= TRIES) onGrown(count - found.length);
    setJay(spot);
    goWrong();
  };

  const bird = at(jay);
  const left = hidden.filter((i) => !found.includes(i));
  const spring = phase === 'spring' || phase === 'card';
  const things = wood.things.map(({ thing, at: spot }) => {
    const { x, y, scale } = at(spot);
    return { thing, x, y, scale: scale * 0.92 };
  });
  return (
    <div
      data-testid="deed-jay"
      data-phase={phase}
      className="absolute inset-0 isolate"
      onClick={tap}
    >
      <Ground layout={layout} season={season} things={things} />
      {phase === 'hide' &&
        wood.spots.map((spot, i) => {
          const { x, y } = at(spot);
          const has = hidden.includes(i);
          return (
            <button
              key={i}
              type="button"
              data-testid="deed-spot"
              data-has={has}
              aria-label={fill(text.place, { n: i + 1 })}
              aria-disabled={has}
              className="absolute"
              style={{ left: x - 28, top: y - 30, width: 56, height: 50, zIndex: 2000 + i }}
              onClick={(event) => event.detail === 0 && hide(i)}
            >
              <FlatPiece {...piece('dug-autumn')} x={28} y={30} size={Math.max(0.62, unit * 0.8)} />
              {has && (
                <FlatPiece
                  {...piece('acorn')}
                  x={28}
                  y={28}
                  size={Math.max(0.8, unit)}
                  className="deed-drops"
                />
              )}
            </button>
          );
        })}
      {!spring &&
        phase !== 'hide' &&
        found.map((i, k) => {
          const { x, y } = at(wood.spots[i]!);
          return (
            <span key={i} className="absolute left-0 top-0" style={{ zIndex: 1900 }}>
              {k >= covered.found && (
                <FlatPiece {...piece('dug-winter')} x={x} y={y} size={Math.max(0.7, unit * 0.9)} />
              )}
              {k >= covered.found && (
                <FlatPiece
                  {...piece('acorn')}
                  x={x}
                  y={y - 4}
                  size={Math.max(0.95, unit * 1.2)}
                  className="deed-pops"
                />
              )}
            </span>
          );
        })}
      {!spring &&
        empty.map((hole, k) =>
          k < covered.empty ? null : (
            <span
              key={`${hole.x} ${hole.y}`}
              className="absolute left-0 top-0"
              style={{ zIndex: 1900 }}
            >
              <FlatPiece
                {...piece('dug-winter')}
                x={layout.ground.left + hole.x * layout.ground.width}
                y={layout.ground.top + hole.y * layout.ground.height}
                size={Math.max(0.7, unit * 0.9)}
              />
            </span>
          ),
        )}
      {spring &&
        left.map((i) => {
          const { x, y } = at(wood.spots[i]!);
          return (
            <span
              key={i}
              data-testid="deed-oak"
              className="absolute left-0 top-0"
              style={{ zIndex: Math.round(y) + 1 }}
            >
              <FlatPiece
                {...piece('sprout')}
                x={x}
                y={y}
                size={Math.max(0.8, unit * 1.05)}
                className="deed-grows"
              />
            </span>
          );
        })}
      <Walker
        id="jay"
        season={season}
        x={bird.x + 30 * unit}
        y={bird.y + 4}
        size={unit * 0.72}
        z={2500}
        pace={420}
        act={hidAll || spring ? 'sing' : 'idle'}
        className="pointer-events-none"
      />
      {(phase === 'snow' || phase === 'again') && (
        <div aria-hidden className="deed-snows">
          {Array.from({ length: 46 }, (_, i) => (
            <i
              key={i}
              style={{ left: `${(i * 61.8) % 100}%`, animationDelay: `${((i * 37) % 100) / 70}s` }}
            />
          ))}
        </div>
      )}
      {phase === 'hide' && hidden.length === 0 && <Hand from={at(wood.spots[0]!)} z={3000} />}
      <Prompt
        say={
          phase === 'hide'
            ? text.hide
            : phase === 'snow'
              ? text.snow
              : phase === 'again'
                ? text.snowAgain
                : spring
                  ? left.length > 0
                    ? text.sprout
                    : text.spring
                  : text.where
        }
        onQuit={onQuit}
      >
        {!spring && (
          <span
            className="deed-count"
            aria-label={`${phase === 'hide' ? count - hidden.length : found.length} / ${count}`}
          >
            {Array.from({ length: count }, (_, i) => (
              <span
                key={i}
                className={
                  (phase === 'hide' ? i < count - hidden.length : i < found.length)
                    ? ''
                    : 'opacity-25'
                }
              >
                <span className="relative block h-7 w-5">
                  <FlatPiece {...piece('acorn')} x={9} y={25} size={0.9} />
                </span>
              </span>
            ))}
            {phase !== 'hide' && (
              <span className="ml-3 flex">
                {Array.from({ length: TRIES }, (_, i) => (
                  <Heart
                    key={i}
                    size={20}
                    aria-hidden
                    className={i < TRIES - empty.length ? 'deed-heart' : 'opacity-25'}
                  />
                ))}
              </span>
            )}
          </span>
        )}
      </Prompt>
      {phase === 'card' && (
        <EndCard
          title={
            found.length === count
              ? text.foundAll
              : found.length === 0
                ? text.foundNone
                : fill(text.found, { found: text.counted[found.length]!, of: text.outOf[count]! })
          }
          season="spring"
          who={[]}
          says={
            left.length === 0
              ? text.noOaks
              : left.length === 1
                ? text.oak_one
                : fill(text.oak_other, { count: left.length })
          }
          onAgain={onAgain}
          onQuit={onQuit}
        />
      )}
    </div>
  );
};
