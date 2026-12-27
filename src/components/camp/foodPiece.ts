/** A food of Oma mets as large as it lies in a camp. */
import type { Food } from '../../games/ownForest/foods';
import { foodDrawing } from '../../games/ownForest/pictures';

/** So that a sheaf of grass is no larger than the nut looks. */
export const WIDE = 46;
const TALL = 48;

export const foodPiece = (food: Food) => {
  const drawing = foodDrawing(food, 'summer');
  const [left = 0, top = 0, width = 1, height = 1] = drawing.box;
  const size = Math.min(WIDE / width, TALL / height, 0.95);
  return { drawing, size, middle: { x: (left + width / 2) * size, y: (top + height / 2) * size } };
};
