/** Where the race and the keys lie on a screen: over each other, or side by side on a low one. */
import { clearingFrom } from '../../components/oak/layout';
import { isLow, promptExtra } from '../../components/world/fit';
import type { Room } from '../../components/world/WorldFrame';
import { clamp } from '../../utils/clamp';

/** The prompt under the bar. */
const PROMPT = 60;
/** The sum over the keys, and a row of keys with the gap under it. */
const SUM = 74;
const KEY = { most: 74, least: 46, gap: 8 };
const ROWS = 4;
/** How high the runners' part is, in units: from over the posts to under the path. */
const SCENE = 250;

/** On a low screen the keys are on the right, and the tip button in the corner over them. */
const TIP = 72;
const lowKeys = (safe: Room): number => clamp(safe.width * 0.36, 230, 330);
/** There the prompt ends before the keys. */
export const promptEnd = (safe: Room): number | undefined =>
  isLow(safe) ? TIP + lowKeys(safe) + 10 : undefined;

export interface RaceLayout {
  size: number;
  clearing: { left: number; top: number; scale: number };
  /** The middle of the path, and from where to where they run. */
  track: { y: number; from: number; to: number; left: number; right: number };
  keys: { left: number; top: number; width: number; key: number };
}

export function layRace(screen: { width: number; height: number }, safe: Room): RaceLayout {
  const low = isLow(safe);
  const bottom = safe.top + safe.height;
  const keysWidth = low ? lowKeys(safe) : Math.min(safe.width - 24, screen.width < 700 ? 420 : 460);
  const keysHeight = low ? safe.height - 8 : Math.min(SUM + ROWS * 82, safe.height * 0.6);
  const key = clamp((keysHeight - SUM) / ROWS - KEY.gap, KEY.least, KEY.most);
  const height = SUM + ROWS * (key + KEY.gap);
  const keys = {
    left: low ? safe.left + safe.width - keysWidth - TIP : safe.left + (safe.width - keysWidth) / 2,
    top: bottom - height - (low ? 0 : 6),
    width: keysWidth,
    key,
  };
  const right = low ? keys.left - 10 : safe.left + safe.width;
  const top = safe.top + PROMPT + promptExtra(safe);
  const under = low ? bottom : keys.top;
  const room = under - top;
  const size = clamp(Math.min(room / SCENE, (right - safe.left) / 460), 0.6, 1.7);
  const y = top + Math.min(room - 74 * size, room * 0.72);
  return {
    size,
    clearing: clearingFrom(screen, y - 92 * size),
    track: {
      y,
      from: safe.left + 78 * size,
      to: right - 46 * size,
      left: 0,
      right: screen.width,
    },
    keys,
  };
}
