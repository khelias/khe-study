import { usePlaySessionStore } from '../stores/playSessionStore';

export const FIRST_MOVE_MARK = 'data-first-move';
export type End = 'from' | 'to';

/** Whether the hand is to be shown, for a view that marks where. */
export const useFirstMove = (): boolean => usePlaySessionStore((state) => state.firstMove);

/** Marks what the hand takes or taps (`from`), or where it takes it (`to`). */
export const markFirst = (is: boolean, end: End = 'from'): { [FIRST_MOVE_MARK]?: End } =>
  is ? { [FIRST_MOVE_MARK]: end } : {};
