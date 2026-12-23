/** The wood of the home scene by day and by night, lit by the properties `paintDay` sets. */
import React, { useState } from 'react';
import { Animal } from '../../components/animals/Animal';
import { SCENE } from '../../components/scenes/fit';
import { Picture } from '../../components/pictures/Picture';
import type { DayEventId } from '../../engine/dayClock';
import { placeIn, type DayLayout } from './layout';
import { HAPPENINGS, HOME_URL, sizeOf, type Happening } from './pictures';

const STARS = Array.from({ length: 36 }, (_, i) => ({
  left: (i * 61.8) % 100,
  top: (i * i * 7.3 + i * 13) % 100,
  size: 2 + (i % 4) * 0.8,
}));
/** The fire and the tent beside it: where, and how wide the glow. */
const LAMPS = [
  { at: [0.557, 0.67], wide: 0.145 },
  { at: [0.581, 0.65], wide: 0.077 },
] as const;

export const Wood: React.FC<{
  layout: DayLayout;
  shown: DayEventId | null;
}> = ({ layout, shown }) => {
  const { scene, view, sky } = layout;
  const moon = sky.sun * 0.85;
  const happening = shown && HAPPENINGS[shown];
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute left-0 top-0 isolate overflow-clip"
      style={{ width: view.width, height: view.height }}
    >
      <img
        src={HOME_URL}
        alt=""
        draggable={false}
        className="absolute left-0 top-0 max-w-none origin-top-left"
        style={{
          width: SCENE.width,
          height: SCENE.height,
          transform: `translate(${scene.x}px, ${scene.y}px) scale(${scene.scale})`,
        }}
      />
      <div className="day-night absolute inset-0" />
      <div className="day-dusk absolute inset-0" />
      <div className="day-stars absolute inset-x-0 top-0" style={{ height: sky.low }}>
        {STARS.map(({ left, top, size }) => (
          <i
            key={left}
            className="absolute rounded-full bg-surface"
            style={{ left: `${left}%`, top: `${top}%`, width: size, height: size }}
          />
        ))}
      </div>
      <span className="day-sun absolute" style={{ left: -sky.sun / 2, top: -sky.sun / 2 }}>
        <Picture of="☀️" size={sky.sun} /> {/* design-lint-allow emoji: names the picture */}
      </span>
      <span className="day-moon absolute" style={{ left: -moon / 2, top: -moon / 2 }}>
        <Picture of="🌙" size={moon} /> {/* design-lint-allow emoji: names the picture */}
      </span>
      {LAMPS.map(({ at, wide }) => {
        const { x, y } = placeIn(layout, at);
        const r = wide * SCENE.height * scene.scale;
        return (
          <div
            key={wide}
            className="day-lamp absolute rounded-full"
            style={{ left: x - r, top: y - r, width: 2 * r, height: 2 * r }}
          />
        );
      })}
      {happening && <Happens key={shown} happening={happening} layout={layout} />}
    </div>
  );
};

/** A thing of the day comes to its place, and stays there while its time is told. */
const Happens: React.FC<{ happening: Happening; layout: DayLayout }> = ({ happening, layout }) => {
  const { name, at, move, then, walk, act } = happening;
  const [there, setThere] = useState(false);
  return (
    <Animal
      name={(!there && walk) || name}
      act={act}
      {...placeIn(layout, at)}
      size={sizeOf(happening) * layout.scene.scale}
      className={`day-${(there && then) || move}`}
      onAnimationEnd={() => setThere(true)}
    />
  );
};
