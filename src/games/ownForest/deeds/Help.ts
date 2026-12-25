/** Draft: what a help brings to the book, told on the card at its end. */
import { createContext } from 'react';
import type { Part } from './pages';

export interface Gain {
  id: string;
  part: Part;
}
export const GainContext = createContext<Gain | null>(null);
/** Whether the app may be heard. */
export const SoundContext = createContext(true);
