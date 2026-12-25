/** Draft: the flying squirrel goes home from tree to tree: held it climbs, and let go it glides. */
import React, { useContext, useEffect, useRef, useState } from 'react';
import { playMoment, playSound } from '../../../engine/audio';
import { createRng } from '../../../engine/rng';
import { seasonOf, type Season } from '../../../engine/ownForest';
import { Clearing } from '../../../components/oak/Clearing';
import { FlatPiece } from '../../../components/world/FlatPiece';
import { clearingUrl, thingDrawing } from '../pictures';
import { onButton, useEnd, useLater, useSaid, useStuck } from './go';
import { APART, climbed, dealGlides, isRight, landsAt, LOWEST, type Glide as Leg } from './gliding';
import { GainContext } from './Help';
import { YEAR } from './needs';
import { pageOf } from './pages';
import { look, piece, useLoaded } from './pictures';
import { EndCard, Hand, Prompt, Stage, type DeedProps, type Size } from './Stage';
import { layNear } from './things';

const FLIES = 900;
/** Shares of the tree's height a second. */
const CLIMBS = 0.34;
/** The old tree is drawn this many units tall. */
const TREE = 226;

export const Glide: React.FC<DeedProps & { step: number; first: boolean }> = (props) => {
  const season = seasonOf(YEAR[props.step]!.month);
  const [legs] = useState(() =>
    dealGlides(props.level, createRng(Math.floor(Math.random() * 2 ** 31))),
  );
  const ready = useLoaded(
    `glide ${season}`,
    () => [
      look('flying-squirrel', season),
      piece('glider'),
      thingDrawing('oldtree-hollow', season),
    ],
    [season],
  );
  return (
    <Stage className="touch-none">
      {(size) => ready && <Trees {...props} size={size} season={season} legs={legs} />}
    </Stage>
  );
};

const Trees: React.FC<
  DeedProps & { first: boolean; size: Size; season: Season; legs: readonly Leg[] }
> = ({ level, first, soundEnabled, size, season, legs, onAgain, onQuit, onHelped }) => {
  const layout = layNear(size);
  const foot = size.height * 0.9;
  const tall = foot - Math.max(96, size.height * 0.2);
  const unit = tall / TREE;
  const apart = Math.min(tall * APART * 1.35, size.width * 0.62);
  const [leg, setLeg] = useState(0);
  const [at, setAt] = useState(LOWEST);
  /** On its way: from which height, and where it comes down. */
  const [air, setAir] = useState<{ from: number; to: number; right: boolean } | null>(null);
  const [climbs, setClimbs] = useState(false);
  const [said, setSaid] = useSaid<'low' | 'high'>(4200);
  const [misses, setMisses] = useState(0);
  const home = leg >= legs.length;
  const stuck = useStuck(`${leg} ${misses}`, home, 12_000);
  const over = useEnd(home, onHelped, soundEnabled);
  const gain = useContext(GainContext);
  const dealt = legs[leg];
  // Every miss makes the next try a little easier.
  const glide = dealt && { ...dealt, near: Math.min(0.15, dealt.near + misses * 0.015) };
  const later = useLater();
  const up = useRef(true);
  const now = useRef(at);

  useEffect(() => {
    if (!climbs) return;
    let frame = 0;
    let last = performance.now();
    const tick = (t: number) => {
      const next = climbed(now.current, up.current, (Math.min(60, t - last) / 1000) * CLIMBS);
      last = t;
      up.current = next.up;
      now.current = next.at;
      setAt(next.at);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [climbs]);

  const finger = useRef<number | null>(null);
  const hold = (event: React.PointerEvent<HTMLElement>) => {
    if (air || home || finger.current !== null || onButton(event)) return;
    finger.current = event.pointerId;
    event.currentTarget.setPointerCapture(event.pointerId);
    up.current = true;
    setClimbs(true);
    setSaid(null);
    playSound('tap', soundEnabled);
  };
  const letGo = (event: React.PointerEvent<HTMLElement>) => {
    if (finger.current !== event.pointerId) return;
    finger.current = null;
    setClimbs(false);
    if (!glide || event.type === 'pointercancel') return;
    const from = now.current;
    const right = isRight(from, glide);
    const to = Math.max(0, landsAt(from, glide));
    setAir({ from, to, right });
    playSound('leaves', soundEnabled);
    later(() => {
      setAir(null);
      up.current = true;
      if (right) {
        now.current = glide.at;
        setAt(glide.at);
        setLeg((one) => one + 1);
        setMisses(0);
        playMoment('right', soundEnabled, 0.1);
        return;
      }
      now.current = LOWEST;
      setAt(LOWEST);
      setSaid(to < glide.at ? 'low' : 'high');
      setMisses((one) => one + 1);
      playMoment('wrong', soundEnabled);
    }, FLIES + 160);
  };

  const left = size.width / 2 - apart / 2;
  const heightOf = (share: number) => foot - share * tall;
  const treeAt = (i: number) => i * apart;
  // Where it would land from here: all of the way at first, later only its beginning.
  const told = level < 3 || stuck || misses > 1 ? 1 : level < 5 ? 0.45 : 0;
  const line = glide && !air && (
    <g className="deed-line">
      {Array.from({ length: 11 }, (_, i) => (i + 1) / 12)
        .filter((share) => share <= told)
        .map((share) => (
          <circle
            key={share}
            cx={treeAt(leg) + apart * share}
            cy={heightOf(at + (landsAt(at, glide) - at) * share)}
            r={4}
          />
        ))}
    </g>
  );
  const shownAt = air ? air.to : at;
  const x = treeAt(leg) + (air ? apart : 0);
  return (
    <div
      data-testid="deed-glide"
      data-leg={leg}
      data-at={at.toFixed(3)}
      data-from={glide ? (glide.at + glide.wind).toFixed(3) : ''}
      className="absolute inset-0 isolate touch-none"
      onPointerDown={hold}
      onPointerUp={letGo}
      onPointerCancel={letGo}
    >
      <Clearing url={clearingUrl(season)} {...layout.clearing} />
      <div aria-hidden className="forest-night deed-moonlit" />
      <div
        className="absolute inset-0"
        style={{
          zIndex: 3650,
          transform: `translateX(${left - treeAt(Math.min(leg, legs.length - 1))}px)`,
          transition: 'transform 0.7s ease-in-out',
        }}
      >
        {Array.from({ length: legs.length + 1 }, (_, i) => (
          <FlatPiece
            key={i}
            {...thingDrawing(i === legs.length ? 'oldtree-hollow' : 'oldtree', season)}
            x={treeAt(i)}
            y={foot}
            size={unit}
          />
        ))}
        {glide && (
          <i
            aria-hidden
            data-testid="deed-ring"
            className="deed-ring"
            style={{
              left: treeAt(leg + 1),
              top: heightOf(glide.at),
              width: 54 * unit,
              height: Math.max(40, glide.near * 2 * tall),
            }}
          />
        )}
        <svg
          className="pointer-events-none absolute left-0 top-0 overflow-visible"
          width="1"
          height="1"
        >
          {line}
        </svg>
        <span
          className="absolute left-0 top-0"
          style={{
            transform: `translate(${x}px, ${heightOf(shownAt)}px)`,
            transition: air ? `transform ${FLIES}ms ease-in` : undefined,
          }}
        >
          {air ? (
            <FlatPiece
              {...piece('glider')}
              x={0}
              y={16 * unit}
              size={0.62 * unit}
              style={{ rotate: '14deg' }}
            />
          ) : (
            <span className={`block ${climbs ? 'deed-climbs' : ''}`}>
              <FlatPiece
                {...look('flying-squirrel', season)}
                x={0}
                y={14 * unit}
                size={0.52 * unit}
                act={home ? 'sing' : 'idle'}
              />
            </span>
          )}
        </span>
      </div>
      {glide && glide.wind !== 0 && (
        <div aria-hidden className={`deed-wind ${glide.wind > 0 ? 'deed-wind-against' : ''}`}>
          <i />
          <i />
          <i />
        </div>
      )}
      {first && leg === 0 && !climbs && !air && (
        <Hand
          from={{ x: left + 26, y: heightOf(at) }}
          to={{ x: left + 26, y: heightOf(at + 0.3) }}
          z={4000}
        />
      )}
      <div className="deed-foot">
        <span className="ui-card deed-asks-riddle">
          <span className="deed-dots" role="img" aria-label={`${leg} / ${legs.length}`}>
            {legs.map((_, i) => (
              <i key={i} className={i < leg ? 'on' : ''} />
            ))}
          </span>
        </span>
      </div>
      <div className="absolute inset-x-0 top-0" style={{ zIndex: 4200 }}>
        <Prompt
          say={
            home
              ? 'Lendorav on kodus!'
              : said === 'low'
                ? 'Liiga madalale! Roni kõrgemale.'
                : said === 'high'
                  ? 'Liiga kõrgele! Hüppa madalamalt.'
                  : 'Vii lendorav puult puule koju.'
          }
          more={
            leg === 0 && !said
              ? 'Hoia sõrme ekraanil, siis ta ronib. Võta sõrm ära, siis ta liugleb.'
              : glide && glide.wind !== 0 && !said
                ? glide.wind > 0
                  ? 'Vastutuul surub ta allapoole.'
                  : 'Taganttuul kannab teda kaugemale.'
                : undefined
          }
          onQuit={onQuit}
        />
      </div>
      {over && (
        <EndCard
          title="Lendorav on kodus!"
          season={season}
          who={[]}
          text={gain ? undefined : pageOf('flying-squirrel').home.says}
          onAgain={onAgain}
          onQuit={onQuit}
        />
      )}
    </div>
  );
};
