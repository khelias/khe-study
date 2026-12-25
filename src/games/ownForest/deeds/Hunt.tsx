/** Draft: the fox hears a mouse under the snow or in the grass, and leaps to where it is running. */
import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { playMoment, playSound } from '../../../engine/audio';
import { seasonOf, type Season } from '../../../engine/ownForest';
import { FlatPiece } from '../../../components/world/FlatPiece';
import { useMediaQuery } from '../../../hooks/useMediaQuery';
import { clamp } from '../../../utils/clamp';
import { onGround } from '../layout';
import { callOut } from '../useOwnForest';
import { onButton, useEnd, useLater, useSaid, useStuck } from './go';
import { GainContext } from './Help';
import { YEAR } from './needs';
import { pageOf } from './pages';
import { look, piece, useLoaded } from './pictures';
import { EndCard, Ground, Hand, Prompt, Stage, type DeedProps, type Size } from './Stage';
import { layNear } from './things';

/** Milliseconds a leap takes; the mouse runs on meanwhile. */
const LEAPS = 620;
const SQUEAKS = 1150;
const EDGE = [
  ['spruce', 0.06],
  ['birches', 0.3],
  ['oldtree', 0.66],
  ['aspens', 0.95],
] as const;

export const Hunt: React.FC<DeedProps & { step: number; first: boolean }> = (props) => {
  const season = seasonOf(YEAR[props.step]!.month);
  const ready = useLoaded(
    `hunt ${season}`,
    () => [
      look('fox', season, 'left'),
      look('fox', season, 'right'),
      look('mouse', season),
      piece('food-grass'),
    ],
    [season],
  );
  return (
    <Stage className="touch-none">
      {(size) => ready && <Meadow {...props} size={size} season={season} />}
    </Stage>
  );
};

type Spot = readonly [across: number, down: number];
const anywhere = (): Spot => [0.12 + Math.random() * 0.76, 0.22 + Math.random() * 0.68];
const far = (a: Spot, b: Spot) => Math.hypot(a[0] - b[0], (a[1] - b[1]) * 0.8);
const onward = (from: Spot): Spot => {
  for (let i = 0; i < 20; i += 1) {
    const to = anywhere();
    if (far(from, to) > 0.35) return to;
  }
  return [1 - from[0], from[1]];
};

const Meadow: React.FC<
  DeedProps & { step: number; first: boolean; size: Size; season: Season }
> = ({ step, level, first, soundEnabled, size, season, onAgain, onQuit, onHelped }) => {
  const layout = useMemo(() => layNear(size), [size]);
  const { unit, ground } = layout;
  const goal = level < 3 ? 4 : 5;
  const [caught, setCaught] = useState(0);
  const [fox, setFox] = useState<{ at: Spot; left: boolean; leaps: number }>({
    at: [0.5, 0.86],
    left: false,
    leaps: 0,
  });
  const [flying, setFlying] = useState(false);
  const [held, setHeld] = useState(false);
  const [rings, setRings] = useState<readonly { key: number; at: Spot }[]>([]);
  const [said, setSaid] = useSaid<'missed'>(4200);
  const full = caught >= goal;
  const stuck = useStuck(caught, full, 12_000);
  const over = useEnd(full, onHelped, soundEnabled);
  const gain = useContext(GainContext);
  const winter = season === 'winter';
  const later = useLater();
  const calm = useMediaQuery('(prefers-reduced-motion: reduce)');

  /** The mouse, moved frame by frame without drawing the screen anew. */
  const mouse = useRef<{ at: Spot; to: Spot }>({ at: [0.24, 0.42], to: [0.7, 0.5] });
  const bump = useRef<HTMLSpanElement>(null);
  const still = useRef(false);
  useEffect(() => {
    still.current = held || full;
  }, [held, full]);
  const speed = (first && caught === 0 ? 0.05 : 0.085 + level * 0.018) * (stuck ? 0.5 : 1);
  useEffect(() => {
    let frame = 0;
    let last = performance.now();
    let since = SQUEAKS;
    let key = Math.floor(last);
    const tick = (now: number) => {
      const dt = Math.min(60, now - last);
      last = now;
      if (!still.current) {
        const { at, to } = mouse.current;
        const way = Math.hypot(to[0] - at[0], to[1] - at[1]);
        const go = (speed * dt) / 1000;
        mouse.current =
          way <= go
            ? { at: to, to: onward(to) }
            : {
                at: [at[0] + ((to[0] - at[0]) / way) * go, at[1] + ((to[1] - at[1]) / way) * go],
                to,
              };
        since += dt;
        if (since > SQUEAKS + (level > 4 ? 500 : 0)) {
          since = 0;
          key += 1;
          const ring = { key, at: mouse.current.at };
          setRings((all) => [...all.slice(-2), ring]);
        }
      }
      const { x, y } = onGround(layout, mouse.current.at);
      if (bump.current) bump.current.style.transform = `translate(${x}px, ${y}px)`;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [layout, speed, level]);

  const reach = Math.max(44, 56 * unit);
  const leap = (event: React.PointerEvent<HTMLElement>) => {
    if (flying || held || full || onButton(event)) return;
    const box = event.currentTarget.getBoundingClientRect();
    const [x, y] = [event.clientX - box.left, event.clientY - box.top];
    if (y < ground.top - 20) return;
    const to: Spot = [
      clamp((x - ground.left) / ground.width, 0.04, 0.96),
      clamp((y - ground.top) / ground.height, 0, 0.98),
    ];
    setFox((now) => ({ at: to, left: to[0] < now.at[0], leaps: now.leaps + 1 }));
    setFlying(true);
    playSound('hop', soundEnabled);
    later(() => {
      setFlying(false);
      const [a, b] = [onGround(layout, to), onGround(layout, mouse.current.at)];
      if (Math.hypot(a.x - b.x, a.y - b.y) <= reach) {
        setHeld(true);
        setSaid(null);
        setCaught((now) => now + 1);
        callOut('fox', soundEnabled);
        playMoment('right', soundEnabled, 0.15);
        later(() => {
          mouse.current = { at: onward(to), to: anywhere() };
          setHeld(false);
        }, 1300);
      } else {
        setSaid('missed');
        playSound(winter ? 'puff' : 'leaves', soundEnabled);
        mouse.current = { ...mouse.current, to: onward(to) };
      }
    }, LEAPS);
  };

  const spot = onGround(layout, fox.at);
  const own = 1.05 * unit * spot.scale;
  // What shows where it runs: always at first, later only its squeaks.
  const seen = level < 3 || stuck ? 1 : level < 5 || calm ? 0.45 : 0;
  const { dark } = YEAR[step]!;
  return (
    <div
      data-testid="deed-hunt"
      data-caught={caught}
      data-flying={flying || held}
      className="absolute inset-0 isolate touch-none"
      onPointerDown={leap}
    >
      <Ground
        layout={layout}
        season={season}
        things={EDGE.map(([thing, across]) => ({ thing, ...onGround(layout, [across, -0.04]) }))}
      />
      {rings.map(({ key, at }) => {
        const { x, y } = onGround(layout, at);
        return <i key={key} aria-hidden className="deed-squeak" style={{ left: x, top: y }} />;
      })}
      <span
        ref={bump}
        data-testid="deed-mouse"
        className="absolute left-0 top-0"
        style={{ zIndex: 20, opacity: held ? 0 : seen }}
      >
        {winter ? (
          <i className="deed-bulge" style={{ width: 74 * unit, height: 40 * unit }} />
        ) : (
          <span className="deed-rustles block">
            <FlatPiece {...piece('food-grass')} x={0} y={8 * unit} size={0.95 * unit} />
          </span>
        )}
      </span>
      <span
        className="absolute left-0 top-0"
        style={{
          transform: `translate(${spot.x}px, ${spot.y}px)`,
          transition: flying ? `transform ${LEAPS}ms linear` : undefined,
          zIndex: 3000,
        }}
      >
        <span
          key={fox.leaps}
          className={`block ${fox.leaps > 0 ? 'deed-pounces' : ''}`}
          style={
            { '--up': `${-96 * unit}px`, animationDuration: `${LEAPS}ms` } as React.CSSProperties
          }
        >
          <FlatPiece
            {...look('fox', season, fox.left ? 'left' : 'right')}
            x={0}
            y={0}
            size={own}
            act={held ? 'sing' : 'idle'}
          />
        </span>
        {held && (
          <span className="deed-pops absolute" style={{ left: 44 * own, top: 6 * own }}>
            <FlatPiece {...look('mouse', season)} x={0} y={0} size={0.7 * unit} />
          </span>
        )}
      </span>
      {dark && <div aria-hidden className="forest-night deed-moonlit" />}
      {first && fox.leaps === 0 && <Follow mouse={mouse} layout={layout} />}
      <div className="deed-plates" style={{ zIndex: 3200 }}>
        {Array.from({ length: goal }, (_, i) => (
          <span key={i} className={i < caught ? 'on' : ''}>
            {i < caught && (
              <FlatPiece {...look('mouse', season)} x={17} y={31} size={0.45} act="stand" />
            )}
          </span>
        ))}
      </div>
      <div className="absolute inset-x-0 top-0" style={{ zIndex: 4200 }}>
        <Prompt
          say={
            full
              ? 'Kõht on täis!'
              : held
                ? 'Käes!'
                : said
                  ? 'Hiir jooksis eest ära!'
                  : winter
                    ? 'Rebane kuuleb hiirt lume all.'
                    : 'Rebane kuuleb hiirt rohus.'
          }
          more={
            full || held
              ? undefined
              : said
                ? 'Hüppa sinna, kuhu hiir jookseb.'
                : caught === 0
                  ? 'Puuduta kohta, kuhu rebane peab hüppama.'
                  : undefined
          }
          onQuit={onQuit}
        />
      </div>
      {over && (
        <EndCard
          title="Kõht on täis!"
          season={season}
          who={[]}
          text={gain ? undefined : pageOf('fox').food.says}
          onAgain={onAgain}
          onQuit={onQuit}
        />
      )}
    </div>
  );
};

/** The hand that goes along with the mouse. */
const Follow: React.FC<{
  mouse: React.RefObject<{ at: Spot; to: Spot }>;
  layout: ReturnType<typeof layNear>;
}> = ({ mouse, layout }) => {
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);
  useEffect(() => {
    const read = () => setAt(onGround(layout, mouse.current.at));
    const timer = setInterval(read, 120);
    return () => clearInterval(timer);
  }, [mouse, layout]);
  return at && <Hand from={at} z={4000} />;
};
