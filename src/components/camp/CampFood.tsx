/** What lies in the camp for its animals; the child drags it to one, or touches it and then the animal. */
import React, { useContext, useState } from 'react';
import type { Food } from '../../games/ownForest/foods';
import { useTranslation } from '../../i18n/useTranslation';
import { useDrag } from '../oak/useDrag';
import { PanContext } from '../scenes/pan';
import { FlatPiece } from '../world/FlatPiece';
import { foodPiece, WIDE } from './foodPiece';

/** Before the animals and beside Lallipall. */
const LIES = { x: 180, y: 622 };
/** So near the screen's edge the camp goes on to that side. */
const EDGE = 44;
const TOUCH = 52;
export const CampFood: React.FC<{
  food: Food;
  chosen: boolean;
  onTouch: () => void;
  /** Where in the camp its middle was let go. */
  onDrop: (x: number, y: number) => void;
}> = ({ food, chosen, onTouch, onDrop }) => {
  const pan = useContext(PanContext);
  const { foods } = useTranslation().games.own_forest;
  /** Screen pixels to one of the camp's units, measured as the finger comes down. */
  const [scale, setScale] = useState(1);
  const { x, y } = LIES;
  const { drawing, size, middle } = foodPiece(food);
  const [midX, midY] = [x + middle.x, y + middle.y];
  const { drag, handlers, wasDrag } = useDrag(true, (dx, dy) =>
    onDrop(midX + dx / scale, midY + dy / scale),
  );
  const by = drag ? { x: drag.dx / scale, y: drag.dy / scale } : { x: 0, y: 0 };
  return (
    <span
      className={`absolute left-0 top-0 ${drag ? '' : 'camp-food-back'}`}
      style={{ translate: `${by.x}px ${by.y}px`, zIndex: drag ? 3 : 1 }}
    >
      <span className="camp-drops block">
        {!drag && (
          <i
            aria-hidden
            className="camp-food-shade"
            style={{ left: midX - WIDE / 2, top: y - 7, width: WIDE }}
          />
        )}
        <FlatPiece
          {...drawing}
          x={x}
          y={y}
          size={size}
          className={`camp-food ${drag || chosen ? 'camp-food-up' : ''}`}
        />
      </span>
      <button
        type="button"
        data-testid="camp-food"
        data-food={food}
        aria-label={foods[food]}
        aria-pressed={chosen}
        className="absolute touch-none rounded-full"
        style={{ left: midX - TOUCH / 2, top: midY - TOUCH / 2, width: TOUCH, height: TOUCH }}
        {...handlers}
        onPointerDown={(event) => {
          // The finger moves the food and not the camp.
          event.stopPropagation();
          const { offsetWidth } = event.currentTarget;
          if (offsetWidth)
            setScale(event.currentTarget.getBoundingClientRect().width / offsetWidth);
          handlers.onPointerDown(event);
        }}
        onPointerMove={(event) => {
          handlers.onPointerMove(event);
          if (!drag) return;
          const { clientX } = event;
          pan?.edge(clientX > window.innerWidth - EDGE ? 1 : clientX < EDGE ? -1 : 0);
        }}
        onPointerUp={(event) => {
          pan?.edge(0);
          handlers.onPointerUp(event);
        }}
        onPointerCancel={(event) => {
          pan?.edge(0);
          handlers.onPointerCancel(event);
        }}
        onClick={() => {
          if (!wasDrag()) onTouch();
        }}
      />
    </span>
  );
};
