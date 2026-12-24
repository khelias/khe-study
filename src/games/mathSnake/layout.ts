/** Where the meadow lies on a screen. In the screen's pixels; `size` is a unit of the game's in them. */
import { isLow, promptExtra } from '../../components/world/fit';
import type { Room } from '../../components/world/WorldFrame';
import type { Field } from '../../engine/snakeMeadow';
import { clamp } from '../../utils/clamp';
import { MEADOW, TREES } from './pictures';

/** The prompt's strip under the bar. */
const PROMPT = 74;
const LOW_PROMPT = 62;
/** A screen this large shows the snake at its own size. */
const COMFORT = 390 * 600;

export interface MeadowLayout {
  size: number;
  field: Field;
  /** The field's upper left corner. */
  at: { x: number; y: number };
  grass: { left: number; top: number; width: number };
  trees: { left: number; top: number; width: number };
}

export function layMeadow(screen: { width: number; height: number }, safe: Room): MeadowLayout {
  const top = safe.top + (isLow(safe) ? LOW_PROMPT : PROMPT + promptExtra(safe));
  const width = safe.width;
  const height = safe.top + safe.height - top;
  const size = clamp(Math.sqrt((width * height) / COMFORT), 0.8, 1.7);
  const grass = Math.max(size, screen.width / MEADOW.width, screen.height / MEADOW.height);
  const trees = Math.max(size * 0.8, screen.width / TREES.width);
  const middle = safe.left + width / 2;
  return {
    size,
    field: { width: width / size, height: height / size },
    at: { x: safe.left, y: top },
    grass: {
      left: (screen.width - MEADOW.width * grass) / 2,
      top: (screen.height - MEADOW.height * grass) / 2,
      width: MEADOW.width * grass,
    },
    trees: {
      left: middle - (TREES.width * trees) / 2,
      top: top - 4 - (TREES.height / 2) * trees,
      width: TREES.width * trees,
    },
  };
}
