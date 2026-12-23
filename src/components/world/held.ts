import { createContext, useContext } from 'react';

/** True while a sheet lies over the game: what lives in it stands still. */
export const HeldContext = createContext(false);
export const useHeld = (): boolean => useContext(HeldContext);
