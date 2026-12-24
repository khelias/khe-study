/** Where the oak, the word and the fall of leaves lie on a screen. `size` is a unit of the game's in pixels. */
import { clearingFrom, type Stand } from '../../components/oak/layout';
import { isLow } from '../../components/world/fit';
import type { Room } from '../../components/world/WorldFrame';
import type { Field } from '../../engine/leafFall';
import { clamp } from '../../utils/clamp';

/** The prompt under the bar, and the word's row under it; on a low screen they share one row. */
const PROMPT = 60;
const WORD = 68;
const LOW_WORD = 66;
/** A screen this large shows the squirrel at its own size. */
const COMFORT = 390 * 560;
/** From the far edge of the grass to the squirrel's feet, in units. */
const GRASS = 96;

export interface FallLayout {
  size: number;
  field: Field;
  /** The field's upper left corner. */
  at: { x: number; y: number };
  clearing: { left: number; top: number; scale: number };
  crown: Stand;
  trunk: Stand;
  /** Where the word's row starts, and how tall it is. */
  word: { top: number; height: number };
}

export function layFall(screen: { width: number; height: number }, safe: Room): FallLayout {
  const low = isLow(safe);
  const wordTop = safe.top + (low ? 4 : PROMPT);
  const top = wordTop + (low ? LOW_WORD : WORD);
  const height = safe.top + safe.height - top;
  const size = clamp(Math.sqrt((safe.width * height) / COMFORT), 0.72, 1.6);
  const ground = top + height - GRASS * size;
  return {
    size,
    field: { width: safe.width / size, height: height / size },
    at: { x: safe.left, y: top },
    clearing: clearingFrom(screen, ground),
    crown: { x: screen.width / 2, y: top - 96, scale: Math.max(1, screen.width / 1500) },
    trunk: { x: safe.left + safe.width * 0.84, y: ground + 26 * size, scale: size * 1.15 },
    word: { top: wordTop, height: top - wordTop },
  };
}
