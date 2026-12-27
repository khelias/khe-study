/** One who lives in a camp or visits it; new there, it walks to its place, and touched, it hops and calls. */
import React, { useEffect, useState } from 'react';
import { Animal } from '../animals/Animal';
import { Hop } from '../animals/Hop';
import { animalBox, goingOf, type AnimalName } from '../animals/pictures';
import { useVoices, voiceMs, voiceUrl } from '../animals/voices';
import { usePress } from '../../hooks/usePress';
import { clamp } from '../../utils/clamp';
import { HIS_PLACE } from './pictures';

/** How it comes from the nearer side of the picture; null for one without steps of its own. */
function stepsOf(name: AnimalName, x: number): { name: AnimalName; from: number } | null {
  const ways = [
    { name: goingOf(name, 'left'), from: 150 },
    { name: goingOf(name, 'right'), from: -150 },
  ];
  if (x < HIS_PLACE.x) ways.reverse();
  for (const { name, from } of ways) if (name) return { name, from };
  return null;
}

const HOPS = 12;
/** They stand close, so each is touched by its own middle. */
const TOUCH = { wide: 60, least: 48, most: 110 };

export const Resident: React.FC<{
  name: AnimalName;
  /** Whose voice it has, where its picture goes by another name. */
  who?: string;
  x: number;
  y: number;
  size: number;
  comes?: boolean;
  /** Without it the animal is only a picture. */
  onTouch?: (() => void) | undefined;
  label?: string;
}> = ({ name, who = name, x, y, size, comes = false, onTouch, label }) => {
  const [isThere, setThere] = useState(false);
  const [touched, setTouched] = useState(0);
  const [calls, setCalls] = useState(false);
  useEffect(() => {
    if (touched === 0) return;
    const timer = setTimeout(() => setCalls(false), voiceMs(who));
    return () => clearTimeout(timer);
  }, [touched, who]);
  const press = usePress(() => {
    setTouched((before) => before + 1);
    setCalls(voiceUrl(who) !== '');
    onTouch?.();
  });
  useVoices(onTouch ? [who] : []);
  const steps = comes ? stepsOf(name, x) : null;
  const tall = clamp(-(animalBox(name)[1] ?? 0) * size, TOUCH.least, TOUCH.most);
  return (
    <>
      <Hop
        on={touched > 0}
        up={HOPS}
        note={touched}
        feet={{ x, y }}
        className="camp-hops absolute left-0 top-0"
      >
        <Animal
          name={steps && !isThere ? steps.name : name}
          x={x}
          y={y}
          size={size}
          act={calls ? 'sing' : 'idle'}
          again={touched}
          className={steps ? 'camp-walks-in' : comes ? 'camp-moves-in' : ''}
          style={steps ? ({ '--from': `${steps.from}px` } as React.CSSProperties) : undefined}
          onAnimationEnd={() => setThere(true)}
        />
      </Hop>
      {onTouch && (
        <button
          type="button"
          // Only for fun, and there are a dozen: the keyboard goes past them to what comes next.
          tabIndex={-1}
          aria-label={label}
          data-camp-touch={who}
          className="absolute touch-manipulation rounded-full"
          style={{ left: x - TOUCH.wide / 2, top: y - tall, width: TOUCH.wide, height: tall + 6 }}
          {...press}
        />
      )}
    </>
  );
};
