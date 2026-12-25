/** The learner's forest: what stands in it, who lives there, and whoever has come by. */
import React, { useEffect, useRef, useState } from 'react';
import { Animal } from '../../components/animals/Animal';
import { Clearing } from '../../components/oak/Clearing';
import { FlatPiece } from '../../components/world/FlatPiece';
import { useHeld } from '../../components/world/held';
import { ANIMAL_ITEMS } from '../../curriculum/packs/nature/forest';
import {
  FOREST_ANIMALS,
  hasHollow,
  isAbout,
  isMade,
  isNight,
  isUp,
  livesHere,
  seasonOf,
  type Forest,
  type ForestAnimal,
  type ForestTask,
  type ForestThing,
  type ForestTime,
  type Season,
} from '../../engine/ownForest';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { getLocale } from '../../i18n';
import { DWELLINGS, onGround, THING_AT, type ForestLayout } from './layout';
import { clearingUrl, figure, signDrawing, thingDrawing, type Going, type Shape } from './pictures';
import { Print } from './Print';
import { roomOf } from './tracks';
import type { Phase } from './useOwnForest';
import { animalName, sentence } from './words';

/** Over all that stands on the ground. */
const OVER = 3000;
/** How fast an animal walks, in units a second, and how long it stays, in milliseconds. */
const PACE = 62;
const STAYS = { least: 3500, more: 9000 };
/** How long whoever moves in is seen up close before it goes home, in milliseconds. */
const ARRIVES = 1800;
/** How long one that was tapped sings under its name, in milliseconds; as `forest-name` in index.css. */
const GREETS = 2200;
const PRINTS = 8;
const GUEST_SIZE = 1.45;

interface SceneProps {
  forest: Forest;
  time: ForestTime;
  layout: ForestLayout;
  task: ForestTask;
  phase: Phase;
  /** Whoever has just moved in, and goes home from where it waited. */
  comes?: ForestAnimal;
  /** What was put there just now. */
  laid?: ForestThing;
  onCall: (animal: ForestAnimal) => void;
}

export const Scene: React.FC<SceneProps> = ({
  forest,
  time,
  layout,
  task,
  phase,
  comes,
  laid,
  onCall,
}) => {
  const season = seasonOf(time.month);
  const { clearing, unit, guest } = layout;
  const shapeOf = (thing: ForestThing): Shape =>
    thing === 'oldtree' && hasHollow(forest, time)
      ? 'oldtree-hollow'
      : thing === 'pond' && isMade(forest, 'beaver', time)
        ? 'pond-lodge'
        : thing;
  const hasCome = task.guest && !comes && (task.kind !== 'sign' || phase !== 'ask');
  const guestFigure = figure(task.animal, season);
  return (
    <div className="absolute inset-0 isolate" data-testid="forest-scene" data-season={season}>
      <Clearing url={clearingUrl(season)} {...clearing} />
      {forest.things.map((thing) => {
        const { x, y, scale } = onGround(layout, THING_AT[thing]);
        return (
          <span
            key={thing}
            data-stands={thing}
            className="absolute left-0 top-0"
            style={{ zIndex: Math.round(y) }}
          >
            <FlatPiece
              {...thingDrawing(shapeOf(thing), season)}
              x={x}
              y={y}
              size={unit * scale}
              className={thing === laid ? 'forest-grows' : ''}
            />
          </span>
        );
      })}
      {FOREST_ANIMALS.filter((animal) => livesHere(forest, animal)).map((animal) => (
        <Resident
          key={animal}
          animal={animal}
          layout={layout}
          time={time}
          season={season}
          comesFromEdge={animal === comes}
          waits={phase === 'told'}
          onCall={onCall}
        />
      ))}
      {task.guest && task.kind === 'sign' && !hasCome && (
        <Traces task={task} layout={layout} season={season} />
      )}
      {hasCome && (
        <span
          data-testid="forest-guest"
          className="absolute left-0 top-0"
          style={{ zIndex: OVER - 1 }}
        >
          <FlatPiece
            {...guestFigure}
            x={guest.x}
            y={guest.y}
            size={unit * GUEST_SIZE * DWELLINGS[task.animal].size}
            act={phase === 'ask' ? 'idle' : 'sing'}
            className={task.kind === 'sign' ? 'hide-pops' : ''}
          />
        </span>
      )}
      <Weather season={season} />
      {isNight(time) && <div aria-hidden data-testid="forest-night" className="forest-night" />}
    </div>
  );
};

/** The way of the one who came by, from the edge of the screen to where it stood. */
const Traces: React.FC<{
  task: ForestTask & { kind: 'sign' };
  layout: ForestLayout;
  season: Season;
}> = ({ task, layout, season }) => {
  const { unit, guest, ground } = layout;
  if (task.clue === 'riddle') {
    return (
      <span className="absolute left-0 top-0" style={{ zIndex: OVER - 1 }}>
        <Animal
          name="heap"
          x={guest.x}
          y={guest.y}
          size={unit * 0.9}
          className="hide-stirs"
          style={{ animationDuration: '2.4s' }}
        />
      </span>
    );
  }
  if (task.clue === 'sign') {
    return (
      <span className="absolute left-0 top-0" style={{ zIndex: OVER - 1 }}>
        <FlatPiece
          {...signDrawing(task.animal)}
          x={guest.x}
          y={guest.y}
          size={unit * (task.animal === 'bat' ? 0.6 : 0.9)}
          className={task.animal === 'bat' ? 'forest-shade' : ''}
        />
      </span>
    );
  }
  const from = { x: ground.left + ground.width * 1.02, y: guest.y - ground.height * 0.06 };
  const size = 46 * unit * roomOf(task.animal);
  return (
    <>
      {Array.from({ length: PRINTS }, (_, i) => {
        const k = i / (PRINTS - 1);
        const x = from.x + (guest.x - from.x) * k;
        const y = from.y + (guest.y - from.y) * k + Math.sin(k * 5) * 16 * unit;
        return (
          <Print
            key={i}
            animal={task.animal}
            size={size}
            className={`forest-print forest-print-${season} absolute`}
            style={{
              left: x - size / 2,
              top: y - size / 2 + (i % 2 ? 7 : -7) * unit,
              zIndex: 1,
              // Seen from the side, a track on the ground is flat.
              transform: 'scaleY(0.55) rotate(-90deg)',
              animationDelay: `${i * 0.12}s`,
            }}
          />
        );
      })}
    </>
  );
};

const Resident: React.FC<{
  animal: ForestAnimal;
  layout: ForestLayout;
  time: ForestTime;
  season: Season;
  comesFromEdge: boolean;
  /** Its food is still being told of, so it stays where it waited. */
  waits: boolean;
  onCall: (animal: ForestAnimal) => void;
}> = ({ animal, layout, time, season, comesFromEdge, waits, onCall }) => {
  const held = useHeld();
  const calm = useMediaQuery('(prefers-reduced-motion: reduce)');
  const facts = ANIMAL_ITEMS[animal];
  const { home, roam, up = 0, size } = DWELLINGS[animal];
  const { unit, guest } = layout;
  const isOut = isUp(facts, time);

  /** Where it is or goes to; `edge` is where a guest waits. */
  const [at, setAt] = useState<'edge' | 'home' | 'roam'>(comesFromEdge ? 'edge' : 'home');
  const [walk, setWalk] = useState<{ going: Going; ms: number }>({ going: null, ms: 0 });
  const [called, setCalled] = useState(0);
  const [greets, setGreets] = useState(false);
  useEffect(() => {
    if (called === 0) return;
    const timer = setTimeout(() => setGreets(false), GREETS);
    return () => clearTimeout(timer);
  }, [called]);

  const placeOf = (which: typeof at) => {
    if (which === 'edge') return { ...guest, scale: GUEST_SIZE };
    const to = onGround(layout, which === 'roam' && roam ? roam : home);
    return { ...to, y: to.y - up * unit * to.scale };
  };
  const goRef = useRef<(to: typeof at) => void>(() => {});
  useEffect(() => {
    goRef.current = (to) => {
      const [a, b] = [placeOf(at), placeOf(to)];
      const way = Math.hypot(b.x - a.x, b.y - a.y);
      setWalk({
        going: b.x < a.x ? 'left' : 'right',
        ms: calm ? 0 : Math.max(500, (way / (PACE * unit)) * 1000),
      });
      setAt(to);
    };
  });

  // From where it waited it goes home once it has been met.
  useEffect(() => {
    if (at !== 'edge' || held || waits) return;
    const timer = setTimeout(() => goRef.current('home'), ARRIVES);
    return () => clearTimeout(timer);
  }, [at, held, waits]);

  // Then it goes about between its home and the grass, and stays at home while it sleeps.
  const walks = walk.going !== null;
  useEffect(() => {
    if (held || calm || walks || at === 'edge') return;
    if (!roam || (!isOut && at === 'home')) return;
    const stay = STAYS.least + Math.random() * STAYS.more;
    const timer = setTimeout(() => goRef.current(at === 'home' ? 'roam' : 'home'), stay);
    return () => clearTimeout(timer);
  }, [at, calm, held, isOut, roam, walks]);

  const stops = () => setWalk({ going: null, ms: 0 });
  useEffect(() => {
    if (walk.going === null) return;
    // Where no transition ends, as in a hidden page.
    const timer = setTimeout(stops, walk.ms + 200);
    return () => clearTimeout(timer);
  }, [walk]);

  const { x, y, scale } = placeOf(at);
  const zIndex = Math.round(y + up * unit) + 2;
  const about = isAbout(facts, time.month);
  // The bat hangs in its hollow by day.
  if (!about || (animal === 'bat' && !isOut && at === 'home' && !walks)) {
    // Asleep under the leaves, in the mud or in the den until spring; the others are far away.
    return about || facts.sleepsWinter ? (
      <span
        aria-hidden
        className="forest-sleeps"
        style={{ left: x, top: y + (about ? 90 : -46) * unit, zIndex }}
      >
        z z z
      </span>
    ) : null;
  }
  const strides = figure(animal, season, walk.going);
  const drawing = walks && strides.url ? strides : figure(animal, season);
  const tall = Math.max(44 / scale, 84 * size * unit);
  const sleeps = !isOut && at === 'home' && !walks;
  return (
    <span
      className="absolute left-0 top-0"
      style={{
        transform: `translate(${x}px, ${y}px) scale(${scale})`,
        transition: walks ? `transform ${walk.ms}ms linear` : undefined,
        zIndex,
      }}
      onTransitionEnd={(event) => event.target === event.currentTarget && stops()}
    >
      <button
        type="button"
        data-testid="forest-resident"
        data-animal={animal}
        aria-label={sentence(animalName(animal, getLocale()))}
        className="absolute rounded-full"
        style={{ left: -tall / 2, top: -tall * 0.92, width: tall, height: tall }}
        onClick={() => {
          setCalled((times) => times + 1);
          setGreets(true);
          onCall(animal);
        }}
      />
      <span key={called} className={`absolute ${greets ? 'world-hop' : ''}`}>
        <FlatPiece
          {...drawing}
          x={0}
          y={0}
          size={unit * size}
          act={greets || at === 'edge' ? 'sing' : sleeps ? 'sleep' : 'idle'}
        />
        {greets && (
          <span
            aria-hidden
            className="forest-name world-say rounded-lg px-2.5 py-0.5 font-bold text-ink"
            style={{ top: -96 * size * unit - 26 }}
          >
            {sentence(animalName(animal, getLocale()))}
          </span>
        )}
      </span>
    </span>
  );
};

const FALLING = 16;

/** Snow in winter and leaves in autumn, never much of either. */
const Weather: React.FC<{ season: Season }> = ({ season }) => {
  if (season !== 'winter' && season !== 'autumn') return null;
  const count = season === 'winter' ? FALLING : FALLING / 2;
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 overflow-clip"
      style={{ zIndex: OVER }}
    >
      {Array.from({ length: count }, (_, i) => {
        const style = {
          left: `${(i * 61.8) % 100}%`,
          animationDuration: `${9 + ((i * 7) % 8)}s`,
          animationDelay: `${-((i * 37) % 17)}s`,
          '--drift': `${((i * 29) % 60) - 30}px`,
        } as React.CSSProperties;
        return season === 'winter' ? (
          <span key={i} className="forest-falls forest-flake" style={style} />
        ) : (
          <span key={i} className="forest-falls" style={style}>
            <Animal name="leaf" x={0} y={0} size={0.45} />
          </span>
        );
      })}
    </div>
  );
};
