import { GAME_CONFIG, MECHANICS } from './data';

/** The drawn thing a game or a mechanic's card is shown by; a variant finds its mechanic's. */
export const menuObject = (id: string): string =>
  (MECHANICS[id]?.thing ?? GAME_CONFIG[id]?.mechanic ?? id).replace(/_/g, '-');
