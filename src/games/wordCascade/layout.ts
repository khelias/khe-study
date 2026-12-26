/** Where the oak, the word and the fall of leaves lie on a screen. `size` is a unit of the game's in pixels. */
import { clearingFrom, type Stand } from '../../components/oak/layout';
import { isLarge, isLow } from '../../components/world/fit';
import type { Room } from '../../components/world/WorldFrame';
import type { Field } from '../../engine/leafFall';
import { clamp } from '../../utils/clamp';

/** The prompt under the bar, four lines of it at first, and the word's row under it; on a low screen they share one row. */
const PROMPT = 122;
/** On a tablet it takes two. */
const LARGE_PROMPT = 112;
const WORD = 88;
const LOW_WORD = 66;
/** How much larger the word is on a tablet. */
const LARGE = 1.45;
/** How far the crown's picture goes up from its point. */
const CROWN = 156;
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
  /** Where the word's row starts, how tall it is and how large it is written. */
  word: { top: number; height: number; large: number };
}

export function layFall(screen: { width: number; height: number }, safe: Room): FallLayout {
  const low = isLow(safe);
  const roomy = isLarge(safe);
  const large = roomy ? LARGE : 1;
  const wordTop = safe.top + (low ? 4 : roomy ? LARGE_PROMPT : PROMPT);
  const top = wordTop + (low ? LOW_WORD : WORD * large);
  const height = safe.top + safe.height - top;
  const size = clamp(Math.sqrt((safe.width * height) / COMFORT), 0.72, 1.6);
  const ground = top + height - GRASS * size;
  return {
    size,
    field: { width: safe.width / size, height: height / size },
    at: { x: safe.left, y: top },
    clearing: clearingFrom(screen, ground),
    // It reaches the screen's top and both its sides.
    crown: {
      x: screen.width / 2,
      y: top - 96,
      scale: Math.max(1, screen.width / 1500, (top - 96) / CROWN),
    },
    trunk: { x: safe.left + safe.width * 0.84, y: ground + 26 * size, scale: size * 1.15 },
    word: { top: wordTop, height: top - wordTop, large },
  };
}
