import { callOut } from '../../components/animals/voices';
import type { CampTouch } from '../../components/camp/Camp';
import { playSound } from '../../engine/audio';
import { hopAndCall } from '../../games/lallipall/sounds';

/** What is heard when one in the camp is touched: its voice, or a hop from one that has none. */
export function touchCamp(who: Parameters<CampTouch>[0], soundEnabled: boolean): void {
  if (who === 'him') hopAndCall(soundEnabled);
  else if (!callOut(who, soundEnabled)) playSound('hop', soundEnabled);
}
