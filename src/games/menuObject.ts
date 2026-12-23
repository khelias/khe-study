import { GAME_CONFIG } from './data';

/** The drawn thing a game or a mechanic's card is shown by; a variant finds its mechanic's. */
export const menuObject = (id: string): string =>
  (GAME_CONFIG[id]?.mechanic ?? id).replace(/_/g, '-');
