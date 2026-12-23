/** A drawn scene behind the whole screen, with things standing on its places (ADR 0009). */
import React, { useLayoutEffect, useRef, useState } from 'react';
import arrivalUrl from './arrival.webp';
import homeUrl from './home.webp';
import { ARRIVAL_KEEP, fitScene, HOME_KEEP, SCENE } from './fit';
import { Thing } from '../pictures/Thing';

const SCENES = {
  home: { url: homeUrl, keep: HOME_KEEP },
  arrival: { url: arrivalUrl, keep: ARRIVAL_KEEP },
};

/** Past this part of the height what lies over the bottom covers the scene anyway. */
const MOST_BELOW = 0.56;

interface SceneProps {
  name: keyof typeof SCENES;
  /** Pixels that lie over the bottom of the screen now, when they vary. */
  below?: number;
  /** Placed in the scene's own units. */
  children?: React.ReactNode;
}

export const Scene: React.FC<SceneProps> = ({ name, below = 0, children }) => {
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

  const { url, keep } = SCENES[name];
  const fit = fitScene(box, {
    ...keep,
    below: below <= box.height * MOST_BELOW ? Math.max(keep.below, below) : keep.below,
  });
  return (
    <div ref={ref} data-scene={name} className="scene absolute inset-0 overflow-clip">
      <div
        className="absolute left-0 top-0 origin-top-left"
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
