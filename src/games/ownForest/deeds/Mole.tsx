/** Draft: the mole digs after the finger, and worms drop into its tunnels, where it eats them. */
import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { playMoment, playSound } from '../../../engine/audio';
import { createRng } from '../../../engine/rng';
import { seasonOf, type Season } from '../../../engine/ownForest';
import { FlatPiece } from '../../../components/world/FlatPiece';
import {
  colOf,
  creeps,
  layGround,
  nextTo,
  rowOf,
  wayTo,
  type Cell,
  type Ground,
  type Worm,
} from './digging';
import { onButton, useEnd, useStuck } from './go';
import { GainContext } from './Help';
import { YEAR } from './needs';
import { pageOf } from './pages';
import { look, piece, useLoaded } from './pictures';
import { EndCard, Hand, Prompt, Stage, type DeedProps, type Size } from './Stage';

/** Milliseconds for a cell: in a tunnel and through the ground. */
const RUNS = 120;
const DIGS = 260;
const SKY = 0.2;

export const Mole: React.FC<DeedProps & { step: number; first: boolean }> = (props) => {
  const season = seasonOf(YEAR[props.step]!.month);
  const ready = useLoaded(`mole ${season}`, () => [look('mole', season), piece('food-worm')], [
    season,
  ]);
  return (
    <Stage className="touch-none">
      {(size) => ready && <Under {...props} size={size} season={season} />}
    </Stage>
  );
};

const Under: React.FC<DeedProps & { first: boolean; size: Size; season: Season }> = ({
  level,
  first,
  soundEnabled,
  size,
  season,
  onAgain,
  onQuit,
  onHelped,
}) => {
  const [rng] = useState(() => createRng(Math.floor(Math.random() * 2 ** 31)));
  // The ground is laid once; a screen that turns only draws its cells in another size.
  const [ground] = useState<Ground>(() => {
    const cell = Math.max(46, Math.min(size.width / 8, (size.height * (1 - SKY)) / 7));
    return layGround(
      Math.max(7, Math.min(15, Math.floor(size.width / cell))),
      Math.max(5, Math.min(9, Math.floor((size.height * (1 - SKY)) / cell))),
      2 + level * 2,
      rng,
    );
  });
  const top = Math.max(84, size.height * SKY);
  const cell = Math.min(size.width / ground.wide, (size.height - top - 8) / ground.deep);
  const left = (size.width - cell * ground.wide) / 2;
  const at = (one: Cell) => ({
    x: left + (colOf(ground, one) + 0.5) * cell,
    y: top + (rowOf(ground, one) + 0.5) * cell,
  });
  const start = Math.floor(ground.wide / 2);
  const goal = level < 3 ? 6 : 8;
  const [mole, setMole] = useState<Cell>(start);
  const [dug, setDug] = useState<ReadonlySet<Cell>>(() => new Set([start]));
  const [worms, setWorms] = useState<readonly Worm[]>(() => {
    const free = Array.from({ length: ground.wide * ground.deep }, (_, i) => i).filter(
      (one) => rowOf(ground, one) > 1 && !ground.stones.has(one),
    );
    return Array.from({ length: 5 }, (_, key) => ({
      key,
      at: free[Math.floor(rng() * free.length)]!,
    }));
  });
  const [eaten, setEaten] = useState(0);
  const [moved, setMoved] = useState(false);
  const [facesRight, setFacesRight] = useState(false);
  const full = eaten >= goal;
  const stuck = useStuck(eaten, full, 14_000);
  const over = useEnd(full, onHelped, soundEnabled);
  const gain = useContext(GainContext);
  const fallen = worms.filter((one) => dug.has(one.at));

  const now = useRef({ mole, dug, worms, to: null as Cell | null, full });
  useEffect(() => {
    now.current = { ...now.current, mole, dug, worms, full };
  });
  const key = useRef(5);
  // The mole goes a cell at a time towards the finger.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const step = () => {
      const { mole: from, dug: tunnels, to, full: isFull } = now.current;
      let wait = 60;
      if (to !== null && to !== from && !isFull) {
        const next = wayTo(ground, tunnels, from, to)[0];
        if (next !== undefined) {
          wait = tunnels.has(next) ? RUNS : DIGS;
          setMole(next);
          if (colOf(ground, next) !== colOf(ground, from)) setFacesRight(next > from);
          now.current = { ...now.current, mole: next };
          if (!tunnels.has(next)) {
            setDug(new Set([...tunnels, next]));
            now.current = { ...now.current, dug: new Set([...tunnels, next]) };
          }
        }
      }
      timer = setTimeout(step, wait);
    };
    timer = setTimeout(step, 60);
    return () => clearTimeout(timer);
  }, [ground]);
  // Whatever lies where the mole is gets eaten, and another worm comes in from below.
  useEffect(() => {
    const here = worms.filter((one) => one.at === mole);
    if (here.length === 0 || full) return;
    setWorms((all) => [
      ...all.filter((one) => one.at !== mole),
      ...here.map(() => {
        const col = Math.floor(rng() * ground.wide);
        const from = Array.from(
          { length: ground.wide },
          (_, i) => (ground.deep - 1) * ground.wide + ((col + i) % ground.wide),
        ).find((one) => !ground.stones.has(one) && one !== mole);
        return { key: key.current++, at: from ?? (ground.deep - 1) * ground.wide };
      }),
    ]);
    setEaten((all) => Math.min(goal, all + here.length));
    playMoment('right', soundEnabled);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mole, worms]);
  useEffect(() => {
    if (full) return;
    const timer = setInterval(
      () =>
        setWorms((all) =>
          all.map((one) => ({
            ...one,
            at: creeps(one, ground, now.current.dug, now.current.mole, rng),
          })),
        ),
      1050 - level * 60,
    );
    return () => clearInterval(timer);
  }, [full, ground, level, rng]);

  const finger = useRef<number | null>(null);
  const aim = (event: React.PointerEvent<HTMLElement>) => {
    if (onButton(event)) return;
    if (event.type === 'pointerdown') finger.current = event.pointerId;
    if (finger.current !== event.pointerId) return;
    const box = event.currentTarget.getBoundingClientRect();
    const col = Math.floor((event.clientX - box.left - left) / cell);
    const row = Math.floor((event.clientY - box.top - top) / cell);
    if (col < 0 || row < 0 || col >= ground.wide || row >= ground.deep) return;
    const to = row * ground.wide + col;
    if (ground.stones.has(to)) return;
    if (!moved) playSound('leaves', soundEnabled);
    setMoved(true);
    now.current.to = to;
  };
  const leave = (event: React.PointerEvent) => {
    if (finger.current === event.pointerId) finger.current = null;
  };

  // The tunnels as one drawing: a round place for each cell, joined with those beside it.
  const tunnels = useMemo(
    () =>
      [...dug].flatMap((one) =>
        nextTo(ground, one)
          .filter((other) => other > one && dug.has(other))
          .map((other) => [one, other] as const),
      ),
    [dug, ground],
  );
  const { x, y } = at(mole);
  const nearest = fallen[0] ?? worms[0];
  return (
    <div
      data-testid="deed-mole"
      data-eaten={eaten}
      className={`deed-soil-deep deed-soil-${season} absolute inset-0 isolate touch-none`}
      onPointerDown={aim}
      onPointerMove={aim}
      onPointerUp={leave}
      onPointerCancel={leave}
    >
      <i aria-hidden className="deed-turf" style={{ height: top }} />
      <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
        <g className="deed-tunnel" style={{ strokeWidth: cell * 0.82 }}>
          {[...dug].map((one) => {
            const p = at(one);
            return <line key={one} x1={p.x} y1={p.y} x2={p.x} y2={p.y} />;
          })}
          {tunnels.map(([a, b]) => {
            const [p, q] = [at(a), at(b)];
            return <line key={`${a} ${b}`} x1={p.x} y1={p.y} x2={q.x} y2={q.y} />;
          })}
        </g>
      </svg>
      {[...ground.stones].map((one) => {
        const p = at(one);
        return (
          <i
            key={one}
            aria-hidden
            className="deed-stone"
            style={{
              left: p.x - cell * 0.42,
              top: p.y - cell * 0.34,
              width: cell * 0.84,
              height: cell * 0.68,
              rotate: `${(one * 37) % 40}deg`,
            }}
          />
        );
      })}
      {worms.map((one) => {
        const p = at(one.at);
        const isFallen = dug.has(one.at);
        return (
          <span
            key={one.key}
            data-testid="deed-worm"
            data-cell={`${p.x},${p.y}`}
            data-fallen={isFallen}
            className="absolute left-0 top-0"
            style={{
              transform: `translate(${p.x}px, ${p.y}px)`,
              transition: 'transform 0.6s ease-in-out',
              zIndex: 20,
            }}
          >
            <span className={isFallen ? 'deed-wriggles block' : 'block'}>
              <FlatPiece {...piece('food-worm')} x={0} y={cell * 0.14} size={cell / 74} />
            </span>
            {stuck && one === nearest && <i aria-hidden className="deed-call" />}
          </span>
        );
      })}
      <span
        className="absolute left-0 top-0"
        style={{
          transform: `translate(${x}px, ${y}px)`,
          transition: `transform ${DIGS}ms linear`,
          zIndex: 30,
        }}
      >
        <span className="block" style={{ scale: facesRight ? '-1 1' : undefined }}>
          <FlatPiece
            {...look('mole', season)}
            x={0}
            y={cell * 0.46}
            size={cell / 50}
            act={full ? 'sing' : 'idle'}
          />
        </span>
      </span>
      {first && !moved && (
        <Hand from={{ x, y }} to={{ x: x + cell * 1.4, y: y + cell * 2.4 }} z={4000} />
      )}
      <div className="deed-plates deed-plates-top" style={{ zIndex: 3200, top: top - 46 }}>
        {Array.from({ length: goal }, (_, i) => (
          <span key={i} className={i < eaten ? 'on' : ''}>
            {i < eaten && <FlatPiece {...piece('food-worm')} x={17} y={21} size={0.5} />}
          </span>
        ))}
      </div>
      <div className="absolute inset-x-0 top-0" style={{ zIndex: 4200 }}>
        <Prompt
          say={
            full
              ? 'Kõht on täis!'
              : fallen.length > 0
                ? 'Uss kukkus käiku! Vii mutt ussi juurde.'
                : eaten === 0
                  ? 'Vea sõrmega mööda mulda ja mutt kaevab käigu.'
                  : 'Kaeva käike, kuhu ussid kukuvad.'
          }
          onQuit={onQuit}
        />
      </div>
      {over && (
        <EndCard
          title="Kõht on täis!"
          season={season}
          who={[]}
          text={gain ? undefined : pageOf('mole').food.says}
          onAgain={onAgain}
          onQuit={onQuit}
        />
      )}
    </div>
  );
};
