/** The beaver's dam. Water rises behind it while the child stops its leaks with mud and logs. */
import React, { useEffect, useRef, useState } from 'react';
import { clearingFrom } from '../../components/oak/layout';
import { useDrag } from '../../components/oak/useDrag';
import { isLow } from '../../components/world/fit';
import { FlatPiece } from '../../components/world/FlatPiece';
import { playMoment, playSound } from '../../engine/audio';
import { useTranslation } from '../../i18n/useTranslation';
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
import { useGoRng } from './Help';
import { look, piece, useLoaded, type Piece } from './pictures';
import { EndCard, Ground, Hand, Prompt, Stage, Walker, type DeedProps, type Size } from './Stage';
import { useSaid, useStuck } from './go';

const TICK = 0.1;
const REACH = 74;
const PIECES: readonly Piece[] = [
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
    () => [
      ...PIECES.map(piece),
      look('beaver', 'autumn'),
      look('beaver', 'autumn', 'left'),
      look('beaver', 'autumn', 'right'),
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
  const text = useTranslation().games.own_forest;
  const rng = useGoRng();
  const [dam, setDam] = useState<Dam>(() => startDam(level, rng));
  /** What is in hand: mud, until a log is taken. */
  const [chosen, setChosen] = useState<Stuff>('mud');
  /** The first leak is stopped, so the hand goes. */
  const [knows, setKnows] = useState(false);
  const [said, setSaid] = useSaid<'mud' | 'log' | 'gnaw'>(2600);
  /** The leak that mud did not stop; it shows what it takes. */
  const [wants, setWants] = useSaid<number>(2600);
  const [falls, setFalls] = useState(0);
  const [bit, setBit] = useState(0);
  /** Whatever the child does begins the wait for the helping hand anew. */
  const [moves, setMoves] = useState(0);
  const [holds, setHolds] = useState(false);
  const moved = (holding: boolean) => {
    setHolds(holding);
    setMoves((n) => n + 1);
  };
  const [end, setEnd] = useState<'no' | 'wolf' | 'leaves' | 'card'>('no');
  const box = useRef<HTMLDivElement>(null);
  const held = isHeld(dam);
  /** A leak was stopped and a tree felled, so the child knows both; until then nothing grows worse. */
  const taught = knows && falls > 0;

  useEffect(() => {
    if (held) return;
    const timer = setInterval(() => {
      if (!document.hidden)
        setDam((one) =>
          taught ? flow(one, TICK, level, rng) : { ...one, water: Math.min(14, one.water + 0.25) },
        );
    }, TICK * 1000);
    return () => clearInterval(timer);
  }, [held, taught, level, rng]);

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

  const { width, height } = size;
  const low = isLow(size);
  const edge = height * (low ? 0.3 : height > width ? 0.36 : 0.31);
  // Under the dam is room for what stops the leaks; on a phone on its side that stands beside it.
  const beside = low && width >= 640;
  const under = Math.min(240, height * 0.34);
  const unit = beside
    ? Math.min((height - edge - 45) / 218, (width - 380) / 442)
    : Math.min((height - edge - under) / 218, width / 452, 1.9);
  const foot = edge + 218 * unit;
  const middle = width / 2;
  const top = HIGH[mark]!;
  const lake = held || dam.water >= 80 ? 3 : dam.water >= 45 ? 2 : dam.water >= 12 ? 1 : 0;
  const floor = Math.min(height - 14, foot + 260);
  const stuff = beside ? 0.85 : Math.min((floor - foot) / 178, width / 330, 1.35);
  const leakAt = (at: number) => ({
    x: middle + (at - (PLACES - 1) / 2) * 64 * unit,
    y: foot - (top * (at % 2 ? 0.44 : 0.7) + 2) * unit,
  });
  // The tree stands so that it falls on the logs.
  const apart = Math.min(width * 0.31, 172 * stuff);
  const tree = { x: beside ? 84 : middle - apart, y: floor };
  const pile = { x: beside ? 166 : middle, y: floor };
  const mud = { x: beside ? width - 110 : middle + apart, y: floor };

  /** How high the water is, by the lake, with the house it must reach on top. */
  const post = { x: Math.max(30, middle - 240 * unit), y: foot - 200 * unit };

  const stop = (id: number, what: Stuff) => {
    const { dam: next, holds } = plug(dam, id, what);
    if (!holds) {
      const { size: big } = dam.leaks.find((leak) => leak.id === id) ?? {};
      playSound('splash', soundEnabled);
      if (what === 'mud' && big && big > 1) {
        setSaid('mud');
        setWants(id);
      }
      return;
    }
    setDam(next);
    setKnows(true);
    setChosen('mud');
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
    stop(near ? near.leak.id : id, chosen);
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
  const large = dam.leaks.find((leak) => leak.size > 1);
  const stuck = useStuck(`${large?.id} ${moves}`, held || holds || !taught || !large, 4000);
  /** Only the tree helps now. */
  const gnaws = !held && knows && (!taught || (dam.logs === 0 && large !== undefined));

  return (
    <div
      ref={box}
      data-testid="deed-dam"
      data-water={Math.round(dam.water)}
      className="absolute inset-0 isolate touch-none"
      onPointerDownCapture={() => moved(true)}
      onPointerUpCapture={() => moved(false)}
      onPointerCancelCapture={() => moved(false)}
      onKeyDownCapture={() => moved(false)}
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
        x={knows && !held ? tree.x - 20 * stuff : middle + (held ? 28 : -6) * unit}
        y={knows && !held ? tree.y - 12 * stuff : foot - (lake > 1 ? 118 : 104) * unit}
        size={Math.max(unit * 0.66, stuff * 0.72)}
        z={knows ? 14 : 5}
        pace={220}
        act={held ? 'sing' : gnaws || dam.bites > 0 ? 'eat' : 'idle'}
        className="pointer-events-none"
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
              {wants === leak.id && leak.size > 1 && (
                <span
                  aria-hidden
                  className="deed-wants"
                  style={{ left: x, top: y - 6, zIndex: 12 }}
                >
                  <FlatPiece {...piece('log-2')} x={43} y={37} size={0.6} />
                </span>
              )}
              <button
                type="button"
                data-testid="deed-leak"
                data-size={leak.size}
                aria-label={leak.size === 1 ? text.dam.smallLeak : text.dam.largeLeak}
                className="absolute rounded-full"
                style={{ left: x - 30, top: y - 26, width: 60, height: 60, zIndex: 11 }}
                onClick={(event) => tapLeak(event, leak.id)}
              />
            </React.Fragment>
          );
        })}
      {!held && (
        <>
          <span
            aria-hidden
            className="deed-gauge"
            style={{ left: post.x - 9, top: post.y, height: 120 * unit, zIndex: 12 }}
          >
            <i style={{ height: `${dam.water}%` }} />
            <b style={{ bottom: '33%' }} />
            <b style={{ bottom: '66%' }} />
          </span>
          <FlatPiece
            {...piece('lodge-wet')}
            x={post.x - 4}
            y={post.y - 8}
            size={0.26}
            style={{ zIndex: 12 }}
          />
        </>
      )}

      <button
        type="button"
        data-testid="deed-tree"
        aria-label={text.dam.tree}
        className="absolute"
        style={{
          left: tree.x - (TILE.wide / 2) * stuff,
          top: tree.y - 154 * stuff,
          width: TILE.wide * stuff,
          height: 154 * stuff,
          zIndex: 13,
        }}
        onClick={bite}
      >
        <span
          aria-hidden
          className={`deed-heap inset-x-0 bottom-0 ${gnaws ? 'deed-heap-on deed-calls' : ''}`}
          style={{ height: TILE.tall * stuff }}
        />
        {falls > 0 && (
          <span
            key={`fell ${falls}`}
            aria-hidden
            className="deed-fells absolute"
            style={{ left: 62 * stuff, top: 142 * stuff }}
          >
            <FlatPiece {...piece('tree-2-2')} x={0} y={0} size={stuff * 0.92} />
          </span>
        )}
        <span
          key={`tree ${falls}`}
          className={`absolute ${falls ? 'deed-grows' : ''}`}
          style={{ left: 62 * stuff, top: 142 * stuff }}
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
        quiet={gnaws}
        off={held}
        count={dam.logs}
        onChoose={() => (dam.logs > 0 ? setChosen('log') : setSaid('gnaw'))}
        onDrop={dropAt(middleOf(pile, stuff), 'log')}
      />
      <Heap
        what="mud"
        at={mud}
        size={stuff}
        chosen={chosen === 'mud' && !held}
        quiet={gnaws}
        off={held}
        count={1}
        onChoose={() => setChosen('mud')}
        onDrop={dropAt(middleOf(mud, stuff), 'mud')}
      />
      {!knows && first && <Hand from={middleOf(mud, stuff)} to={leakAt(first.at)} z={40} />}
      {gnaws && (!taught || stuck) && (
        <Hand from={{ x: tree.x + 18 * stuff, y: tree.y - 50 * stuff }} z={40} />
      )}
      {stuck && large && dam.logs > 0 && (
        <Hand from={middleOf(pile, stuff)} to={leakAt(large.at)} z={40} />
      )}
      <Prompt
        say={
          held
            ? text.dam.held
            : said === 'mud'
              ? text.dam.needsLog
              : said === 'log'
                ? text.dam.enoughLogs
                : gnaws || said === 'gnaw'
                  ? text.dam.gnaw
                  : text.dam.hold
        }
        more={held ? undefined : said === 'mud' && dam.logs === 0 ? text.dam.gnaw : undefined}
        onQuit={onQuit}
      />
      {end === 'card' && (
        <EndCard
          title={text.dam.done}
          season="autumn"
          who={[]}
          says={text.dam.why}
          onAgain={onAgain}
          onQuit={onQuit}
        />
      )}
    </div>
  );
};

const TILE = { wide: 88, tall: 86 };
const middleOf = ({ x, y }: { x: number; y: number }, size: number) => ({
  x,
  y: y - (TILE.tall / 2) * size,
});

/** What the beaver works with: it is dragged to a leak, or chosen and the leak then tapped. */
const Heap: React.FC<{
  what: Stuff;
  at: { x: number; y: number };
  size: number;
  chosen: boolean;
  /** Something else is the one thing to press now, so it has no ring. */
  quiet: boolean;
  off: boolean;
  count: number;
  onChoose: () => void;
  onDrop: (dx: number, dy: number) => void;
}> = ({ what, at, size, chosen, quiet, off, count, onChoose, onDrop }) => {
  const text = useTranslation().games.own_forest.dam;
  const { drag, handlers, wasDrag } = useDrag(!off && count > 0, onDrop);
  const [wide, tall] = [TILE.wide * size, TILE.tall * size];
  const from = middleOf(at, size);
  const drawn = what === 'mud' ? piece('mud') : piece('log-2');
  const big = (what === 'mud' ? 1.7 : 0.62) * size;
  return (
    <>
      <button
        type="button"
        data-testid={`deed-${what}`}
        aria-label={what === 'mud' ? text.mud : text.log}
        aria-pressed={chosen}
        disabled={off}
        className={`deed-heap touch-none ${chosen && !quiet ? 'deed-heap-on' : ''}`}
        style={{
          left: at.x - wide / 2,
          top: at.y - tall,
          width: wide,
          height: tall,
          zIndex: 13,
        }}
        onClick={() => !wasDrag() && onChoose()}
        {...handlers}
      >
        {what === 'mud' ? (
          <FlatPiece {...drawn} x={wide / 2} y={tall * 0.68} size={big} />
        ) : (
          Array.from({ length: MOST_LOGS }, (_, i) =>
            i < count ? (
              <FlatPiece
                key={i}
                {...drawn}
                x={wide / 2}
                y={tall - (6 + i * 26) * size}
                size={big}
              />
            ) : (
              <span
                key={i}
                className="deed-room"
                style={{ inset: `auto ${9 * size}px ${(7 + i * 26) * size}px`, height: 20 * size }}
              />
            ),
          )
        )}
      </button>
      {drag && (
        <span
          className="absolute left-0 top-0"
          style={{
            transform: `translate(${from.x + drag.dx}px, ${from.y + drag.dy}px)`,
            zIndex: 41,
          }}
        >
          <FlatPiece {...drawn} x={0} y={10} size={big * 1.1} />
        </span>
      )}
    </>
  );
};
