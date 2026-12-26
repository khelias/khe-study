/** A drawn scene behind the whole screen, with things standing on its places (ADR 0009). */
import React, { useLayoutEffect, useRef, useState } from 'react';
import arrivalUrl from './arrival.webp';
import { CAMP_PLACES, type CampPlace } from '../../meta/camps';
import { sceneUrl } from '../camp/pictures';
import { ARRIVAL_KEEP, CAMP_KEEP, fitScene, MAP_KEEP, SCENE, type Keep } from './fit';
import { Thing } from '../pictures/Thing';

type SceneName = CampPlace | 'map' | 'arrival';

const SCENES = {
  arrival: { url: arrivalUrl, keep: ARRIVAL_KEEP },
  map: { url: sceneUrl('map'), keep: MAP_KEEP },
  ...Object.fromEntries(
    CAMP_PLACES.map((place) => [place, { url: sceneUrl(place), keep: CAMP_KEEP }]),
  ),
} as Record<SceneName, { url: string; keep: Keep }>;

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
    ...(clear
      ? { below: 0, beside: 0 }
      : sheet
        ? { below, sheet }
        : { below: below <= box.height * MOST_BELOW ? Math.max(keep.below, below) : keep.below }),
  });
  return (
    <div ref={ref} data-scene={name} className="scene absolute inset-0 overflow-clip">
      <div
        className={`absolute left-0 top-0 origin-top-left ${seen.glides ? 'scene-glides' : ''}`}
        style={{ transform: `translate(${fit.left}px, ${fit.top}px) scale(${fit.scale})` }}
      >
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
        {children}
      </div>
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
