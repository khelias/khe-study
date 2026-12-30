/** A drawn scene behind the whole screen, with things standing on its places (ADR 0009). */
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useTranslation } from '../../i18n/useTranslation';
import { SLOP } from '../oak/useDrag';
import { Pan, PanContext } from './pan';
import arrivalUrl from './arrival.webp';
import { CAMP_PLACES, type CampPlace } from '../../meta/camps';
import { sceneUrl } from '../camp/pictures';
import {
  ARRIVAL_KEEP,
  CAMP_KEEP,
  fitScene,
  MAP_KEEP,
  NEAR,
  nearFrom,
  SCENE,
  type Keep,
} from './fit';
import { Thing } from '../pictures/Thing';

type SceneName = CampPlace | 'map' | 'arrival';

const SCENES = {
  arrival: { url: arrivalUrl, keep: ARRIVAL_KEEP },
  map: { url: sceneUrl('map'), keep: MAP_KEEP },
  ...Object.fromEntries(
    CAMP_PLACES.map((place) => [place, { url: sceneUrl(place), keep: CAMP_KEEP }]),
  ),
} as Record<SceneName, { url: string; keep: Keep }>;

/** Over everyone's heads. */
const ARROW_ROW = 352;

/** Past this part of the height what lies over the bottom covers the scene anyway. */
const MOST_BELOW = 0.56;

interface SceneProps {
  name: SceneName;
  /** Pixels that lie over the bottom of the screen now, when they vary. */
  below?: number;
  /** That is a sheet as wide as the screen (`Keep`). */
  sheet?: boolean;
  /** Nothing does: the scene is there to be looked at. */
  clear?: boolean;
  /** The place that lies in the middle of the screen, when not the phone's own middle. */
  middle?: number | undefined;
  /** How wide the place is; wider than the screen, the child moves it by the finger. */
  wide?: number;
  /** Something new is there: the scene goes to it. */
  look?: number | null;
  /** Who the child is with now: it is seen from nearer, and the scene stays by it. */
  close?: { x: number; y: number } | null;
  /** Placed in the scene's own units. */
  children?: React.ReactNode;
  /** What lies over the scene in pixels, but beside a point of it. */
  over?: (at: (x: number, y: number) => ScreenPoint) => React.ReactNode;
}

interface ScreenPoint {
  left: number;
  top: number;
}

export const Scene: React.FC<SceneProps> = ({
  name,
  below = 0,
  sheet = false,
  clear = false,
  middle: inMiddle,
  wide = SCENE.phone,
  look = null,
  close = null,
  children,
  over,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ width: window.innerWidth, height: window.innerHeight });
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => {
      if (element.clientWidth && element.clientHeight) {
        setBox({ width: element.clientWidth, height: element.clientHeight });
      }
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // It glides when the panel over it grows or shrinks, but not to its first place, nor with the screen.
  const [seen, setSeen] = useState({ box, below, glides: false });
  if (seen.box !== box || seen.below !== below) {
    setSeen({ box, below, glides: seen.box === box && seen.below > 0 });
  }

  const { url, keep } = SCENES[name];
  const fit = fitScene(box, {
    ...keep,
    ...(inMiddle !== undefined && { middle: inMiddle }),
    ...(clear
      ? { below: 0, beside: 0 }
      : sheet
        ? { below, sheet }
        : { below: below <= box.height * MOST_BELOW ? Math.max(keep.below, below) : keep.below }),
  });
  const calm = useMediaQuery('(prefers-reduced-motion: reduce)');
  const [far, setFar] = useState(false);
  const [pan] = useState(() => new Pan((at) => setFar(at > SCENE.phone / 2)));
  const [attach] = useState(() => (layer: HTMLElement | null) => pan.attach(layer));
  // What is seen at rest, without what stands in a column beside the scene on a low screen.
  const seenTo = (box.width - (fit.low && !clear ? keep.beside : 0) - fit.left) / fit.scale;
  const left = fit.left / fit.scale;
  const spare = wide - seenTo;
  const isWide = wide > SCENE.phone;
  const moves = isWide && spare > left;
  // When all of it fits, it lies in the middle and stays there, but the picture's edge stays off the screen.
  const edge = (SCENE.width + SCENE.phone) / 2 + left - box.width / fit.scale;
  const middle = isWide ? Math.min((spare + left) / 2, edge) : 0;
  const [first, last] = moves ? [Math.min(0, left), spare] : [middle, middle];
  useLayoutEffect(() => pan.room(first, last, calm), [pan, first, last, calm]);
  useEffect(() => {
    // The panel is measured first, and the scene is put where it belongs.
    const settled = setTimeout(() => pan.seen(), 600);
    return () => {
      clearTimeout(settled);
      pan.stop();
    };
  }, [pan]);
  useEffect(() => {
    if (look !== null) pan.go(look - SCENE.phone / 2);
  }, [pan, look]);
  const finger = useRef<{ id: number; x: number; y: number; has: boolean } | null>(null);
  const nearer = useRef<HTMLDivElement>(null);
  /** Where the scene was before somebody was seen from nearer. */
  const before = useRef<number | null>(null);
  const [closeX, closeY] = [close?.x, close?.y];
  useLayoutEffect(() => {
    const layer = nearer.current;
    if (!layer) return;
    if (closeX === undefined || closeY === undefined) {
      layer.style.scale = '';
      if (before.current !== null) pan.go(before.current);
      before.current = null;
      return;
    }
    // A finger on the scene is not heard from here on, nor when it is lifted.
    finger.current = null;
    // Coming near, the scene grows about one point; from one to the next that point moves.
    layer.style.transitionProperty = before.current === null ? 'scale' : '';
    before.current ??= pan.at;
    const at = pan.reach(closeX - SCENE.phone / 2);
    pan.go(at);
    const from = nearFrom({ x: closeX, y: closeY }, at, box);
    layer.style.transformOrigin = `${from.x}px ${from.y}px`;
    layer.style.scale = String(NEAR);
  }, [pan, closeX, closeY, box, first, last]);
  const letGo = (event: React.PointerEvent) => {
    if (finger.current?.id !== event.pointerId) return;
    finger.current = null;
    pan.letGo(event.timeStamp);
  };
  const handlers =
    moves && !close
      ? {
          onPointerDown: ({ pointerId, clientX, clientY, button }: React.PointerEvent) => {
            if (button !== 0 || (finger.current && finger.current.id !== pointerId)) return;
            finger.current = { id: pointerId, x: clientX, y: clientY, has: false };
          },
          onPointerMove: (event: React.PointerEvent) => {
            const from = finger.current;
            if (from?.id !== event.pointerId) return;
            // The mouse was let go outside the scene.
            if (event.buttons === 0) return letGo(event);
            if (!from.has) {
              const [dx, dy] = [event.clientX - from.x, event.clientY - from.y];
              if (Math.abs(dx) < SLOP || Math.abs(dx) < Math.abs(dy)) return;
              from.has = true;
              // From here on nobody under the finger is touched.
              ref.current?.setPointerCapture(event.pointerId);
              pan.hold(event.clientX / fit.scale);
            }
            pan.drag(event.clientX / fit.scale, event.timeStamp);
          },
          onPointerUp: letGo,
          onPointerCancel: letGo,
        }
      : {};
  const { look: looks } = useTranslation().camp;
  const Chevron = far ? ChevronLeft : ChevronRight;
  return (
    <div
      ref={ref}
      data-scene={name}
      className={`scene absolute inset-0 overflow-clip ${moves ? 'touch-pan-y touch-pinch-zoom' : ''}`}
      {...handlers}
    >
      <div
        className={`absolute left-0 top-0 origin-top-left ${seen.glides ? 'scene-glides' : ''}`}
        style={{ transform: `translate(${fit.left}px, ${fit.top}px) scale(${fit.scale})` }}
      >
        <div ref={nearer} className="scene-nears">
          <div ref={attach} className={`scene-pans ${moves ? 'will-change-transform' : ''}`}>
            <img
              src={url}
              alt=""
              draggable={false}
              className="absolute top-0 max-w-none select-none"
              style={{
                left: (SCENE.phone - SCENE.width) / 2,
                width: SCENE.width,
                height: SCENE.height,
              }}
            />
            <PanContext value={isWide ? pan : null}>{children}</PanContext>
          </div>
        </div>
      </div>
      {moves && !close && (
        <button
          type="button"
          data-testid="scene-arrow"
          aria-label={far ? looks.left : looks.right}
          onClick={() => pan.go(far ? first : last)}
          className={`scene-arrow ${far ? 'left-2' : ''}`}
          style={{
            top: fit.top + ARROW_ROW * fit.scale,
            ...(!far && { right: 8 + (fit.low && !clear ? keep.beside : 0) }),
          }}
        >
          <Chevron size={28} strokeWidth={3} aria-hidden />
        </button>
      )}
      {over?.((x, y) => ({
        left: fit.left + x * fit.scale,
        top: fit.top + y * fit.scale,
      }))}
    </div>
  );
};

/** Where a thing's picture stands on the ground, as a part of its height. */
const GROUND = 0.79;

interface StandingProps {
  place: { x: number; y: number };
  thing: string;
  /** In the scene's units. */
  size: number;
}

export const Standing: React.FC<StandingProps> = ({ place, thing, size }) => (
  <Thing
    name={thing}
    size={size}
    className="absolute"
    style={{ left: place.x - size / 2, top: place.y - size * GROUND }}
  />
);
