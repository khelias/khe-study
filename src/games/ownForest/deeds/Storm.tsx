/** Draft: a storm comes, or a blizzard in winter; the child leads each animal to where it is at home. */
import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { playMoment, playSound } from '../../../engine/audio';
import { createRng } from '../../../engine/rng';
import { THING_ITEMS } from '../../../curriculum/packs/nature/forest';
import { isAnimal, seasonOf, type ForestThing, type Season } from '../../../engine/ownForest';
import { useMediaQuery } from '../../../hooks/useMediaQuery';
import { isLarge } from '../../../components/world/fit';
import { clamp } from '../../../utils/clamp';
import { Fitted } from '../Fitted';
import { onGround, THING_AT } from '../layout';
import { thingDrawing } from '../pictures';
import { callOut } from '../useOwnForest';
import { member } from './cast';
import { onButton, useEnd, useSaid, useStuck } from './go';
import { GainContext } from './Help';
import { large, nameOf } from './names';
import { YEAR } from './needs';
import { pageOf } from './pages';
import { look, useLoaded } from './pictures';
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
import { breaksAt, dealStorm, homesOf, OUTSIDE } from './homes';
import { allThings, layNear } from './things';

const SAID = 5200;
/** One led to the wrong place, or picked up; what is said of it. */
interface Said {
  who: string;
  thing: ForestThing;
}

export const Storm: React.FC<DeedProps & { id: string; step: number; first: boolean }> = (
  props,
) => {
  const { id, level, step } = props;
  const season = seasonOf(YEAR[step]!.month);
  const [who] = useState(() =>
    dealStorm(id, level, step, createRng(Math.floor(Math.random() * 2 ** 31))),
  );
  const ready = useLoaded(
    `storm ${season} ${who.join(' ')}`,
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
    id: string;
    step: number;
    first: boolean;
    size: Size;
    season: Season;
    who: readonly string[];
  }
> = ({ id, step, level, first, soundEnabled, size, season, who, onAgain, onQuit, onHelped }) => {
  const layout = useMemo(() => layNear(size), [size]);
  const { unit, ground } = layout;
  /** Who is home, and where. */
  const [home, setHome] = useState<Readonly<Record<string, ForestThing>>>({});
  const [led, setLed] = useState<Readonly<Record<string, readonly [number, number]>>>({});
  const [held, setHeld] = useState<string | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  const [over, setOver] = useState<ForestThing | null>(null);
  const [said, setSaid] = useSaid<Said>(SAID);
  /** Those who were led to a wrong place once are told where they live from then on. */
  const [missed, setMissed] = useState<readonly string[]>([]);
  const [broken, setBroken] = useState(false);
  const left = who.filter((one) => !home[one]);
  const all = left.length === 0;
  const stuck = useStuck(`${left.length} ${held ?? ''} ${chosen ?? ''}`, all, 10_000);
  const ended = useEnd(all, onHelped, soundEnabled, 2600);
  const gain = useContext(GainContext);

  const calm = useMediaQuery('(prefers-reduced-motion: reduce)');
  const [nears, setNears] = useState(0);
  const waits = first && left.length === who.length;
  useEffect(() => {
    if (!calm || waits || all) return;
    const timer = setInterval(
      () => setNears((now) => Math.min(1, now + 2 / breaksAt(level))),
      2000,
    );
    return () => clearInterval(timer);
  }, [calm, waits, all, level]);

  // It breaks in the end, and whoever is still out runs home alone.
  const leftNow = useRef(left);
  useEffect(() => {
    leftNow.current = left;
  });
  useEffect(() => {
    if (waits || all) return;
    const timer = setTimeout(
      () => {
        setBroken(true);
        setHeld(null);
        setChosen(null);
        setOver(null);
        playSound('leaves', soundEnabled);
        setHome((now) => ({
          ...now,
          ...Object.fromEntries(leftNow.current.map((one) => [one, homesOf(one)[0]!])),
        }));
      },
      breaksAt(level) * 1000,
    );
    return () => clearTimeout(timer);
  }, [waits, all, level, soundEnabled]);

  const things = allThings(layout, { oldtree: 'oldtree-hollow' });
  const boxOf = (thing: ForestThing) => {
    const { x, y, scale, shape = thing } = things.find((one) => one.thing === thing)!;
    const [l = 0, t = 0, w = 0, h = 0] = thingDrawing(shape, season).box;
    const by = scale * unit;
    // Without its long shadow, which lies to the right and towards the front.
    const half = Math.min(-l, w + l) * by;
    return { x, top: y + t * by, bottom: y + Math.min(16, h + t) * by, half };
  };
  const grown = isLarge(size) ? 1.1 : 1.15;
  const sizeOf = (one: string) => Math.max(0.72, member(one).size) * grown;
  const tall = (one: string) => 100 * sizeOf(one) * unit;
  const at = (one: string): At & { scale: number } => {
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
  const lead = (one: string, to: At) =>
    setLed((now) => ({
      ...now,
      [one]: [
        clamp((to.x - ground.left) / ground.width, 0, 1),
        clamp((to.y - ground.top) / ground.height, 0, 1.02),
      ] as const,
    }));
  const thingAt = (to: At): ForestThing | null => {
    const near = things
      .map(({ thing }) => {
        const { x, top, bottom, half } = boxOf(thing);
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
  const arrive = (one: string, thing: ForestThing) => {
    if (!homesOf(one).includes(thing)) {
      setSaid({ who: one, thing });
      setMissed((now) => [...new Set([...now, one])]);
      playMoment('wrong', soundEnabled);
      const { x, y } = onGround(layout, THING_AT[thing]);
      lead(one, { x: x + (x < size.width / 2 ? 1 : -1) * 86 * unit, y: y + 34 * unit });
      return;
    }
    setHome((now) => ({ ...now, [one]: thing }));
    setChosen(null);
    setSaid(null);
    if (isAnimal(one)) callOut(one, soundEnabled);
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
  const storm = season === 'winter' ? 'Lumetorm' : 'Torm';
  const say = all
    ? broken
      ? `${storm} on käes, aga kõik jõudsid koju!`
      : 'Kõik on enne tormi kodus!'
    : said
      ? `${large(nameOf(said.who))} ei ela siin.`
      : chosen
        ? `Kus elab ${nameOf(chosen)}?`
        : `${storm} tuleb! Lohista loomad sõrmega koju.`;
  const start = at(id);
  const own = boxOf(homesOf(id)[0]!);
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
      <Ground
        layout={layout}
        season={season}
        things={things.map((one) => ({
          ...one,
          className:
            over === one.thing ? 'deed-place-over' : shown === one.thing ? 'deed-place-right' : '',
        }))}
      />
      {things.map(({ thing }) => {
        const { x, top, bottom } = boxOf(thing);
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
                  name={THING_ITEMS[thing].name.et}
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
            {chosen === one && !over && <NameTag name={member(one).name} up={tall(one) + 26} />}
          </Walker>
        );
      })}
      {dark && <div aria-hidden className="forest-night deed-moonlit" />}
      <div
        aria-hidden
        className={`deed-weather ${season === 'winter' ? 'deed-blizzard' : 'deed-rain'} ${broken ? 'deed-breaks' : ''} ${all && !broken ? 'deed-clears' : ''}`}
        style={{
          animationDuration: `${breaksAt(level)}s`,
          animationPlayState: waits ? 'paused' : 'running',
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
      <div className="absolute inset-x-0 top-0" style={{ zIndex: 4200 }}>
        <Prompt
          say={say}
          more={told && !all ? pageOf(chosen).home.says : undefined}
          onQuit={onQuit}
        />
      </div>
      {ended && (
        <EndCard
          title="Kõik on kodus!"
          season={season}
          who={[]}
          text={gain ? undefined : pageOf(id).home.says}
          onAgain={onAgain}
          onQuit={onQuit}
        />
      )}
    </div>
  );
};
