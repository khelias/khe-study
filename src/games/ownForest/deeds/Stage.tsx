/** Draft: what the deeds' screens share: the measured screen, the ground with its things, and one who walks. */
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Home, RotateCcw } from 'lucide-react';
import { Clearing } from '../../../components/oak/Clearing';
import { FlatPiece } from '../../../components/world/FlatPiece';
import type { Act } from '../../../engine/alive';
import type { ForestThing, Season } from '../../../engine/ownForest';
import { useMediaQuery } from '../../../hooks/useMediaQuery';
import { Fitted } from '../Fitted';
import type { ForestLayout } from '../layout';
import { clearingUrl, thingDrawing, type Going, type Shape } from '../pictures';
import { member } from './cast';
import { look } from './pictures';
import handUrl from '../../../components/pictures/hand.webp?url&no-inline';

export interface Size {
  width: number;
  height: number;
}

/** A screen that knows how large it is; its children are drawn from that. */
export const Stage: React.FC<{
  className?: string;
  children: (size: Size) => React.ReactNode;
}> = ({ className = '', children }) => {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<Size | null>(null);
  useLayoutEffect(() => {
    const node = box.current!;
    const read = () => setSize({ width: node.clientWidth, height: node.clientHeight });
    read();
    const watch = new ResizeObserver(read);
    watch.observe(node);
    return () => watch.disconnect();
  }, []);
  return (
    <div ref={box} className={`absolute inset-0 select-none overflow-clip ${className}`}>
      {size && size.width > 0 && children(size)}
    </div>
  );
};

/** The clearing with things on it, each in front of what stands farther off. */
export const Ground: React.FC<{
  layout: Pick<ForestLayout, 'clearing' | 'unit'>;
  season: Season;
  things: readonly { thing: ForestThing; x: number; y: number; scale: number; shape?: Shape }[];
}> = ({ layout, season, things }) => (
  <>
    <Clearing url={clearingUrl(season)} {...layout.clearing} />
    {things.map(({ thing, x, y, scale, shape = thing }) => (
      <span key={thing} className="absolute left-0 top-0" style={{ zIndex: Math.round(y) }}>
        <FlatPiece {...thingDrawing(shape, season)} x={x} y={y} size={layout.unit * scale} />
      </span>
    ))}
  </>
);

/** One of the cast at a point; when the point changes it goes there, with its steps where it has them. */
export const Walker: React.FC<{
  id: string;
  season: Season;
  x: number;
  y: number;
  size: number;
  z: number;
  /** Units a second. */
  pace?: number;
  act?: Act;
  className?: string;
  onThere?: () => void;
  children?: React.ReactNode;
}> = ({
  id,
  season,
  x,
  y,
  size,
  z,
  pace = 90,
  act = 'idle',
  className = '',
  onThere,
  children,
}) => {
  const calm = useMediaQuery('(prefers-reduced-motion: reduce)');
  const was = useRef({ x, y });
  /** When it gets there; 0 while it stands. */
  const due = useRef(0);
  const [going, setGoing] = useState<{ way: Going; ms: number }>({ way: null, ms: 0 });
  const thereRef = useRef(onThere);
  useEffect(() => {
    thereRef.current = onThere;
  });
  useLayoutEffect(() => {
    const from = was.current;
    const far = Math.hypot(x - from.x, y - from.y);
    was.current = { x, y };
    // A screen that changes a little moves everyone a little too; one on its way still has to get there.
    if (far >= 2) {
      const ms = calm ? 0 : Math.max(350, (far / (pace * size)) * 1000);
      due.current = performance.now() + ms;
      setGoing({ way: x < from.x ? 'left' : 'right', ms });
    } else if (!due.current) return;
    const timer = setTimeout(
      () => {
        due.current = 0;
        setGoing({ way: null, ms: 0 });
        thereRef.current?.();
      },
      Math.max(0, due.current - performance.now()) + 30,
    );
    return () => clearTimeout(timer);
  }, [x, y, calm, pace, size]);
  const drawing = look(id, season, going.way);
  return (
    <span
      className={`absolute left-0 top-0 ${className}`}
      data-who={id}
      style={{
        transform: `translate(${x}px, ${y}px)`,
        transition: going.ms ? `transform ${going.ms}ms linear` : undefined,
        zIndex: z,
      }}
    >
      <FlatPiece {...drawing} x={0} y={0} size={size} act={act} />
      {children}
    </span>
  );
};

export const NameTag: React.FC<{ name: string; up: number }> = ({ name, up }) => (
  <span
    className="deed-name world-say rounded-lg px-2.5 py-0.5 font-bold text-ink"
    style={{ top: -up }}
  >
    {name.charAt(0).toLocaleUpperCase('et') + name.slice(1)}
  </span>
);

/** What to do, at the top, with the way out on its left. */
export const Prompt: React.FC<{
  say: string;
  more?: string;
  onQuit: () => void;
  children?: React.ReactNode;
}> = ({ say, more, onQuit, children }) => (
  <div className="deed-top">
    <button type="button" className="ui-icon-btn shrink-0" aria-label="Metsa" onClick={onQuit}>
      <Home size={26} strokeWidth={2.5} aria-hidden />
    </button>
    <div className="deed-prompt" role="status">
      <p>{say}</p>
      {more && <p className="deed-more">{more}</p>}
      {children}
    </div>
  </div>
);

/** How it went: who was met, with what there is to tell of each, or whatever else came of it. */
export const EndCard: React.FC<{
  title: string;
  season: Season;
  who: readonly string[];
  text?: string;
  onAgain: () => void;
  onQuit: () => void;
}> = ({ title, season, who, text, onAgain, onQuit }) => {
  const [open, setOpen] = useState(who[0]);
  const shown = open ? member(open) : null;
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
                <span>{member(id).name}</span>
              </button>
            ))}
          </div>
        )}
        <p className="deed-fact">{text ?? shown?.fact}</p>
        <div className="flex justify-center gap-5">
          <button
            type="button"
            className="ui-sign"
            style={{ width: 64, height: 64 }}
            aria-label="Metsa"
            onClick={onQuit}
          >
            <Home size={30} strokeWidth={3} aria-hidden />
          </button>
          <button
            type="button"
            className="ui-sign ui-sign-main"
            style={{ width: 76, height: 76 }}
            aria-label="Veel kord"
            onClick={onAgain}
          >
            <RotateCcw size={36} strokeWidth={3} aria-hidden />
          </button>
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
}
