/** The young have strayed; the one whose word is asked for runs after the finger to its family. */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { isLarge } from '../../components/world/fit';
import { playMoment, playSound } from '../../engine/audio';
import { seasonOf, YEAR, type ForestAnimal, type Season } from '../../engine/ownForest';
import { useTranslation } from '../../i18n/useTranslation';
import { clamp } from '../../utils/clamp';
import { fill } from '../../utils/fill';
import { callOut } from './calls';
import { member } from './cast';
import { byWord, dealFamilies, FAMILIES_AT, STRAYED_AT, type Families } from './families';
import { Fitted } from './Fitted';
import { onGround } from './layout';
import { look, lookYoung, useLoaded } from './pictures';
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
import { layWide, alongEdge, BEHIND, type Edge } from './things';
import { about, nameOf, youngOf } from './words';
import { useDealt, useGoesWrong } from './Help';
import { AFTER_CALL, useEnd, useSaid } from './go';

const STUCK = 9000;
const SAID = 3200;
const EDGE: Edge = [
  ['spruce', 0.04],
  ['birches', 0.3],
  ['oldtree', 0.7],
  ['aspens', 0.97],
];
/** What the young hide behind from the fifth level on. */

export const Young: React.FC<DeedProps & { id: ForestAnimal; step: number; first: boolean }> = (
  props,
) => {
  const { id, level, step } = props;
  const season = seasonOf(YEAR[step]!.month);
  const families = useDealt(
    'young',
    (rested, rng) => dealFamilies(id, level, step, rested, rng),
    ({ asked }) => asked,
  );
  const ready = useLoaded(
    () =>
      families.who.flatMap((one) => [
        look(one, season),
        lookYoung(one),
        lookYoung(one, 'left'),
        lookYoung(one, 'right'),
      ]),
    [season],
  );
  return (
    <Stage className="touch-none">
      {(size) => ready && <Strayed {...props} size={size} season={season} families={families} />}
    </Stage>
  );
};

interface At {
  x: number;
  y: number;
}
const Strayed: React.FC<
  DeedProps & {
    id: ForestAnimal;
    step: number;
    first: boolean;
    size: Size;
    season: Season;
    families: Families;
  }
> = ({
  id,
  step,
  level,
  first,
  soundEnabled,
  size,
  season,
  families: { who, asked, strayed },
  onAgain,
  onQuit,
  onHelped,
}) => {
  const text = useTranslation().games.own_forest;
  const goWrong = useGoesWrong(soundEnabled);
  const layout = useMemo(() => layWide(size), [size]);
  const { unit, ground } = layout;
  const [home, setHome] = useState<readonly ForestAnimal[]>([]);
  /** Where one was led to, as a share of the ground, so that it stays there when the screen turns. */
  const [led, setLed] = useState<Readonly<Record<string, readonly [number, number]>>>({});
  const [held, setHeld] = useState<ForestAnimal | null>(null);
  /** Chosen by a tap; a tap on a family then sends it there. */
  const [chosen, setChosen] = useState<ForestAnimal | null>(null);
  const [said, setSaid] = useSaid<{ what: 'name' | 'family'; who: ForestAnimal }>(SAID);
  const [stuck, setStuck] = useState(false);
  const wanted = asked[home.length];
  const words = byWord(level);
  const all = home.length === who.length;

  const familyAt = (one: ForestAnimal) =>
    onGround(layout, FAMILIES_AT[who.length]![who.indexOf(one)]!);
  // Drawn larger than in the forest, and the smallest not much smaller than the rest.
  const grown = isLarge(size) ? 1.45 : 1.12;
  const sizeOf = (one: ForestAnimal) => Math.max(0.74, member(one).size) * grown;
  const tall = (one: ForestAnimal) => 100 * sizeOf(one) * unit;
  const youngAt = (one: ForestAnimal): At & { scale: number } => {
    if (home.includes(one)) {
      const { x, y, scale } = familyAt(one);
      const side = x > size.width * 0.7 ? -1 : 1;
      return { x: x + side * tall(one) * 0.62 * scale, y: y + 14 * unit, scale };
    }
    return onGround(layout, led[one] ?? STRAYED_AT[who.length]![strayed.indexOf(one)]!);
  };

  useEffect(() => {
    if (all) return;
    const timer = setTimeout(() => setStuck(true), STUCK);
    return () => clearTimeout(timer);
  }, [home.length, held, said, all]);
  const over = useEnd(all, onHelped, soundEnabled, 2600, AFTER_CALL);

  const lead = (one: ForestAnimal, to: At) =>
    setLed((now) => ({
      ...now,
      [one]: [
        (to.x - ground.left) / ground.width,
        Math.max(0, (to.y - ground.top) / ground.height),
      ] as const,
    }));
  const arrive = (one: ForestAnimal, at: ForestAnimal) => {
    if (one !== at) {
      setSaid({ what: 'family', who: at });
      goWrong();
      const { x, y } = familyAt(at);
      lead(one, { x: x + (x < size.width / 2 ? 1 : -1) * tall(at) * 0.8, y: y + 70 * unit });
      return;
    }
    setHome((now) => [...now, one]);
    setChosen(null);
    setSaid(null);
    setStuck(false);
    callOut(one, soundEnabled);
    playMoment('right', soundEnabled, 0.2);
  };
  /** Whom a finger means: the nearest young one or family, for they stand close on a small screen. */
  const meant = (at: At, families = true, youngs = true) => {
    const near = [
      ...(youngs
        ? who
            .filter((one) => !home.includes(one))
            .map((one) => ({ one, kind: 'young' as const, spot: youngAt(one), up: 0.3 }))
        : []),
      ...(families
        ? who.map((one) => ({ one, kind: 'family' as const, spot: familyAt(one), up: 0.45 }))
        : []),
    ]
      .map((it) => ({
        ...it,
        far: Math.hypot(it.spot.x - at.x, it.spot.y - it.up * tall(it.one) - at.y),
      }))
      .sort((a, b) => a.far - b.far)[0];
    return near && near.far < Math.max(52, 74 * unit) ? near : null;
  };
  const finger = useRef<{ at: number; from: At; moved: boolean }>(null);
  const place = (event: React.PointerEvent<HTMLElement>): At => {
    const box = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };
  const down = (event: React.PointerEvent<HTMLElement>) => {
    if (all || held) return;
    const at = place(event);
    const near = meant(at);
    if (!near) return;
    if (near.kind === 'family') {
      if (chosen) arrive(chosen, near.one);
      else {
        setSaid({ what: 'family', who: near.one });
        playSound('tap', soundEnabled);
      }
      return;
    }
    if (near.one !== wanted) {
      setSaid({ what: 'name', who: near.one });
      playSound('tap', soundEnabled);
      return;
    }
    finger.current = { at: event.pointerId, from: at, moved: false };
    event.currentTarget.setPointerCapture(event.pointerId);
    setHeld(near.one);
    setChosen(near.one);
    setSaid(null);
    playSound('hop', soundEnabled);
  };
  const move = (event: React.PointerEvent<HTMLElement>) => {
    if (!held || finger.current?.at !== event.pointerId) return;
    const at = place(event);
    if (Math.hypot(at.x - finger.current.from.x, at.y - finger.current.from.y) > 10)
      finger.current.moved = true;
    if (finger.current.moved) lead(held, { x: at.x, y: at.y + 16 * unit });
  };
  const up = (event: React.PointerEvent<HTMLElement>) => {
    if (!held || finger.current?.at !== event.pointerId) return;
    const { moved } = finger.current;
    finger.current = null;
    setHeld(null);
    if (!moved || event.type === 'pointercancel') return;
    const near = meant(place(event), true, false);
    if (near) arrive(held, near.one);
  };

  // The ground is not drawn anew with every move of the finger.
  const things = useMemo(
    () => [
      ...alongEdge(layout, EDGE),
      ...(level > 4
        ? strayed.map((_, i) => {
            const { x, y, scale } = onGround(layout, STRAYED_AT[who.length]![i]!);
            return {
              thing: BEHIND[i]!,
              x: x + 22 * unit,
              y: y + 7 * unit,
              scale: scale * 0.72,
            };
          })
        : []),
    ],
    [layout, level, strayed, who.length, unit],
  );
  const { dark } = YEAR[step]!;
  // Every young one is somebody's "poeg", so that word alone asks for none of them.
  const word = wanted
    ? words && youngOf(wanted).word !== 'poeg'
      ? youngOf(wanted).word
      : youngOf(wanted).young
    : '';
  const say = all
    ? text.families.allHome
    : said?.what === 'name'
      ? fill(text.families.isThis, { who: youngOf(said.who).young, young: word })
      : said?.what === 'family'
        ? about(text.families.wrongFamily, said.who)
        : chosen
          ? fill(text.families.takeIt, { who: youngOf(chosen).young })
          : fill(text.families.whereIs, { young: word });
  const start = wanted ? youngAt(wanted) : null;
  return (
    <div
      data-testid="deed-young"
      data-wanted={wanted}
      className="absolute inset-0 isolate touch-none"
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
    >
      <Ground dark={dark} layout={layout} season={season} things={things} />
      {who.map((one) => {
        const { x, y, scale } = familyAt(one);
        const isHome = home.includes(one);
        return (
          <Walker
            key={one}
            id={one}
            season={season}
            x={x}
            y={y}
            size={unit * scale * sizeOf(one)}
            z={Math.round(y)}
            act={isHome ? 'sing' : 'idle'}
          >
            <span data-testid="deed-family" data-who={one} className="absolute" />
            {stuck && chosen === one && (
              <i aria-hidden className="deed-call" style={{ top: -tall(one) / 2 }} />
            )}
          </Walker>
        );
      })}
      {who.map((one) => {
        const { x, y, scale } = youngAt(one);
        const isHome = home.includes(one);
        const own = `young-${one}`;
        return (
          <Walker
            key={own}
            id={one}
            tag={own}
            season={season}
            x={x}
            y={y}
            size={unit * scale * sizeOf(one) * 1.05}
            z={Math.round(y) + (held === one ? 400 : 1)}
            pace={held === one ? 620 : 200}
            act={isHome || chosen === one ? 'sing' : 'idle'}
            drawn={(going) => lookYoung(one, going)}
            className={chosen === one && !isHome ? 'deed-found' : ''}
          >
            <span data-testid="deed-stray" data-who={one} data-home={isHome} className="absolute" />
            {stuck && one === wanted && chosen !== one && (
              <i aria-hidden className="deed-call" style={{ top: -tall(one) * 0.3 }} />
            )}
          </Walker>
        );
      })}
      {who.map((one) => {
        // Over everything, so that no bush or neighbour hides a name; on a full screen only the last one's.
        const isHome = home.includes(one);
        const isLast = home[home.length - 1] === one;
        const family = familyAt(one);
        const young = youngAt(one);
        const tag = isHome
          ? (isLast || who.length < 4) && { ...young, name: youngOf(one).young, up: -6 }
          : said?.what === 'name' && said.who === one
            ? { ...young, name: youngOf(one).young, up: tall(one) * 0.8 + 26 }
            : (words || (said?.what === 'family' && said.who === one)) && {
                ...family,
                name: nameOf(one),
                up: -6,
              };
        return (
          tag && (
            <span
              key={`name ${one}`}
              className="pointer-events-none absolute"
              style={{ left: clamp(tag.x, 62, size.width - 62), top: tag.y, zIndex: 3900 }}
            >
              <NameTag name={tag.name} up={tag.up} />
            </span>
          )
        );
      })}
      {first && home.length === 0 && !held && !chosen && start && (
        <Hand
          from={{ x: start.x, y: start.y - 24 * unit }}
          to={{ x: familyAt(id).x, y: familyAt(id).y - 30 * unit }}
          z={4000}
        />
      )}
      <Prompt
        say={say}
        onQuit={onQuit}
        sign={
          level === 1 && wanted ? (
            <Fitted drawing={lookYoung(wanted)} width={50} height={48} act="stand" />
          ) : undefined
        }
      />
      {over && (
        <EndCard
          title={text.families.done}
          season={season}
          who={[]}
          onAgain={onAgain}
          onQuit={onQuit}
        />
      )}
    </div>
  );
};
