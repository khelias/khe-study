/** Draft: the bear eats honey while the bees are calm, and lets go before they fly out. */
import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { playMoment, playSound } from '../../../engine/audio';
import { seasonOf, type Season } from '../../../engine/ownForest';
import { FlatPiece } from '../../../components/world/FlatPiece';
import { onGround } from '../layout';
import { onButton, useEnd, useSaid } from './go';
import { GainContext } from './Help';
import { YEAR } from './needs';
import { pageOf } from './pages';
import { look, piece, useLoaded } from './pictures';
import { EndCard, Ground, Hand, Prompt, Stage, type DeedProps, type Size } from './Stage';
import { layNear } from './things';

type Mood = 'calm' | 'hums' | 'angry';
/** Shares of the full belly a second, and what is lost to the bees. */
const LICKS = 0.13;
const LOST = 0.12;
const EDGE = [
  ['birches', 0.08],
  ['aspens', 0.4],
  ['spruce', 0.94],
] as const;

export const Honey: React.FC<DeedProps & { step: number; first: boolean }> = (props) => {
  const season = seasonOf(YEAR[props.step]!.month);
  const ready = useLoaded(
    `honey ${season}`,
    () => [look('bear', season), piece('hive'), piece('bee'), piece('food-honey')],
    [season],
  );
  return (
    <Stage className="touch-none">
      {(size) => ready && <Hive {...props} size={size} season={season} />}
    </Stage>
  );
};

const Hive: React.FC<DeedProps & { step: number; first: boolean; size: Size; season: Season }> = ({
  step,
  level,
  first,
  soundEnabled,
  size,
  season,
  onAgain,
  onQuit,
  onHelped,
}) => {
  const layout = useMemo(() => layNear(size), [size]);
  const { unit } = layout;
  const [eaten, setEaten] = useState(0);
  const [mood, setMood] = useState<Mood>('calm');
  const [holds, setHolds] = useState(false);
  const [stung, setStung] = useState(false);
  const [said, setSaid] = useSaid<'stung'>(3600);
  const [begun, setBegun] = useState(false);
  const full = eaten >= 1;
  const over = useEnd(full, onHelped, soundEnabled);
  const gain = useContext(GainContext);

  // Calm for a while, then a warning, and then they are out. At first they wait for the child.
  useEffect(() => {
    if (full || !begun) return;
    const lasts =
      mood === 'calm'
        ? 2300 + Math.random() * 2600 - level * 120
        : mood === 'hums'
          ? Math.max(650, 1350 - level * 120)
          : 1900;
    const timer = setTimeout(() => {
      const next: Mood = mood === 'calm' ? 'hums' : mood === 'hums' ? 'angry' : 'calm';
      setMood(next);
      if (next === 'hums') playSound('whistle', soundEnabled);
    }, lasts);
    return () => clearTimeout(timer);
  }, [mood, full, begun, level, soundEnabled]);

  const finger = useRef<number | null>(null);
  const eats = holds && !stung && !full;
  useEffect(() => {
    if (!eats) return;
    if (mood === 'angry') {
      const timer = setTimeout(() => {
        finger.current = null;
        setHolds(false);
        setStung(true);
        setSaid('stung');
        setEaten((all) => Math.max(0, all - LOST));
        playMoment('wrong', soundEnabled);
      }, 120);
      return () => clearTimeout(timer);
    }
    const timer = setInterval(() => setEaten((all) => Math.min(1, all + LICKS / 10)), 100);
    return () => clearInterval(timer);
  }, [eats, mood, soundEnabled, setSaid]);
  useEffect(() => {
    if (!stung) return;
    const timer = setTimeout(() => setStung(false), 1200);
    return () => clearTimeout(timer);
  }, [stung]);

  const hold = (event: React.PointerEvent<HTMLElement>) => {
    if (full || stung || finger.current !== null || onButton(event)) return;
    finger.current = event.pointerId;
    event.currentTarget.setPointerCapture(event.pointerId);
    setHolds(true);
    setBegun(true);
    playSound('tap', soundEnabled);
  };
  const letGo = (event: React.PointerEvent<HTMLElement>) => {
    if (finger.current !== event.pointerId) return;
    finger.current = null;
    setHolds(false);
  };

  const box = onGround(layout, [size.width < 500 ? 0.69 : 0.6, 0.56]);
  const big = Math.min(2 * unit, size.height / 330, size.width / 270);
  const bear = {
    x: box.x - (eats ? 92 : 128) * big,
    y: box.y + 12 * big,
  };
  const angry = mood === 'angry';
  const bees = angry ? 9 : mood === 'hums' ? 6 : 3;
  return (
    <div
      data-testid="deed-honey"
      data-mood={mood}
      data-eaten={eaten.toFixed(2)}
      className="absolute inset-0 isolate touch-none"
      onPointerDown={hold}
      onPointerUp={letGo}
      onPointerCancel={letGo}
    >
      <Ground
        layout={layout}
        season={season}
        things={EDGE.map(([thing, across]) => ({ thing, ...onGround(layout, [across, -0.04]) }))}
      />
      <span
        className={`absolute ${mood === 'hums' ? 'deed-hums' : ''}`}
        style={{ left: box.x, top: box.y, zIndex: 3000 }}
      >
        <FlatPiece {...piece('hive')} x={0} y={0} size={big} />
      </span>
      <span
        className={`absolute left-0 top-0 ${stung ? 'deed-no' : ''}`}
        style={{ zIndex: 3010, left: bear.x, top: bear.y, transition: 'left 0.25s ease-out' }}
      >
        <span className={`block ${eats ? 'deed-licks' : ''}`}>
          <FlatPiece
            {...look('bear', season)}
            x={0}
            y={0}
            size={1.25 * big}
            act={eats || full ? 'sing' : 'idle'}
          />
        </span>
        {eats && (
          <span className="absolute" style={{ left: 26 * big, top: -46 * big }}>
            <FlatPiece {...piece('food-honey')} x={0} y={0} size={0.62 * big} />
          </span>
        )}
      </span>
      {Array.from({ length: bees }, (_, i) => (
        <span
          key={i}
          aria-hidden
          className={`deed-bee ${angry ? 'deed-bee-angry' : ''}`}
          style={
            {
              left: angry ? (box.x + bear.x) / 2 : box.x,
              top: box.y - 92 * big,
              zIndex: 3100,
              '--far': `${(angry ? 70 + (i % 3) * 26 : 40 + i * 14) * big}px`,
              '--begin': `${i * 47}deg`,
              animationDuration: `${angry ? 0.75 + (i % 3) * 0.12 : 3.4 + i * 0.5}s`,
              animationDelay: `${-i * 0.31}s`,
            } as React.CSSProperties
          }
        >
          <FlatPiece {...piece('bee')} x={0} y={0} size={(angry ? 0.62 : 0.42) * big} />
        </span>
      ))}
      {YEAR[step]!.dark && <div aria-hidden className="forest-night deed-moonlit" />}
      {first && !begun && <Hand from={{ x: box.x, y: box.y - 40 * big }} z={4000} />}
      <div className="deed-pot" data-testid="deed-pot" style={{ zIndex: 3200 }}>
        <FlatPiece {...piece('food-honey')} x={24} y={36} size={0.72} />
        <i>
          <u style={{ width: `${eaten * 100}%` }} />
        </i>
      </div>
      <div className="absolute inset-x-0 top-0" style={{ zIndex: 4200 }}>
        <Prompt
          say={
            full
              ? 'Kõht on mett täis!'
              : said
                ? 'Ai! Mesilased said vihaseks.'
                : mood === 'hums'
                  ? 'Mesilased sumisevad! Lase lahti!'
                  : angry
                    ? 'Oota, kuni nad rahunevad.'
                    : 'Mesilased on rahulikud. Söö mett!'
          }
          more={!begun ? 'Hoia sõrme taru peal. Lase lahti, kui mesilased sumisevad.' : undefined}
          onQuit={onQuit}
        />
      </div>
      {over && (
        <EndCard
          title="Kõht on mett täis!"
          season={season}
          who={[]}
          text={gain ? undefined : pageOf('bear').food.says}
          onAgain={onAgain}
          onQuit={onQuit}
        />
      )}
    </div>
  );
};
