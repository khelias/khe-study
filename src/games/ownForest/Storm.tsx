/** A storm comes, or a blizzard in winter; the child leads each animal to where it is at home. */
import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { isLarge } from '../../components/world/fit';
import { playMoment, playSound } from '../../engine/audio';
import {
  seasonOf,
  YEAR,
  type ForestAnimal,
  type ForestThing,
  type Season,
} from '../../engine/ownForest';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useTranslation } from '../../i18n/useTranslation';
import { clamp } from '../../utils/clamp';
import { callOut } from './calls';
import { member } from './cast';
import { Fitted } from './Fitted';
import { AFTER_CALL, onButton, useEnd, useHidden, useSaid, useStuck } from './go';
import { GainContext, useDealt, useGoesWrong, MissContext } from './Help';
import { breaksAt, dealStorm, homesOf, OUTSIDE } from './homes';
import { onGround, THING_AT } from './layout';
import { homeOf } from './pages';
import { look, thingDrawing, useLoaded } from './pictures';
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
import { allThings, layNear } from './things';
import { about, nameOf, thingName } from './words';

const SAID = 5200;
/** One led to the wrong place, or picked up; what is said of it. */
interface Said {
  who: ForestAnimal;
  thing: ForestThing;
}

export const Storm: React.FC<DeedProps & { id: ForestAnimal; step: number; first: boolean }> = (
  props,
) => {
  const { id, level, step } = props;
  const season = seasonOf(YEAR[step]!.month);
  const who = useDealt(
    'storm',
    (rested, rng) => dealStorm(id, level, step, rested, rng),
    (all) => all,
  );
  const ready = useLoaded(
    () => [
      thingDrawing('oldtree-hollow', season),
      ...who.flatMap((one) => [
        look(one, season),
        look(one, season, 'left'),
        look(one, season, 'right'),
      ]),
    ],
    [season],
  );
  return (
    <Stage className="touch-none">
      {(size) => ready && <Outside {...props} size={size} season={season} who={who} />}
    </Stage>
  );
};

interface At {
  x: number;
  y: number;
}
const Outside: React.FC<
  DeedProps & {
    id: ForestAnimal;
    step: number;
    first: boolean;
    size: Size;
    season: Season;
    who: readonly ForestAnimal[];
  }
> = ({ id, step, level, first, soundEnabled, size, season, who, onAgain, onQuit, onHelped }) => {
  const text = useTranslation().games.own_forest;
  const miss = useContext(MissContext);
  const goWrong = useGoesWrong(soundEnabled);
  const layout = useMemo(() => layNear(size), [size]);
  const { unit, ground } = layout;
  /** Who is home, and where. */
  const [home, setHome] = useState<Readonly<Record<string, ForestThing>>>({});
  const [led, setLed] = useState<Readonly<Record<string, readonly [number, number]>>>({});
  const [held, setHeld] = useState<ForestAnimal | null>(null);
  const [chosen, setChosen] = useState<ForestAnimal | null>(null);
  const [over, setOver] = useState<ForestThing | null>(null);
  const [said, setSaid] = useSaid<Said>(SAID);
  /** Those who were led to a wrong place once are told where they live from then on. */
  const [missed, setMissed] = useState<readonly ForestAnimal[]>([]);
  const [broken, setBroken] = useState(false);
  const left = who.filter((one) => !home[one]);
  const all = left.length === 0;
  const stuck = useStuck(`${left.length} ${held ?? ''} ${chosen ?? ''}`, all, 10_000);
  const ended = useEnd(all, onHelped, soundEnabled, 2600, AFTER_CALL);
  const gain = useContext(GainContext);

  const calm = useMediaQuery('(prefers-reduced-motion: reduce)');
  const [nears, setNears] = useState(0);
  const waits = first && left.length === who.length;
  const hidden = useHidden();
  /** The seconds it has been coming; none pass while the app is out of sight. */
  const gone = useRef(0);

  // It breaks in the end, and whoever is still out runs home alone.
  const leftNow = useRef(left);
  useEffect(() => {
    leftNow.current = left;
  });
  useEffect(() => {
    if (waits || all || hidden) return;
    const timer = setInterval(() => {
      gone.current += 1;
      if (calm && gone.current % 2 === 0) setNears(Math.min(1, gone.current / breaksAt(level)));
      if (gone.current < breaksAt(level)) return;
      clearInterval(timer);
      setBroken(true);
      miss();
      setHeld(null);
      setChosen(null);
      setOver(null);
      playSound('leaves', soundEnabled);
      setHome((now) => ({
        ...now,
        ...Object.fromEntries(leftNow.current.map((one) => [one, homesOf(one)[0]!])),
      }));
    }, 1000);
    return () => clearInterval(timer);
  }, [calm, waits, all, hidden, level, soundEnabled, miss]);

  const things = useMemo(
    () =>
      allThings(layout, { oldtree: 'oldtree-hollow' }).map((one) => {
        const [l = 0, t = 0, w = 0, h = 0] = thingDrawing(one.shape ?? one.thing, season).box;
        const by = one.scale * unit;
        const [top, bottom] = [one.y + t * by, one.y + Math.min(16, h + t) * by];
        // Without its long shadow, which lies to the right and towards the front.
        return { ...one, top, bottom, half: Math.min(-l, w + l) * by };
      }),
    [layout, season, unit],
  );
  const grown = isLarge(size) ? 1.1 : 1.15;
  const sizeOf = (one: ForestAnimal) => Math.max(0.72, member(one).size) * grown;
  const tall = (one: ForestAnimal) => 100 * sizeOf(one) * unit;
  const at = (one: ForestAnimal): At & { scale: number } => {
    const thing = home[one];
    if (!thing) return onGround(layout, led[one] ?? OUTSIDE[who.indexOf(one)]!);
    const { x, y, scale } = onGround(layout, THING_AT[thing]);
    // Side by side where more than one lives.
    const same = Object.keys(home).filter((other) => home[other] === thing);
    const beside = (same.indexOf(one) - (same.length - 1) / 2) * 58 * unit;
    return {
      x: clamp(x + beside, 34, size.width - 34),
      y: Math.min(y + 8 * unit, size.height - 12),
      scale: scale * 0.8,
    };
  };
  const lead = (one: ForestAnimal, to: At) =>
    setLed((now) => ({
      ...now,
      [one]: [
        clamp((to.x - ground.left) / ground.width, 0, 1),
        clamp((to.y - ground.top) / ground.height, 0, 1.02),
      ] as const,
    }));
  const thingAt = (to: At): ForestThing | null => {
    const near = things
      .map(({ thing, x, top, bottom, half }) => {
        const middle = (top + bottom) / 2;
        const far = Math.hypot(
          (to.x - x) / Math.max(half, 30),
          (to.y - middle) / Math.max((bottom - top) / 2 + 8, 30),
        );
        return { thing, far };
      })
      .sort((a, b) => a.far - b.far)[0]!;
    return near.far < 1.15 ? near.thing : null;
  };
  const arrive = (one: ForestAnimal, thing: ForestThing) => {
    if (!homesOf(one).includes(thing)) {
      setSaid({ who: one, thing });
      setMissed((now) => [...new Set([...now, one])]);
      goWrong();
      const { x, y } = onGround(layout, THING_AT[thing]);
      lead(one, { x: x + (x < size.width / 2 ? 1 : -1) * 86 * unit, y: y + 34 * unit });
      return;
    }
    setHome((now) => ({ ...now, [one]: thing }));
    setChosen(null);
    setSaid(null);
    callOut(one, soundEnabled);
    playMoment('right', soundEnabled, 0.2);
  };
  const animalAt = (to: At) => {
    const near = left
      .map((one) => {
        const spot = at(one);
        return { one, far: Math.hypot(spot.x - to.x, spot.y - 0.42 * tall(one) - to.y) };
      })
      .sort((a, b) => a.far - b.far)[0];
    return near && near.far < Math.max(46, 66 * unit) ? near.one : null;
  };
  const finger = useRef<{ at: number; from: At; moved: boolean }>(null);
  const place = (event: React.PointerEvent<HTMLElement>): At => {
    const box = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };
  const down = (event: React.PointerEvent<HTMLElement>) => {
    if (all || held || onButton(event)) return;
    const to = place(event);
    const one = animalAt(to);
    if (!one) {
      const thing = thingAt(to);
      if (chosen && thing) arrive(chosen, thing);
      return;
    }
    finger.current = { at: event.pointerId, from: to, moved: false };
    event.currentTarget.setPointerCapture(event.pointerId);
    setHeld(one);
    setChosen(one);
    setSaid(null);
    playSound('hop', soundEnabled);
  };
  const move = (event: React.PointerEvent<HTMLElement>) => {
    if (!held || finger.current?.at !== event.pointerId) return;
    const to = place(event);
    if (Math.hypot(to.x - finger.current.from.x, to.y - finger.current.from.y) > 10)
      finger.current.moved = true;
    if (!finger.current.moved) return;
    lead(held, { x: to.x, y: to.y + 16 * unit });
    setOver(thingAt(to));
  };
  const up = (event: React.PointerEvent<HTMLElement>) => {
    if (!held || finger.current?.at !== event.pointerId) return;
    const { moved } = finger.current;
    finger.current = null;
    setHeld(null);
    setOver(null);
    if (!moved || event.type === 'pointercancel') return;
    const thing = thingAt(place(event));
    if (thing) arrive(held, thing);
  };

  const { dark } = YEAR[step]!;
  const told = chosen && (level < 3 || missed.includes(chosen) || stuck);
  // The first place its page names is the one its sentence tells of.
  const shown = chosen && (stuck || missed.includes(chosen)) ? homesOf(chosen)[0]! : null;
  // The ground is not drawn anew with every move of the finger.
  const drawn = useMemo(
    () =>
      things.map((one) => ({
        ...one,
        className:
          over === one.thing ? 'deed-place-over' : shown === one.thing ? 'deed-place-right' : '',
      })),
    [things, over, shown],
  );
  const snows = season === 'winter';
  const say = all
    ? broken
      ? snows
        ? text.storm.snowLateHome
        : text.storm.lateHome
      : text.storm.inTime
    : said
      ? about(text.storm.notHere, said.who)
      : chosen
        ? about(text.storm.whereLives, chosen)
        : snows
          ? text.storm.snowComes
          : text.storm.comes;
  const start = at(id);
  const own = things.find(({ thing }) => thing === homesOf(id)[0])!;
  return (
    <div
      data-testid="deed-storm"
      data-left={left.join(' ')}
      className="absolute inset-0 isolate touch-none"
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
    >
      <Ground dark={dark} layout={layout} season={season} things={drawn} />
      {things.map(({ thing, x, top, bottom }) => {
        return (
          <span
            key={thing}
            data-testid="deed-home-of"
            data-thing={thing}
            className="pointer-events-none absolute"
            style={{ left: x, top: (top + bottom) / 2, zIndex: 4050 }}
          >
            {over === thing && (
              <span className="absolute" style={{ left: clamp(x, 90, size.width - 90) - x }}>
                <NameTag
                  name={thingName(thing)}
                  up={Math.min((bottom - top) / 2 + 40, (top + bottom) / 2 - 70)}
                />
              </span>
            )}
          </span>
        );
      })}
      {who.map((one) => {
        const { x, y, scale } = at(one);
        const isHome = home[one] !== undefined;
        return (
          <Walker
            key={one}
            id={one}
            season={season}
            x={x}
            y={y}
            size={unit * scale * sizeOf(one)}
            z={Math.round(y) + (held === one ? 3400 : 4)}
            pace={held === one ? 620 : 190}
            act={isHome || chosen === one ? 'sing' : 'idle'}
            className={chosen === one && !isHome ? 'deed-found' : ''}
          >
            <span
              data-testid="deed-caught"
              data-who={one}
              data-home={isHome}
              className="absolute"
            />
            {stuck && !chosen && one === left[0] && (
              <i aria-hidden className="deed-call" style={{ top: -tall(one) * 0.4 }} />
            )}
            {chosen === one && !over && <NameTag name={nameOf(one)} up={tall(one) + 26} />}
          </Walker>
        );
      })}
      <div
        aria-hidden
        className={`deed-weather ${season === 'winter' ? 'deed-blizzard' : 'deed-rain'} ${broken ? 'deed-breaks' : ''} ${all && !broken ? 'deed-clears' : ''}`}
        style={{
          animationDuration: `${breaksAt(level)}s`,
          animationPlayState: waits || hidden ? 'paused' : 'running',
          // Without motion it still darkens, a step at a time.
          ...(calm && !broken && !all && { animation: 'none', opacity: 0.12 + 0.88 * nears }),
        }}
      >
        <i />
        <i />
      </div>
      {waits && !chosen && !held && (
        <Hand
          from={{ x: start.x, y: start.y - 24 * unit }}
          to={{ x: own.x, y: Math.max(own.top + 40, (own.top + own.bottom) / 2) }}
          z={4000}
        />
      )}
      <div className="deed-sought" style={{ zIndex: 4100 }}>
        {who.map((one) => (
          <span
            key={one}
            className={`deed-shape deed-shape-small ${home[one] ? 'deed-shape-found' : ''}`}
            data-found={home[one] !== undefined}
          >
            <Fitted drawing={look(one, season)} width={42} height={42} act="stand" />
          </span>
        ))}
      </div>
      <Prompt say={say} more={told && !all ? homeOf(chosen) : undefined} onQuit={onQuit} />
      {ended && (
        <EndCard
          title={text.storm.done}
          season={season}
          who={[]}
          says={gain ? undefined : homeOf(id)}
          onAgain={onAgain}
          onQuit={onQuit}
        />
      )}
    </div>
  );
};
