/** Draft: the beaver's dam. Water rises behind it while the child stops its leaks with mud and logs. */
import React, { useEffect, useRef, useState } from 'react';
import { FlatPiece } from '../../../components/world/FlatPiece';
import { isLow } from '../../../components/world/fit';
import { clearingFrom } from '../../../components/oak/layout';
import { useDrag } from '../../../components/oak/useDrag';
import { playMoment, playSound } from '../../../engine/audio';
import { createRng } from '../../../engine/rng';
import {
  flow,
  gnaw,
  isHeld,
  markOf,
  MOST_LOGS,
  PLACES,
  plug,
  startDam,
  type Dam,
  type Stuff,
} from './dam';
import { look, piece, useLoaded, type DeedPiece } from './pictures';
import { EndCard, Ground, Hand, Prompt, Stage, Walker, type DeedProps, type Size } from './Stage';

const TICK = 0.1;
const REACH = 74;
const PIECES: readonly DeedPiece[] = [
  'lake-0',
  'lake-1',
  'lake-2',
  'lake-3',
  'bed',
  'lodge-dry',
  'lodge-wet',
  'bank-left',
  'bank-right',
  'dam-1',
  'dam-2',
  'dam-3',
  'mud',
  'log-1',
  'log-2',
  'tree-2-0',
  'tree-2-1',
  'tree-2-2',
  'stump-cut',
];
/** How high each dam is, in units, and how high in it the leaks spring. */
const HIGH = [38, 66, 94];

export const Beaver: React.FC<DeedProps & { onHeld: () => void }> = (props) => {
  const ready = useLoaded(
    'beaver',
    () => [
      ...PIECES.map(piece),
      look('beaver', 'autumn'),
      look('wolf', 'autumn'),
      look('wolf', 'autumn', 'left'),
      look('wolf', 'autumn', 'right'),
    ],
    ['autumn'],
  );
  return <Stage>{(size) => ready && <Stream {...props} size={size} />}</Stage>;
};

const Stream: React.FC<DeedProps & { size: Size; onHeld: () => void }> = ({
  level,
  soundEnabled,
  size,
  onAgain,
  onQuit,
  onHeld,
  onHelped,
}) => {
  const [rng] = useState(() => createRng(Math.floor(Math.random() * 2 ** 31)));
  const [dam, setDam] = useState<Dam>(() => startDam(level, rng));
  const [chosen, setChosen] = useState<Stuff | null>(null);
  /** The first leak is stopped, so the hand goes. */
  const [knows, setKnows] = useState(false);
  const [said, setSaid] = useState<'mud' | 'log' | null>(null);
  const [falls, setFalls] = useState(0);
  const [bit, setBit] = useState(0);
  const [end, setEnd] = useState<'no' | 'wolf' | 'leaves' | 'card'>('no');
  const box = useRef<HTMLDivElement>(null);
  const held = isHeld(dam);

  useEffect(() => {
    if (held) return;
    const timer = setInterval(() => {
      // Nothing grows worse until the child has found out what to do.
      if (!document.hidden)
        setDam((one) =>
          knows ? flow(one, TICK, level, rng) : { ...one, water: Math.min(14, one.water + 0.25) },
        );
    }, TICK * 1000);
    return () => clearInterval(timer);
  }, [held, knows, level, rng]);

  const mark = markOf(dam.water);
  const wasMark = useRef(mark);
  useEffect(() => {
    if (mark > wasMark.current) playMoment('streak', soundEnabled);
    wasMark.current = mark;
  }, [mark, soundEnabled]);

  // The door is under water: whoever comes by cannot get in.
  useEffect(() => {
    if (!held) return;
    playMoment('levelUp', soundEnabled);
    const timers = [
      setTimeout(() => setEnd('wolf'), 900),
      setTimeout(() => setEnd('leaves'), 5200),
      setTimeout(() => setEnd('card'), 7600),
    ];
    return () => timers.forEach(clearTimeout);
  }, [held, soundEnabled]);

  useEffect(() => {
    if (!held) return;
    onHeld();
    onHelped();
    // Once, when the dam holds.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [held]);

  useEffect(() => {
    if (!said) return;
    const timer = setTimeout(() => setSaid(null), 2600);
    return () => clearTimeout(timer);
  }, [said]);

  const { width, height } = size;
  const low = isLow(size);
  const unit = Math.min(width / 452, (height - (low ? 60 : 96)) / 560);
  const edge = height * (low ? 0.3 : 0.31);
  const foot = edge + 218 * unit;
  const middle = width / 2;
  const top = HIGH[mark]!;
  const lake = held || dam.water >= 80 ? 3 : dam.water >= 45 ? 2 : dam.water >= 12 ? 1 : 0;
  const floor = height - 14;
  const room = floor - foot;
  const stuff = Math.min(unit, room / 178, 1.25);
  const leakAt = (at: number) => ({
    x: middle + (at - (PLACES - 1) / 2) * 64 * unit,
    y: foot - (top * (at % 2 ? 0.44 : 0.7) + 2) * unit,
  });
  const tree = { x: Math.max(width * 0.17, 46 * stuff), y: floor - 6 };
  const pile = { x: width * 0.55, y: floor - 26 * stuff };
  const mud = { x: width - Math.max(width * 0.14, 52), y: floor - 24 * stuff };

  const stop = (id: number, what: Stuff) => {
    const { dam: next, holds } = plug(dam, id, what);
    if (!holds) {
      const { size: big } = dam.leaks.find((leak) => leak.id === id) ?? {};
      playSound('splash', soundEnabled);
      if (what === 'mud' && big && big > 1) setSaid('mud');
      return;
    }
    setDam(next);
    setKnows(true);
    setChosen(null);
    playSound(what === 'mud' ? 'puff' : 'lay', soundEnabled);
    if (next.leaks.length < dam.leaks.length) playMoment('right', soundEnabled, 0.1);
  };
  const nearest = (x: number, y: number) =>
    dam.leaks
      .map((leak) => ({ leak, far: Math.hypot(leakAt(leak.at).x - x, leakAt(leak.at).y - y) }))
      .sort((a, b) => a.far - b.far)[0];
  const dropAt = (from: { x: number; y: number }, what: Stuff) => (dx: number, dy: number) => {
    const near = nearest(from.x + dx, from.y + dy);
    if (near && near.far < Math.max(REACH, 60 * unit)) stop(near.leak.id, what);
    else playSound('take', soundEnabled);
  };
  /** Leaks lie closer than a finger is wide on a small screen, so the nearest one is meant; a key has no place. */
  const tapLeak = (event: React.MouseEvent, id: number) => {
    const from = box.current!.getBoundingClientRect();
    const near =
      event.detail > 0 ? nearest(event.clientX - from.left, event.clientY - from.top) : null;
    stop(near ? near.leak.id : id, chosen ?? 'mud');
  };
  const bite = () => {
    if (held) return;
    if (dam.logs >= MOST_LOGS) {
      setSaid('log');
      return;
    }
    const next = gnaw(dam);
    setDam(next);
    setBit((n) => n + 1);
    playSound(next.logs > dam.logs ? 'lay' : 'nut', soundEnabled);
    if (next.logs > dam.logs) setFalls((n) => n + 1);
  };
  const first = dam.leaks[0];

  return (
    <div
      ref={box}
      data-testid="deed-dam"
      data-water={Math.round(dam.water)}
      className="absolute inset-0 isolate touch-none"
    >
      <Ground layout={{ clearing: clearingFrom(size, edge), unit }} season="autumn" things={[]} />
      {([0, 1, 2, 3] as const).map((n) => (
        <FlatPiece
          key={n}
          {...piece(`lake-${n}`)}
          x={middle}
          y={foot - top * 0.86 * unit}
          size={unit}
          className={`deed-lake ${n === lake ? '' : 'opacity-0'}`}
        />
      ))}
      <FlatPiece
        {...piece(lake === 3 ? 'lodge-wet' : 'lodge-dry')}
        x={middle + 96 * unit}
        y={foot - 128 * unit}
        size={unit * 0.92}
      />
      <Walker
        id="beaver"
        season="autumn"
        x={middle + (held ? 28 : -6) * unit}
        y={foot - (lake > 1 ? 118 : 104) * unit}
        size={unit * 0.62}
        z={5}
        act={held ? 'sing' : 'idle'}
      />
      {held && (
        <Walker
          id="wolf"
          season="autumn"
          x={end === 'wolf' ? middle - 150 * unit : -120 * unit}
          y={foot - 172 * unit}
          size={unit * 0.8}
          z={4}
          pace={110}
        />
      )}
      <FlatPiece
        {...piece('bed')}
        x={middle}
        y={foot - 4 * unit}
        size={unit * 1.15}
        style={{ zIndex: 6 }}
        className="deed-stream"
      />
      <FlatPiece
        {...piece('bank-left')}
        x={middle - 196 * unit}
        y={foot + 4 * unit}
        size={unit}
        style={{ zIndex: 7 }}
      />
      <FlatPiece
        {...piece('bank-right')}
        x={middle + 196 * unit}
        y={foot + 4 * unit}
        size={unit}
        style={{ zIndex: 7 }}
      />
      <FlatPiece
        key={`dam ${mark}`}
        {...piece(`dam-${(mark + 1) as 1 | 2 | 3}`)}
        x={middle}
        y={foot}
        size={unit}
        className="deed-rises"
        style={{ zIndex: 8 }}
      />
      {!held &&
        dam.leaks.map((leak) => {
          const { x, y } = leakAt(leak.at);
          const wide = [0, 9, 20, 34][leak.size]! * unit;
          const fall = foot - y + 12 * unit;
          return (
            <React.Fragment key={leak.id}>
              <span
                aria-hidden
                className={`deed-jet deed-jet-${leak.size}`}
                style={{ left: x - wide / 2, top: y, width: wide, height: fall, zIndex: 9 }}
              />
              <span
                aria-hidden
                className="deed-splash"
                style={{
                  left: x - wide,
                  top: y + fall - 5 * unit,
                  width: wide * 2,
                  height: 12 * unit,
                  zIndex: 9,
                }}
              />
              <button
                type="button"
                data-testid="deed-leak"
                data-size={leak.size}
                aria-label={leak.size === 1 ? 'Väike leke' : 'Suur leke'}
                className="absolute rounded-full"
                style={{ left: x - 30, top: y - 26, width: 60, height: 60, zIndex: 11 }}
                onClick={(event) => tapLeak(event, leak.id)}
              />
            </React.Fragment>
          );
        })}
      <span
        aria-hidden
        className="deed-gauge"
        style={{
          left: 14,
          top: edge - 6,
          height: Math.max(90, foot - edge - 40 * unit),
          zIndex: 12,
        }}
      >
        <i style={{ height: `${dam.water}%` }} />
        <b style={{ bottom: '33%' }} />
        <b style={{ bottom: '66%' }} />
      </span>

      <button
        type="button"
        data-testid="deed-tree"
        aria-label="Näri puud"
        className="absolute"
        style={{
          left: tree.x - 44,
          top: tree.y - 150 * stuff,
          width: 88,
          height: 154 * stuff,
          zIndex: 13,
        }}
        onClick={bite}
      >
        {falls > 0 && (
          <span
            key={`fell ${falls}`}
            aria-hidden
            className="deed-fells absolute"
            style={{ left: 44, top: 150 * stuff }}
          >
            <FlatPiece {...piece('tree-2-2')} x={0} y={0} size={stuff * 0.92} />
          </span>
        )}
        <span
          key={`tree ${falls}`}
          className={`absolute ${falls ? 'deed-grows' : ''}`}
          style={{ left: 44, top: 150 * stuff }}
        >
          <span key={bit} className={`absolute ${bit ? 'deed-shakes' : ''}`}>
            <FlatPiece
              {...piece(`tree-2-${dam.bites as 0 | 1 | 2}`)}
              x={0}
              y={0}
              size={stuff * 0.92}
            />
          </span>
        </span>
      </button>
      <Heap
        what="log"
        at={pile}
        size={stuff}
        chosen={chosen === 'log'}
        off={held || dam.logs === 0}
        count={dam.logs}
        onChoose={() => setChosen(chosen === 'log' ? null : 'log')}
        onDrop={dropAt(pile, 'log')}
      />
      <Heap
        what="mud"
        at={mud}
        size={stuff}
        chosen={chosen === 'mud'}
        off={held}
        count={1}
        onChoose={() => setChosen(chosen === 'mud' ? null : 'mud')}
        onDrop={dropAt(mud, 'mud')}
      />
      {!knows && first && <Hand from={mud} to={leakAt(first.at)} z={40} />}
      <div className="absolute inset-x-0 top-0" style={{ zIndex: 30 }}>
        <Prompt
          say={
            held
              ? 'Vesi püsib!'
              : said === 'mud'
                ? 'Suure lekke vastu aitab palk!'
                : said === 'log'
                  ? 'Palke on küllalt!'
                  : 'Hoia vesi kinni!'
          }
          more={
            held
              ? undefined
              : said === 'mud' && dam.logs === 0
                ? 'Näri puu läbi, siis saad palgi.'
                : undefined
          }
          onQuit={onQuit}
        />
      </div>
      {end === 'card' && (
        <EndCard
          title="Tamm peab vastu!"
          season="autumn"
          who={[]}
          text="Tamm hoiab vee kõrgel, nii ei pääse hunt kopra koju sisse."
          onAgain={onAgain}
          onQuit={onQuit}
        />
      )}
    </div>
  );
};

/** What the beaver works with: it is dragged to a leak, or chosen and the leak then tapped. */
const Heap: React.FC<{
  what: Stuff;
  at: { x: number; y: number };
  size: number;
  chosen: boolean;
  off: boolean;
  count: number;
  onChoose: () => void;
  onDrop: (dx: number, dy: number) => void;
}> = ({ what, at, size, chosen, off, count, onChoose, onDrop }) => {
  const { drag, handlers, wasDrag } = useDrag(!off, onDrop);
  const tall = Math.max(56, 58 * size);
  const wide = Math.max(64, 84 * size);
  const drawn = what === 'mud' ? piece('mud') : piece('log-2');
  const big = what === 'mud' ? 1.5 * size : 0.68 * size;
  return (
    <>
      <button
        type="button"
        data-testid={`deed-${what}`}
        aria-label={what === 'mud' ? 'Muda' : 'Palk'}
        aria-pressed={chosen}
        disabled={off}
        className={`deed-heap touch-none ${chosen ? 'deed-heap-on' : ''}`}
        style={{
          left: at.x - wide / 2,
          top: at.y - tall * 0.62,
          width: wide,
          height: tall,
          zIndex: 13,
        }}
        onClick={() => !wasDrag() && onChoose()}
        {...handlers}
      >
        {what === 'mud' ? (
          <FlatPiece {...drawn} x={wide / 2} y={tall * 0.74} size={big} />
        ) : (
          Array.from({ length: MOST_LOGS }, (_, i) => (
            <FlatPiece
              key={i}
              {...drawn}
              x={wide / 2 + (i === 2 ? 0 : (i - 0.5) * 6)}
              y={tall * 0.86 - i * 13 * size}
              size={big * 0.92}
              className={i < count ? '' : 'opacity-20'}
            />
          ))
        )}
      </button>
      {drag && (
        <span
          className="absolute left-0 top-0"
          style={{ transform: `translate(${at.x + drag.dx}px, ${at.y + drag.dy}px)`, zIndex: 41 }}
        >
          <FlatPiece {...drawn} x={0} y={10} size={big * 1.1} />
        </span>
      )}
    </>
  );
};
