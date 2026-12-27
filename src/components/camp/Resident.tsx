/** One who lives in a camp or visits it; new there, it walks to its place, and touched, it hops and calls. */
import React, { useEffect, useState } from 'react';
import { Animal } from '../animals/Animal';
import { Hop } from '../animals/Hop';
import { animalBox, goingOf, type AnimalName } from '../animals/pictures';
import { useVoices, voiceMs, voiceUrl } from '../animals/voices';
import { usePress } from '../../hooks/usePress';
import { clamp } from '../../utils/clamp';
import type { Food } from '../../games/ownForest/foods';
import { FlatPiece } from '../world/FlatPiece';
import { foodPiece } from './foodPiece';
import { HIS_PLACE } from './pictures';
import type { Step } from './useFeeding';

/** Where the one who eats sits, before all the others, and where its food is then, as a part of its height. */
const AT_FRONT = { x: 100, y: 606 };
const MOUTH = 0.5;
const MOUTH_LOW = 0.32;
/** What it eats is as much smaller than on the ground. */
const BITE = 0.7;
/** One that walks carries it before itself. */
const AHEAD = 34;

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
  /** It has been given what it eats. */
  visit?: { food: Food; step: Step; pan: number } | null;
  /** How many times it would not have what it was given. */
  no?: number;
}> = ({ name, who = name, x, y, size, comes = false, onTouch, label, visit = null, no = 0 }) => {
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
  const step = visit?.step;
  const away = step !== undefined && step !== 'leaves';
  const moves = step === 'comes' || step === 'leaves';
  const front = AT_FRONT.x + (visit?.pan ?? 0);
  const goesLeft = front < x === (step === 'comes');
  const walk = moves
    ? (goingOf(name, goesLeft ? 'left' : 'right') ?? goingOf(name, goesLeft ? 'right' : 'left'))
    : null;
  const height = -(animalBox(name)[1] ?? 0) * size;
  const bite = visit && (step === 'comes' || step === 'eats') ? foodPiece(visit.food) : null;
  const tall = clamp(height, TOUCH.least, TOUCH.most);
  return (
    <>
      <Hop
        on={touched > 0 || step === 'calls'}
        up={HOPS}
        note={touched}
        feet={{ x, y }}
        className="camp-hops camp-visits absolute left-0 top-0"
        style={{
          translate: away ? `${front - x}px ${AT_FRONT.y - y}px` : '0px 0px',
          zIndex: away ? 2 : undefined,
        }}
      >
        <Animal
          name={walk ?? (steps && !isThere ? steps.name : name)}
          x={x}
          y={y}
          size={size}
          act={step === 'eats' ? 'eat' : calls || step === 'calls' ? 'sing' : 'idle'}
          again={touched}
          className={
            no > 0
              ? `camp-says-no ${no % 2 ? '' : 'camp-says-no-again'}`
              : steps
                ? 'camp-walks-in'
                : comes
                  ? 'camp-moves-in'
                  : ''
          }
          style={steps ? ({ '--from': `${steps.from}px` } as React.CSSProperties) : undefined}
          onAnimationEnd={() => setThere(true)}
        />
        {bite && (
          <FlatPiece
            {...bite.drawing}
            x={x + (walk ? (goesLeft ? -AHEAD : AHEAD) * size : 5) - bite.middle.x * BITE}
            y={y - height * (walk ? MOUTH_LOW : MOUTH) - bite.middle.y * BITE}
            size={bite.size * BITE}
            className={step === 'eats' ? 'camp-eaten' : ''}
          />
        )}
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
