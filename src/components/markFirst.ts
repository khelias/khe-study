import { useGameStore } from '../stores/gameStore';
import { usePlaySessionStore } from '../stores/playSessionStore';

export const FIRST_MOVE_MARK = 'data-first-move';
export type End = 'from' | 'to';

/** Whether the hand is to be shown, for a view that marks where. */
export const useFirstMove = (): boolean => usePlaySessionStore((state) => state.firstMove);

/** The move has been made, and is not shown to this learner again. */
export function endFirstMove(): void {
  const { gameType, endFirstMove: end } = usePlaySessionStore.getState();
  end();
  if (gameType) useGameStore.getState().noteMoveShown(gameType);
}

export const NUDGE_MARK = 'data-nudge';
/**
 * Marks what a child who has stopped may tap to go on. Never the answer: a thing to take back, or play
 * once all is laid. With a second mark, `to`, the hand pulls the first one there.
 */
export const markNudge = (is: boolean, end: End = 'from'): { [NUDGE_MARK]?: End } =>
  is ? { [NUDGE_MARK]: end } : {};

/** Stays bright by the hand: what is asked. */
export const FIRST_MOVE_ASKS = 'data-first-move-asks';
export const markAsked = { [FIRST_MOVE_ASKS]: true } as const;

/** On a move of several taps: the hand stays for the next one when this is touched. */
export const FIRST_MOVE_GOES_ON = 'data-first-move-goes-on';

/**
 * Marks what the hand takes or taps (`from`), or where it takes it (`to`). The hand goes at the first
 * touch, unless the marked move `goesOn` with another tap.
 */
export const markFirst = (
  is: boolean,
  end: End = 'from',
  goesOn = false,
): { [FIRST_MOVE_MARK]?: End; [FIRST_MOVE_GOES_ON]?: true } =>
  is ? { [FIRST_MOVE_MARK]: end, ...(goesOn && { [FIRST_MOVE_GOES_ON]: true as const }) } : {};
