/** Draft: an animal is hungry; the child taps what it eats as it comes by, each food where it is found. */
import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { playMoment, playSound } from '../../../engine/audio';
import { createRng } from '../../../engine/rng';
import { isAnimal, seasonOf, type ForestThing, type Season } from '../../../engine/ownForest';
import { useMediaQuery } from '../../../hooks/useMediaQuery';
import { clamp } from '../../../utils/clamp';
import { isLarge } from '../../../components/world/fit';
import { FlatPiece } from '../../../components/world/FlatPiece';
import { onGround, THING_AT } from '../layout';
import type { Drawing } from '../pictures';
import { callOut } from '../useOwnForest';
import { member } from './cast';
import { comes, dietOf, EATEN, HANGS, paceAt, runs, type Food, type Out } from './foods';
import { useEnd, useLater, useSaid, useStuck } from './go';
import { GainContext } from './Help';
import { large, nameOf } from './names';
import { YEAR } from './needs';
import { pageOf } from './pages';
import { foodDrawing, look, useLoaded } from './pictures';
import { EndCard, Ground, Hand, Prompt, Stage, type DeedProps, type Size } from './Stage';
import { allThings, layNear } from './things';

const TICK = 250;
/** How long it turns away after something it does not eat, and how long a bite takes to reach it. */
const TURNS = 1300;
const FLIES = 420;
const GUEST = [0.5, 0.85] as const;

export const Hungry: React.FC<DeedProps & { id: string; step: number; first: boolean }> = (
  props,
) => {
  const { id, step } = props;
  const { month } = YEAR[step]!;
  const season = seasonOf(month);
  const [diet] = useState(() => dietOf(id, month));
  const ready = useLoaded(
    `hungry ${season} ${id}`,
    () => [
      look(id, season),
      ...[...diet.eats, ...diet.never].flatMap((food) =>
        runs(food)
          ? [foodDrawing(food, season, 'left'), foodDrawing(food, season, 'right')]
          : [foodDrawing(food, season)],
      ),
    ],
    [season],
  );
  return (
    <Stage className="touch-none">
      {(size) => ready && <Table {...props} size={size} season={season} diet={diet} />}
    </Stage>
  );
};

interface Bite {
  key: number;
  food: Food;
  from: { x: number; y: number };
}

/** A food in the middle of its plate, whatever its shape. */
const Morsel: React.FC<{ drawing: Drawing; wide: number }> = ({ drawing, wide }) => {
  const [left = 0, top = 0, w = 1, h = 1] = drawing.box;
  const size = Math.min((wide * 0.84) / w, (wide * 0.78) / h);
  return (
    <span className="relative block" style={{ width: wide, height: wide }}>
      <FlatPiece
        {...drawing}
        x={wide / 2 - (left + w / 2) * size}
        y={wide / 2 - (top + h / 2) * size}
        size={size}
      />
    </span>
  );
};

const Table: React.FC<
  DeedProps & {
    id: string;
    step: number;
    first: boolean;
    size: Size;
    season: Season;
    diet: ReturnType<typeof dietOf>;
  }
> = ({ id, step, level, first, soundEnabled, size, season, diet, onAgain, onQuit, onHelped }) => {
  const layout = useMemo(() => layNear(size), [size]);
  const { unit } = layout;
  const pace = paceAt(level);
  const [rng] = useState(() => createRng(Math.floor(Math.random() * 2 ** 31)));
  const [out, setOut] = useState<readonly Out[]>([]);
  const [eaten, setEaten] = useState<readonly Food[]>([]);
  const [bites, setBites] = useState<readonly Bite[]>([]);
  const [away, setAway] = useState(false);
  const [wrong, setWrong] = useSaid<Food>();
  const key = useRef(0);
  const later = useLater();
  const calm = useMediaQuery('(prefers-reduced-motion: reduce)');
  const full = eaten.length >= pace.portions;
  const stuck = useStuck(eaten.length, full);
  const over = useEnd(full, onHelped, soundEnabled);
  const gain = useContext(GainContext);
  const page = pageOf(id);
  const says =
    (season === 'winter' ? page.food.cold : season === 'spring' ? page.food.spring : undefined) ??
    page.food.says;

  const wide = clamp(70 * unit, 60, 92);
  /** The middle of a food; one that runs has only its lane. */
  const plateAt = (by: ForestThing) => {
    const { x, y, scale } = onGround(layout, THING_AT[by]);
    const up = HANGS[by] ?? 14;
    return {
      x: clamp(x, wide / 2 + 6, size.width - wide / 2 - 6),
      y: clamp(y - up * scale * unit, 0, size.height - wide / 2 - 58),
      scale: scale * unit,
    };
  };
  const spotOf = ({ at }: Out) => {
    if ('by' in at) return plateAt(at.by);
    const { y, scale } = onGround(layout, [0, at.lane]);
    return { x: 0, y, scale: scale * unit };
  };
  const close = (a: ForestThing, b: ForestThing) => {
    const [one, other] = [plateAt(a), plateAt(b)];
    return Math.hypot(one.x - other.x, one.y - other.y) < wide;
  };

  // One leaves and another comes; the first of all wait for the child.
  const waits = first && eaten.length === 0;
  const now = useRef({ stuck, waits, close });
  useEffect(() => {
    now.current = { stuck, waits, close };
  });
  useEffect(() => {
    if (full) return;
    const tick = () =>
      setOut((all) => {
        const t = performance.now();
        const { stuck: isStuck, waits: isWaiting, close: isClose } = now.current;
        // What is right stays for one who is stuck.
        const stays = all.filter(
          ({ food, until }) =>
            until > t || ((isStuck || isWaiting) && !runs(food) && diet.eats.includes(food)),
        );
        if (stays.length >= pace.out) return stays.length === all.length ? all : stays;
        const next = comes(stays, diet, pace, t, key.current++, rng, isClose);
        return next ? [...stays, next] : stays.length === all.length ? all : stays;
      });
    const timer = setInterval(tick, TICK);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [full]);

  const grown = isLarge(size) ? 1.45 : 1.6;
  const guest = {
    ...onGround(layout, GUEST),
    size: Math.max(0.74, member(id).size) * grown * unit,
  };
  const mouth = { x: guest.x, y: guest.y - 52 * guest.size };
  const take = (one: Out, box: DOMRect, stage: DOMRect) => {
    if (away || full) return;
    setOut((all) => all.filter(({ key: other }) => other !== one.key));
    if (!diet.eats.includes(one.food)) {
      setWrong(one.food);
      setAway(true);
      later(() => setAway(false), TURNS);
      playMoment('wrong', soundEnabled);
      return;
    }
    setWrong(null);
    const from = { x: box.x + box.width / 2 - stage.x, y: box.y + box.height * 0.6 - stage.y };
    setBites((all) => [...all, { key: one.key, food: one.food, from }]);
    playSound('hop', soundEnabled);
    later(() => {
      setBites((all) => all.filter(({ key: other }) => other !== one.key));
      setEaten((all) => (all.length < pace.portions ? [...all, one.food] : all));
      playMoment('right', soundEnabled);
    }, FLIES);
  };
  useEffect(() => {
    if (full && isAnimal(id)) callOut(id, soundEnabled);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [full]);

  const who = large(nameOf(id));
  const told = level < 3 || stuck || wrong !== null;
  const right = out.find(({ food }) => !runs(food) && diet.eats.includes(food));
  return (
    <div
      data-testid="deed-hungry"
      data-eaten={eaten.length}
      className="absolute inset-0 isolate touch-none"
    >
      <Ground
        layout={layout}
        season={season}
        things={allThings(layout).filter(({ thing }) => thing !== 'leaves')}
      />
      {out.map((one) => {
        const { x, y, scale } = spotOf(one);
        const isRight = diet.eats.includes(one.food);
        const button = (left: number, top: number) => (
          <button
            type="button"
            data-testid="deed-food"
            data-food={one.food}
            data-right={isRight}
            aria-label={EATEN[one.food]}
            className="absolute rounded-full"
            style={{ left, top, width: wide, height: wide }}
            onPointerDown={(event) =>
              take(
                one,
                event.currentTarget.getBoundingClientRect(),
                event.currentTarget.closest('[data-testid=deed-hungry]')!.getBoundingClientRect(),
              )
            }
          />
        );
        const glow = stuck && isRight && (
          <i
            aria-hidden
            className="deed-call"
            style={{ left: 0, top: runs(one.food) ? -24 * scale : 0 }}
          />
        );
        if ('lane' in one.at) {
          const { left } = one.at;
          const own = Math.max(0.62, member(one.food).size) * 1.35 * scale;
          return (
            <span
              key={one.key}
              className={`absolute top-0 ${calm ? '' : 'deed-crosses left-0'}`}
              style={
                {
                  // Without motion it stands still on its way.
                  ...(calm && { left: size.width * (0.25 + ((one.key * 0.29) % 0.5)), top: y }),
                  zIndex: Math.round(y) + 3,
                  '--y': `${y}px`,
                  '--from': `${left ? size.width + 60 : -60}px`,
                  '--to': `${left ? -60 : size.width + 60}px`,
                  animationDuration: `${pace.stays}ms`,
                } as React.CSSProperties
              }
            >
              <FlatPiece
                {...foodDrawing(one.food, season, left ? 'left' : 'right')}
                x={0}
                y={0}
                size={own}
                act="idle"
              />
              {button(-wide / 2, -wide * 0.9)}
              {glow}
            </span>
          );
        }
        return (
          <span
            key={one.key}
            className="absolute"
            style={{
              left: x,
              top: y,
              zIndex: 2900,
            }}
          >
            <span className="deed-comes block">
              <i
                className="deed-food"
                style={{ left: -wide / 2, top: -wide / 2, width: wide, height: wide }}
              />
              <span
                className={`absolute ${one.food === 'fish' ? 'deed-leaps' : ''}`}
                style={{ left: -wide / 2, top: -wide / 2 }}
              >
                <Morsel drawing={foodDrawing(one.food, season)} wide={wide} />
              </span>
            </span>
            {button(-wide / 2, -wide / 2)}
            {glow}
          </span>
        );
      })}
      <span
        data-who={id}
        className={`absolute ${away ? 'deed-no' : ''}`}
        style={{ left: guest.x, top: guest.y, zIndex: 3000 }}
      >
        <span key={eaten.length} className={`block ${eaten.length > 0 ? 'deed-munch' : ''}`}>
          <FlatPiece
            {...look(id, season)}
            x={0}
            y={0}
            size={guest.size}
            act={full ? 'sing' : 'idle'}
          />
        </span>
      </span>
      {bites.map(({ key: one, food, from }) => (
        <span
          key={one}
          className="deed-bite absolute"
          style={
            {
              left: from.x,
              top: from.y,
              zIndex: 3100,
              '--dx': `${mouth.x - from.x}px`,
              '--dy': `${mouth.y - from.y}px`,
              animationDuration: `${FLIES}ms`,
            } as React.CSSProperties
          }
        >
          <FlatPiece
            {...foodDrawing(food, season)}
            x={0}
            y={0}
            size={(runs(food) ? member(food).size : 1.2) * unit}
          />
        </span>
      ))}
      {YEAR[step]!.dark && <div aria-hidden className="forest-night deed-moonlit" />}
      {waits && right && !stuck && (
        <Hand from={{ x: spotOf(right).x, y: spotOf(right).y }} z={4000} />
      )}
      <div className="deed-plates" style={{ zIndex: 3200 }} data-testid="deed-plates">
        {Array.from({ length: pace.portions }, (_, i) => (
          <span key={i} className={eaten[i] ? 'on' : ''}>
            {eaten[i] && <Morsel drawing={foodDrawing(eaten[i], season)} wide={34} />}
          </span>
        ))}
      </div>
      <div className="absolute inset-x-0 top-0" style={{ zIndex: 4200 }}>
        <Prompt
          say={
            full
              ? 'Kõht on täis!'
              : wrong
                ? `${who} ei söö ${EATEN[wrong]}.`
                : `Mida ${nameOf(id)} sööb?`
          }
          more={!full && told ? says : undefined}
          onQuit={onQuit}
        />
      </div>
      {over && (
        <EndCard
          title="Kõht on täis!"
          season={season}
          who={[]}
          text={gain ? undefined : says}
          onAgain={onAgain}
          onQuit={onQuit}
        />
      )}
    </div>
  );
};
