/** The night forest, where a torch's light finds whoever hides. */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { isLow } from '../../components/world/fit';
import { playMoment, playSound } from '../../engine/audio';
import { seasonOf, type ForestAnimal, type Season } from '../../engine/ownForest';
import { createRng } from '../../engine/rng';
import { useTranslation } from '../../i18n/useTranslation';
import { callOut } from './calls';
import { Fitted } from './Fitted';
import { useGoRng, useDealt } from './Help';
import { layForest, onGround, THING_AT, type ForestLayout } from './layout';
import { CALLS_AFTER, dealNight, HIDES, LOOKED, type Hidden } from './night';
import { look, useLoaded } from './pictures';
import { Print } from './Print';
import {
  EndCard,
  Ground,
  Hand,
  NameTag,
  Prompt,
  Stage,
  Walker,
  type DeedProps,
  type Size,
} from './Stage';
import { allThings } from './things';
import { GAITS } from './prints';
import { nameOf } from './words';
import { useEnd } from './go';

const DARK = 3600;
const PRINTS = 9;

interface NightProps extends DeedProps {
  month: number;
  /** Who asked, and is surely out there. */
  id: ForestAnimal;
  onMet: (ids: ForestAnimal[]) => void;
}

/** What has become of one that hides: it waits, runs to its second place, or is found. */
type Fate = 'hides' | 'runs' | 'again' | 'found';

export const Search: React.FC<NightProps> = (props) => {
  const rng = useGoRng();
  const { month, level, id: asker } = props;
  const season = seasonOf(month);
  const [seed] = useState(() => Math.floor(rng() * 2 ** 31));
  const sought = useDealt(
    'night',
    (rested, own) => dealNight(level, month, rested, own, asker),
    (all) => all.map(({ who }) => who.id),
  );
  const ready = useLoaded(
    () =>
      sought.flatMap(({ who: { id } }) => [
        look(id, season),
        look(id, season, 'left'),
        look(id, season, 'right'),
      ]),
    [season],
  );
  return (
    <Stage className="touch-none">
      {(size) =>
        ready && <Dark {...props} size={size} season={season} sought={sought} seed={seed} />
      }
    </Stage>
  );
};

function placeOf(layout: ForestLayout, hide: number) {
  const { by, dx, up } = HIDES[hide]!;
  const { x, y, scale } = onGround(layout, THING_AT[by]);
  const size = layout.unit * scale;
  const high = HIDES[hide]!.haunt === 'tree';
  return {
    x: x + dx * size,
    y: y - up * size,
    z: Math.round(y) + (high || by === 'pond' ? 2 : -1),
  };
}

const Dark: React.FC<
  NightProps & { size: Size; season: Season; sought: readonly Hidden[]; seed: number }
> = ({ size, season, sought, seed, soundEnabled, onAgain, onQuit, onMet, onHelped }) => {
  const text = useTranslation().games.own_forest;
  const layout = useMemo(() => layForest(size), [size]);
  const { unit, dock } = layout;
  // On a low screen a row at the bottom would cover those who hide in front.
  const beside = isLow(size);
  const beam = Math.max(74, Math.min(size.width, size.height) * 0.17);
  const [fates, setFates] = useState<readonly Fate[]>(() => sought.map(() => 'hides'));
  const [calls, setCalls] = useState<number | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const light = useRef({ x: size.width / 2, y: size.height * 0.56, moved: false });
  const held = useRef<number[]>(sought.map(() => 0));
  const eyes = useRef<(HTMLSpanElement | null)[]>([]);

  const spots = sought.map((one, i) => {
    const place = placeOf(layout, fates[i] === 'hides' ? one.at : (one.runs ?? one.at));
    const tall = 62 * one.who.size * unit;
    return { ...place, tall, eye: { x: place.x - 3 * unit, y: place.y - tall * 0.72 } };
  });
  /** Two found side by side: the nearer one's name goes under it. */
  const isBelow = (i: number) =>
    spots.some(
      ({ x, y }, k) =>
        k !== i &&
        fates[k] === 'found' &&
        Math.abs(x - spots[i]!.x) < 110 &&
        Math.abs(y - spots[i]!.y) < 32 &&
        (y < spots[i]!.y || (y === spots[i]!.y && k < i)),
    );
  const now = useRef({ fates, spots });
  useEffect(() => {
    now.current = { fates, spots };
  });

  const change = (i: number, to: Fate) =>
    setFates((all) => all.map((one, at) => (at === i ? to : one)));

  useEffect(() => {
    let frame = 0;
    let last = performance.now();
    let since = 0;
    const tick = (t: number) => {
      const dt = Math.min(60, t - last);
      last = t;
      since += dt;
      const { x, y } = light.current;
      box.current?.style.setProperty('--x', `${x}px`);
      box.current?.style.setProperty('--y', `${y}px`);
      for (const [i, spot] of now.current.spots.entries()) {
        const fate = now.current.fates[i]!;
        const far = Math.hypot(spot.eye.x - x, spot.eye.y - y);
        const eye = eyes.current[i];
        // They shine when the light comes near, and are seen themselves when it falls on them.
        if (eye)
          eye.style.opacity = String(
            fate === 'found' || fate === 'runs' || far < beam * 0.75
              ? 0
              : Math.max(0, Math.min(1, (beam * 3 - far) / beam)),
          );
        if ((fate !== 'hides' && fate !== 'again') || !light.current.moved) continue;
        held.current[i] = far < beam * 0.72 ? held.current[i]! + dt : 0;
        const runs = fate === 'hides' && sought[i]!.runs !== undefined;
        if (held.current[i] < (runs ? LOOKED * 0.6 : LOOKED)) continue;
        held.current[i] = 0;
        since = 0;
        setCalls(null);
        now.current = {
          ...now.current,
          fates: now.current.fates.map((one, at) => (at === i ? (runs ? 'runs' : 'found') : one)),
        };
        change(i, runs ? 'runs' : 'found');
        if (runs) playSound('leaves', soundEnabled);
        else {
          const { id } = sought[i]!.who;
          callOut(id, soundEnabled);
          playMoment('right', soundEnabled, 0.15);
        }
      }
      if (since > CALLS_AFTER) {
        since = 0;
        const left = now.current.fates
          .map((fate, i) => ({
            fate,
            i,
            far: Math.hypot(now.current.spots[i]!.x - x, now.current.spots[i]!.y - y),
          }))
          .filter(({ fate }) => fate === 'hides' || fate === 'again')
          .sort((a, b) => a.far - b.far)[0];
        if (left) {
          setCalls(left.i);
          const { id } = sought[left.i]!.who;
          callOut(id, soundEnabled);
        }
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [beam, sought, soundEnabled]);

  // Each counts as soon as it is found, for a child may leave before the last one.
  useEffect(() => {
    const met = sought.filter((_, i) => fates[i] === 'found').map(({ who }) => who.id);
    if (met.length > 0) onMet(met);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fates]);
  const all = fates.every((fate) => fate === 'found');
  const over = useEnd(
    all,
    () => onHelped(sought.map(({ who }) => who.id)),
    soundEnabled,
    2200,
    0.8,
  );

  /** The finger that holds the torch: the last one put down, so a thumb on the edge does not take it. */
  const finger = useRef<number | null>(null);
  const leave = (event: React.PointerEvent) => {
    if (finger.current === event.pointerId) finger.current = null;
  };
  const shine = (event: React.PointerEvent<HTMLElement>) => {
    if (event.type === 'pointerdown' || (finger.current === null && event.buttons > 0))
      finger.current = event.pointerId;
    else if (event.pointerType !== 'mouse' && finger.current !== event.pointerId) return;
    const from = event.currentTarget.getBoundingClientRect();
    // Over the finger, which would cover what is lit.
    const lift = event.pointerType === 'touch' ? beam * 0.45 : 0;
    light.current = {
      x: event.clientX - from.left,
      y: event.clientY - from.top - lift,
      moved: true,
    };
    setTouched(true);
  };
  const [touched, setTouched] = useState(false);

  const trails = useMemo(() => {
    const rng = createRng(seed + 1);
    return sought.map(({ who, at }) => {
      if ((GAITS[who.id]?.foot ?? 'sign') === 'sign' || HIDES[at]!.haunt !== 'ground') return null;
      return { id: who.id, side: rng() < 0.5 ? 0 : 1, down: 0.3 + rng() * 0.6, bend: rng() * 6 };
    });
  }, [sought, seed]);

  return (
    <div
      ref={box}
      data-testid="deed-night"
      className="absolute inset-0 isolate touch-none"
      style={{ '--r': `${beam}px`, '--x': '50%', '--y': '56%' } as React.CSSProperties}
      onPointerDown={shine}
      onPointerMove={shine}
      onPointerUp={leave}
      onPointerCancel={leave}
    >
      <Ground layout={layout} season={season} things={allThings(layout)} />
      {trails.map((trail, i) => {
        if (!trail) return null;
        const to = placeOf(layout, sought[i]!.at);
        const from = {
          x: layout.ground.left + layout.ground.width * trail.side,
          y: layout.ground.top + layout.ground.height * trail.down,
        };
        const px = Math.max(20, 34 * unit);
        return Array.from({ length: PRINTS }, (_, k) => {
          const share = (k + 0.5) / (PRINTS + 0.6);
          return (
            <Print
              key={`${trail.id} ${k}`}
              animal={trail.id}
              season={season}
              size={px}
              className="absolute"
              style={{
                left: from.x + (to.x - from.x) * share - px / 2,
                top:
                  from.y +
                  (to.y - from.y) * share +
                  Math.sin(share * 5 + trail.bend) * 14 * unit -
                  px / 2 +
                  (k % 2 ? 5 : -5) * unit,
                zIndex: 1,
                transform: `scaleY(0.55) rotate(${trail.side ? -90 : 90}deg)`,
              }}
            />
          );
        });
      })}
      {sought.map(({ who, runs }, i) => {
        const { x, y, z, tall } = spots[i]!;
        const fate = fates[i]!;
        return (
          <Walker
            key={who.id}
            id={who.id}
            season={season}
            x={x}
            y={y}
            size={unit * who.size}
            z={fate === 'found' ? DARK + 5 : fate === 'runs' ? DARK - 1 : z}
            pace={who.haunt === 'tree' ? 190 : 130}
            act={fate === 'found' ? 'sing' : 'idle'}
            className={`${fate === 'found' ? 'deed-found' : ''} ${fate === 'runs' && !who.walks ? 'deed-glides' : ''}`}
            onThere={runs === undefined ? undefined : () => fate === 'runs' && change(i, 'again')}
          >
            {fate === 'found' && (
              <NameTag name={nameOf(who.id)} up={isBelow(i) ? -8 : tall * 1.45 + 24} />
            )}
          </Walker>
        );
      })}
      <div aria-hidden className="deed-dark" style={{ zIndex: DARK }} />
      {sought.map(({ who }, i) => {
        const { eye } = spots[i]!;
        return (
          <span
            key={who.id}
            aria-hidden
            ref={(node) => {
              eyes.current[i] = node;
            }}
            className="deed-eyes"
            style={{ left: eye.x, top: eye.y, gap: 11 * who.size * unit, zIndex: DARK + 1 }}
          >
            <i style={{ width: 7 * unit + 2, height: 7 * unit + 2 }} />
            <i style={{ width: 7 * unit + 2, height: 7 * unit + 2 }} />
          </span>
        );
      })}
      {calls !== null && (
        <span
          aria-hidden
          className="deed-call"
          style={{ left: spots[calls]!.eye.x, top: spots[calls]!.eye.y, zIndex: DARK + 2 }}
        />
      )}
      {!touched && (
        <Hand
          from={{ x: size.width / 2, y: size.height * 0.56 }}
          to={{ x: size.width * 0.72, y: size.height * 0.5 }}
          z={DARK + 3}
        />
      )}
      <Prompt say={text.night.seek} onQuit={onQuit} />
      <div
        className={`deed-sought ${beside ? 'flex-wrap content-center' : ''}`}
        style={{
          zIndex: DARK + 6,
          ...(beside && { left: dock.left, right: 'auto', width: dock.width, top: 64 }),
        }}
      >
        {sought.map(({ who }, i) => (
          <span
            key={who.id}
            className={`deed-shape ${fates[i] === 'found' ? 'deed-shape-found' : ''}`}
            data-found={fates[i] === 'found'}
          >
            <Fitted drawing={look(who.id, season)} width={58} height={58} act="stand" />
          </span>
        ))}
      </div>
      {over && (
        <EndCard
          title={text.night.done}
          season={season}
          who={sought.map(({ who }) => who.id)}
          onAgain={onAgain}
          onQuit={onQuit}
        />
      )}
    </div>
  );
};
