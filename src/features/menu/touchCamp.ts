import type { CampTouch } from '../../components/camp/Camp';
import { playSinger, playSound } from '../../engine/audio';
import { isSinger } from '../../engine/songTrain';
import { hopAndCall } from '../../games/lallipall/sounds';

/** What is heard when one in the camp is touched: its note from the song train, or a hop from one that has none. */
export function touchCamp(who: Parameters<CampTouch>[0], soundEnabled: boolean): void {
  if (who === 'him') hopAndCall(soundEnabled);
  else if (isSinger(who)) playSinger(who, soundEnabled);
  else playSound('hop', soundEnabled);
}
