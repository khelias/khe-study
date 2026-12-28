/** What the deeds' screens share: the measured screen, the ground with its things, and one who walks. */
import React, { useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { BookOpen, Home } from 'lucide-react';
import { Clearing } from '../../components/oak/Clearing';
import { FlatPiece } from '../../components/world/FlatPiece';
import type { Act } from '../../engine/alive';
import type { ForestAnimal, ForestThing, Season } from '../../engine/ownForest';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useTranslation } from '../../i18n/useTranslation';
import { Fitted } from './Fitted';
import { headFor, type Heading } from './heading';
import { GainContext, ScreenContext } from './Help';
import type { ForestLayout } from './layout';
import { PartOf } from './Page';
import { clearingUrl, look, thingDrawing, type Drawing, type Going, type Shape } from './pictures';
import { factOf, large, nameOf } from './words';
import handUrl from '../../components/pictures/hand.webp?url&no-inline';
import { SignButton } from '../../components/shared/Sign';

export interface Size {
  width: number;
  height: number;
  /** How far the game's bar comes down over it, where it is not covered. */
  bar: number;
}

/** A screen that knows how large it is; its children are drawn from that. */
export const Stage: React.FC<{
  className?: string;
  children: (size: Size) => React.ReactNode;
}> = ({ className = '', children }) => {
  const box = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<Size | null>(null);
  useLayoutEffect(() => {
    const node = box.current!;
    const read = () =>
      setSize({
        width: node.clientWidth,
        height: node.clientHeight,
        bar: bar.current!.offsetHeight,
      });
    read();
    const watch = new ResizeObserver(read);
    watch.observe(node);
    return () => watch.disconnect();
  }, []);
  return (
    <div
      ref={box}
      // A finger held down is a move here, and no wish to save a picture.
      className={`deed-stage absolute inset-0 select-none overflow-clip ${className}`}
      onContextMenu={(event) => event.preventDefault()}
    >
      <div ref={bar} aria-hidden className="deed-bar" />
      {size && size.width > 0 && <ScreenContext value={size}>{children(size)}</ScreenContext>}
    </div>
  );
};

/** The clearing with things on it, each in front of what stands farther off. */
export const Ground = React.memo<{
  layout: Pick<ForestLayout, 'clearing' | 'unit'>;
  season: Season;
  things: readonly {
    thing: ForestThing;
    x: number;
    y: number;
    scale: number;
    shape?: Shape;
    className?: string;
  }[];
  /** By moonlight. */
  dark?: boolean;
}>(({ layout, season, things, dark = false }) => (
  <>
    <Clearing url={clearingUrl(season)} {...layout.clearing} />
    {things.map(({ thing, x, y, scale, shape = thing, className = '' }) => (
      <span
        key={thing}
        className={`absolute left-0 top-0 ${className}`}
        style={{ zIndex: Math.round(y) }}
      >
        <FlatPiece {...thingDrawing(shape, season)} x={x} y={y} size={layout.unit * scale} />
      </span>
    ))}
    {dark && <div aria-hidden className="forest-night deed-moonlit" />}
  </>
));
Ground.displayName = 'Ground';

/** How far right of an animal its shadow reaches in its picture, in units (`animals` in `art/pack.py`). */
const SHADOW = 58;

const movedTo = (x: number, y: number) => `translate(${x}px, ${y}px)`;
/**
 * How far across one is drawn that was on its way to `goal` when it was given a new one. The new one is taken off while
 * all is measured, or its transition would begin at once, as long as the last.
 */
function acrossNow(node: HTMLElement, goal: { x: number; y: number }): number {
  const next = node.style.transform;
  node.style.transform = movedTo(goal.x, goal.y);
  const across =
    node.getBoundingClientRect().left - (node.offsetParent?.getBoundingClientRect().left ?? 0);
  node.style.transform = next;
  return across;
}

/** One of the cast at a point; when the point changes it goes there. */
export const Walker: React.FC<{
  id: ForestAnimal;
  /** What it is called in a test, for one that is not of the cast itself. */
  tag?: string;
  season: Season;
  x: number;
  y: number;
  size: number;
  z: number;
  /** Units a second. */
  pace?: number;
  act?: Act;
  /** It sits up in a tree, where its long shadow would lie on the air. */
  aloft?: boolean | undefined;
  /** Its picture by the way it goes, where it is another than `look` gives. */
  drawn?: (going: Going) => Drawing;
  className?: string;
  onThere?: () => void;
  children?: React.ReactNode;
}> = ({
  id,
  tag = id,
  season,
  x,
  y,
  size,
  z,
  pace = 90,
  act = 'idle',
  aloft = false,
  drawn,
  className = '',
  onThere,
  children,
}) => {
  const calm = useMediaQuery('(prefers-reduced-motion: reduce)');
  const screen = useContext(ScreenContext);
  const node = useRef<HTMLSpanElement>(null);
  const was = useRef({ x, y, screen });
  /** When it gets there; 0 while it stands. */
  const due = useRef(0);
  const [going, setGoing] = useState<{ heading: Heading | null; ms: number }>({
    heading: null,
    ms: 0,
  });
  const way = going.heading?.way ?? null;
  const thereRef = useRef(onThere);
  useEffect(() => {
    thereRef.current = onThere;
  });
  useLayoutEffect(() => {
    const from = was.current;
    const far = Math.hypot(x - from.x, y - from.y);
    // On a screen that is turned everyone is at once where they belong; one on its way still has to get there.
    const turned = screen !== from.screen;
    was.current = { x, y, screen };
    if (far >= 2 && (!turned || due.current)) {
      const atOnce = calm || turned;
      const start = due.current && !atOnce ? acrossNow(node.current!, from) : from.x;
      const ms = atOnce ? 0 : Math.max(350, (far / (pace * size)) * 1000);
      due.current = performance.now() + ms;
      setGoing(({ heading }) => ({
        heading: atOnce ? null : headFor(heading, start, x),
        ms,
      }));
    } else if (!due.current) return;
    const timer = setTimeout(
      () => {
        due.current = 0;
        setGoing({ heading: null, ms: 0 });
        thereRef.current?.();
      },
      Math.max(0, due.current - performance.now()) + 30,
    );
    return () => clearTimeout(timer);
  }, [x, y, calm, pace, size, screen]);
  const drawing = drawn ? drawn(way) : look(id, season, way);
  return (
    <span
      ref={node}
      className={`absolute left-0 top-0 ${className}`}
      data-who={tag}
      style={{
        transform: movedTo(x, y),
        transition: going.ms ? `transform ${going.ms}ms var(--soft)` : undefined,
        zIndex: z,
      }}
    >
      <FlatPiece
        {...drawing}
        x={0}
        y={0}
        size={size}
        act={act}
        style={aloft && !way ? { clipPath: `inset(-4px ${SHADOW * size}px -4px -4px)` } : undefined}
      />
      {children}
    </span>
  );
};

export const NameTag: React.FC<{ name: string; up: number }> = ({ name, up }) => (
  <span
    className="deed-name world-say rounded-lg px-2.5 py-0.5 font-bold text-ink"
    style={{ top: -up }}
  >
    {large(name)}
  </span>
);

/** What to do, at the top, with the way out on its left. */
export const Prompt: React.FC<{
  say: string;
  more?: string;
  /** What is looked for, beside the words. */
  sign?: React.ReactNode;
  onQuit: () => void;
  children?: React.ReactNode;
}> = ({ say, more, sign, onQuit, children }) => {
  const text = useTranslation().games.own_forest;
  return (
    <div className="deed-top">
      <button
        type="button"
        className="ui-icon-btn shrink-0"
        aria-label={text.toForest}
        onClick={onQuit}
      >
        <Home size={26} strokeWidth={2.5} aria-hidden />
      </button>
      <div className={`deed-prompt ${sign ? 'deed-prompt-sign' : ''}`} role="status">
        {sign}
        <div>
          <p>{say}</p>
          {more && <p className="deed-more">{more}</p>}
          {children}
        </div>
      </div>
    </div>
  );
};

/** How it went: who was met, with what there is to tell of each, or whatever else came of it. */
export const EndCard: React.FC<{
  title: string;
  season: Season;
  who: readonly ForestAnimal[];
  says?: string;
  onAgain: () => void;
  onQuit: () => void;
}> = ({ title, season, who, says, onAgain, onQuit }) => {
  const [open, setOpen] = useState(who[0]);
  const text = useTranslation().games.own_forest;
  const gain = useContext(GainContext);
  return (
    <div className="deed-end" data-testid="deed-end">
      <div className="ui-card deed-end-card">
        <h2 className="ui-title">{title}</h2>
        {who.length > 0 && (
          <div className="flex flex-wrap justify-center gap-2">
            {who.map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={id === open}
                className={`deed-face ${id === open ? 'deed-face-on' : ''}`}
                onClick={() => setOpen(id)}
              >
                <Fitted drawing={look(id, season)} width={76} height={76} />
                <span>{nameOf(id)}</span>
              </button>
            ))}
          </div>
        )}
        {(says ?? open) && <p className="deed-fact">{says ?? factOf(open!)}</p>}
        {gain && (
          <div className="deed-gain" data-testid="deed-gain">
            <p>
              <BookOpen size={22} strokeWidth={2.5} aria-hidden /> {text.book.isNew}
            </p>
            {who.length === 0 && <PartOf {...gain} season={season} />}
          </div>
        )}
        <div className="deed-ways">
          <SignButton
            sign="home"
            main
            size={76}
            label={text.toForest}
            data-testid="deed-home"
            onClick={onQuit}
          />
          <SignButton sign="again" size={64} label={text.again} onClick={onAgain} />
        </div>
      </div>
    </div>
  );
};

/** The hand that shows the first move: a tap at `from`, or a drag from there. */
export const Hand: React.FC<{
  from: { x: number; y: number };
  to?: { x: number; y: number };
  z: number;
}> = ({ from, to, z }) => (
  <img
    src={handUrl}
    alt=""
    className={`deed-hand ${to ? 'deed-hand-drags' : ''}`}
    style={
      {
        left: from.x - 14,
        top: from.y - 6,
        zIndex: z,
        '--dx': `${(to?.x ?? from.x) - from.x}px`,
        '--dy': `${(to?.y ?? from.y) - from.y}px`,
      } as React.CSSProperties
    }
  />
);

export interface DeedProps {
  level: number;
  soundEnabled: boolean;
  onAgain: () => void;
  onQuit: () => void;
  /** Played to its end, however it went; others that were found on the way count too. */
  onHelped: (alsoFound?: readonly ForestAnimal[]) => void;
}
