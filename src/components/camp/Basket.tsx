/** The basket of food the child brings from the games; what lies in it stands behind its front edge. */
import React from 'react';
import type { Food } from '../../games/ownForest/foods';
import { foodDrawing } from '../../games/ownForest/pictures';
import { pictureSet } from '../world/pictureSet';
import basketUrl from './art/basket.webp';
import { liesAt } from './liesAt';

// Fetched when the app has started, so that the basket does not come without its picture.
pictureSet([], [basketUrl]);

export const Basket: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span className="food-basket">
    <img src={basketUrl} alt="" draggable={false} />
    {children}
    <img src={basketUrl} alt="" draggable={false} className="food-basket-front" />
  </span>
);

/** As it stands in a scene, in the scene's units; touched, it opens where there is something to open. */
export const WaitingBasket: React.FC<{
  food: readonly Food[];
  x: number;
  y: number;
  onTouch?: () => void;
  label?: string;
}> = ({ food, x, y, onTouch, label }) => {
  const basket = (
    <Basket>
      {food.map((one, i) => (
        <span key={one} className="basket-food" style={{ left: liesAt(i, food.length) }}>
          <img src={foodDrawing(one, 'summer').url} alt="" draggable={false} />
        </span>
      ))}
    </Basket>
  );
  const at = { left: x, top: y };
  return onTouch ? (
    <button
      type="button"
      data-testid="food-basket"
      aria-label={label}
      className="basket-waits"
      style={at}
      onClick={onTouch}
    >
      {basket}
    </button>
  ) : (
    <span data-testid="food-basket" aria-hidden className="basket-waits" style={at}>
      {basket}
    </span>
  );
};
