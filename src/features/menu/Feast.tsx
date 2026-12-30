/** The basket in the child's hands: what is touched or carried towards the one who asks goes to it by itself. */
import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { Basket } from '../../components/camp/Basket';
import { liesAt } from '../../components/camp/liesAt';
import { Nudge } from '../../components/FirstMove';
import { markNudge } from '../../components/markFirst';
import { usePictures } from '../../components/world/pictureSet';
import { useKeyboardNavigation } from '../../components/AccessibilityHelpers';
import { useDrag } from '../../components/oak/useDrag';
import type { Food } from '../../games/ownForest/foods';
import { foodDrawing } from '../../games/ownForest/pictures';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useStillFor } from '../../hooks/useStillFor';
import { useTranslation } from '../../i18n/useTranslation';
import type { Ask, Meal } from '../../meta/food';

/** Lifted by so much, or carried so far towards the one who asks, it goes on by itself, as a small child's finger slips early. */
const LEAVES = 56;
const FLIES_MS = 360;
const BACK_MS = 1000;
/** How large it is in the hand and as it comes to the animal. */
const HELD = 1.12;
const FAR = 0.5;
/** So long nothing happens before the hand shows how, the first time and later. */
const SHOWS_MS = { first: 1500, later: 7000 };

interface Way {
  x: number;
  y: number;
}

/** Where on the screen the head of the one who asks is. */
function headOf(voice: string): Way | null {
  const box = document.querySelector(`[data-camp-touch="${voice}"]`)?.getBoundingClientRect();
  return box ? { x: box.x + box.width / 2, y: box.y + box.height * 0.46 } : null;
}
const middleOf = (element: Element): Way => {
  const { x, y, width, height } = element.getBoundingClientRect();
  return { x: x + width / 2, y: y + height / 2 };
};
/** Whether a food let go so far from its place was on its way; on a phone held sideways the animals are beside the basket. */
const isGiven = (moved: Way, way: Way) =>
  moved.y < -LEAVES || (moved.x * way.x + moved.y * way.y) / Math.hypot(way.x, way.y) > LEAVES;
const at = ({ x, y }: Way, size: number) => `translate(${x}px, ${y}px) scale(${size})`;

const Piece: React.FC<{
  food: Food;
  left: string;
  turn: number;
  still: boolean;
  /** Its picture is on its way, so the button is back in the basket at once. */
  flies: boolean;
  /** It hops, since a wrong one was given. */
  calls: boolean;
  /** The hand shows it. */
  shown: boolean;
  label: string;
  /** Let go so far from its place, or touched. */
  onOffer: (food: Food, element: HTMLElement, from: Way | null) => void;
}> = ({ food, left, turn, still, flies, calls, shown, label, onOffer }) => {
  const ref = useRef<HTMLButtonElement>(null);
  const { drag, handlers, wasDrag } = useDrag(!still, (x, y) => {
    if (ref.current) onOffer(food, ref.current, { x, y });
  });
  return (
    <button
      ref={ref}
      type="button"
      data-testid="feast-food"
      data-food={food}
      aria-label={label}
      aria-disabled={still || undefined}
      className={`basket-food feast-food ${drag ? 'feast-food-held' : flies ? 'feast-food-flies' : calls ? 'feast-food-calls' : ''}`}
      style={
        {
          left,
          '--turn': turn,
          translate: drag ? `${drag.dx}px ${drag.dy}px` : undefined,
        } as React.CSSProperties
      }
      {...markNudge(shown)}
      {...handlers}
      onClick={() => {
        if (!wasDrag() && !still && ref.current) onOffer(food, ref.current, null);
      }}
    >
      <img src={foodDrawing(food, 'summer').url} alt="" draggable={false} />
    </button>
  );
};

export const Feast: React.FC<{
  food: Meal;
  ask: Ask | null;
  /** The voice of the one who asks, by which it is found on the screen. */
  voice: string;
  /** The one who asks, or will next, at its food: nothing is given to it before that is there. */
  picture: string;
  /** Somebody eats. */
  busy: boolean;
  missed: boolean;
  /** The child has not done this before. */
  first: boolean;
  /** Whether it is eaten. */
  onGive: (food: Food) => boolean;
  onClose: () => void;
}> = ({ food, ask, voice, picture, busy, missed, first, onGive, onClose }) => {
  const t = useTranslation();
  const calm = useMediaQuery('(prefers-reduced-motion: reduce)');
  const [flying, setFlying] = useState<Food | null>(null);
  const laid = usePictures(picture ? [picture] : []);
  const still = busy || !laid || flying !== null || !ask;
  const wanted = ask?.food;

  const after = first && !missed ? SHOWS_MS.first : SHOWS_MS.later;
  const { nudge } = useStillFor({ nudge: after, lamp: after }, !still, wanted);
  useKeyboardNavigation(onClose);

  /** What is on its way when the child leaves is not given. */
  const flight = useRef<Animation | null>(null);
  useEffect(
    () => () => {
      if (flight.current) flight.current.onfinish = null;
    },
    [],
  );

  const offer = (one: Food, element: HTMLElement, moved: Way | null) => {
    const from = moved ?? { x: 0, y: 0 };
    const picture = element.querySelector('img');
    const to = headOf(voice);
    if (still || !ask || !picture || !to) return;
    // Its button is back in the basket by the time it flies, so the way begins where it was let go.
    const box = middleOf(element);
    const home = { x: box.x - from.x, y: box.y - from.y };
    const end = { x: to.x - home.x, y: to.y - home.y };
    if (moved && !isGiven(moved, end)) return;
    const over = { x: (from.x + end.x) / 2, y: Math.min(from.y, end.y) - 26 };
    setFlying(one);
    const goes = picture.animate(
      [
        { transform: at(from, HELD) },
        { transform: at(over, (HELD + FAR) / 2), offset: 0.6 },
        { transform: at(end, FAR) },
      ],
      {
        duration: calm ? 1 : FLIES_MS,
        easing: 'cubic-bezier(0.3, 0.1, 0.3, 1)',
        fill: 'forwards',
      },
    );
    flight.current = goes;
    goes.onfinish = () => {
      if (onGive(one)) {
        setFlying(null);
        return;
      }
      picture.animate(
        [
          { transform: at(end, FAR) },
          { transform: at(end, FAR), offset: 0.4 },
          { transform: 'none' },
        ],
        { duration: calm ? 1 : BACK_MS, easing: 'cubic-bezier(0.3, 1.2, 0.5, 1)' },
      ).onfinish = () => {
        goes.cancel();
        setFlying(null);
      };
    };
  };

  return (
    <>
      <div className="feast-basket">
        <Basket>
          {food.map((one, i) => (
            <Piece
              key={one}
              food={one}
              left={liesAt(i, food.length)}
              turn={i}
              still={still}
              flies={flying === one}
              calls={missed && !still && one === wanted}
              shown={!still && one === wanted}
              label={t.games.own_forest.foods[one]}
              onOffer={offer}
            />
          ))}
        </Basket>
      </div>
      <button
        type="button"
        data-testid="feast-close"
        aria-label={t.camp.food.close}
        className="ui-icon-btn feast-close"
        onClick={onClose}
      >
        <X size={26} strokeWidth={3} aria-hidden />
      </button>
      {nudge && <Nudge />}
    </>
  );
};
