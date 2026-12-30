/** The rubber in him, the friends and the animals: a spring that is pushed, sways and comes to rest. */
import { clamp } from '../../../../utils/clamp';

export interface Spring {
  at: number;
  speed: number;
}
interface Rubber {
  stiff: number;
  damp: number;
  least: number;
  most: number;
}
/** In one longer step the stiffest of them would swing further each time instead of coming to rest. */
const STEP = 0.05;

/** Moves it on by so many seconds, towards `to`. */
export function sway(spring: Spring, rubber: Rubber, dt: number, to = 0): void {
  const steps = Math.max(1, Math.ceil(dt / STEP - 1e-9));
  const step = dt / steps;
  for (let i = 0; i < steps; i++) {
    spring.speed += ((to - spring.at) * rubber.stiff - spring.speed * rubber.damp) * step;
    spring.at = clamp(spring.at + spring.speed * step, rubber.least, rubber.most);
  }
}

export const RUBBER = {
  his: { stiff: 260, damp: 11, least: -0.3, most: 0.42 },
  animal: { stiff: 210, damp: 7, least: -0.4, most: 0.4 },
  friend: { stiff: 190, damp: 8, least: -0.4, most: 0.45 },
} satisfies Record<string, Rubber>;
