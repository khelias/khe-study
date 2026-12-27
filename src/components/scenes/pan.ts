/**
 * How a scene wider than the screen is moved by the finger: it stays under it, goes on with its speed, gives way at an
 * edge and can be caught again on its way. In the scene's own units, so that it is the same on every screen.
 */
import { createContext } from 'react';
import { clamp } from '../../utils/clamp';

/** Seconds a spring takes to its end: after an arrow or towards a new thing, and after a flick. */
const GLIDE = 0.55;
const FLICK = 0.7;
/** How far a flick goes on, in seconds of its speed; and how old a move still counts as speed. */
const THROW = 0.35;
const RECENT_MS = 90;
/** How fast it goes by itself while food is held at the screen's edge. */
const EDGE_SPEED = 300;
/** The most it gives way past an edge. */
const GIVES = 70;

/** Past an edge it follows the finger less and less. */
export const givesWay = (past: number): number =>
  (Math.sign(past) * (Math.abs(past) * GIVES * 0.55)) / (GIVES + 0.55 * Math.abs(past));

/** One step of a spring that does not overshoot. */
export function springStep(
  { at, speed }: { at: number; speed: number },
  to: number,
  takes: number,
  seconds: number,
): { at: number; speed: number } {
  const w = (2 * Math.PI) / takes;
  const off = at - to;
  const b = speed + w * off;
  const fades = Math.exp(-w * seconds);
  return { at: to + (off + b * seconds) * fades, speed: (b - w * (off + b * seconds)) * fades };
}

export class Pan {
  /** How far to the right the scene is seen now. */
  at = 0;
  private speed = 0;
  private from = 0;
  private to = 0;
  private frame = 0;
  private layer: HTMLElement | null = null;
  private calm = false;
  private pushed: -1 | 0 | 1 = 0;
  private placed = false;
  private held: { x: number; at: number } | null = null;
  private moves: { x: number; ms: number }[] = [];
  private readonly onMove: (at: number) => void;

  constructor(onMove: (at: number) => void) {
    this.onMove = onMove;
  }

  attach(layer: HTMLElement | null): void {
    this.layer = layer;
    this.show(this.at);
  }

  /** Between which places it can be seen; the same twice when all of it is on the screen. */
  room(from: number, to: number, calm: boolean): void {
    this.from = from;
    this.to = to;
    this.calm = calm;
    const inside = clamp(this.at, from, to);
    // Where it is on its way to is still there: the panel under it has only grown or shrunk.
    if (inside === this.at) return;
    if (this.placed) this.go(inside);
    else this.show(inside);
  }

  /** Whether there is more of it than the screen shows. */
  get movable(): boolean {
    return this.from !== this.to;
  }

  /** It has been seen where it is, so from now on it does not jump. */
  seen(): void {
    this.placed = true;
  }

  /** To that place by itself. */
  go(place: number, takes = GLIDE): void {
    const target = clamp(place, this.from, this.to);
    this.stop(this.speed);
    if (this.calm) {
      this.show(target);
      return;
    }
    this.run((seconds) => {
      const next = springStep({ at: this.at, speed: this.speed }, target, takes, seconds);
      const there = Math.abs(next.at - target) < 0.3 && Math.abs(next.speed) < 4;
      this.speed = there ? 0 : next.speed;
      this.show(there ? target : next.at);
      return !there;
    });
  }

  /** The finger has it. `x` is in the scene's units. */
  hold(x: number): void {
    this.stop();
    this.held = { x, at: this.at };
    this.moves = [];
  }

  drag(x: number, ms: number): void {
    if (!this.held) return;
    const at = this.held.at + this.held.x - x;
    const inside = clamp(at, this.from, this.to);
    this.moves = [...this.moves.filter((one) => ms - one.ms < RECENT_MS), { x, ms }];
    this.show(inside + givesWay(at - inside));
  }

  letGo(ms: number): void {
    if (!this.held) return;
    this.held = null;
    const recent = this.moves.filter((one) => ms - one.ms < RECENT_MS);
    const [first, last] = [recent[0], recent[recent.length - 1]];
    const seconds = first && last ? (last.ms - first.ms) / 1000 : 0;
    this.speed = first && last && seconds > 0.01 ? (first.x - last.x) / seconds : 0;
    this.go(this.at + (this.calm ? 0 : this.speed * THROW), FLICK);
  }

  /** Something is held at the screen's right edge, its left one, or no longer at any. */
  edge(way: -1 | 0 | 1): void {
    if (way === this.pushed) return;
    this.pushed = way;
    this.stop();
    if (way === 0) return;
    this.run((seconds) => {
      const next = clamp(this.at + way * EDGE_SPEED * seconds, this.from, this.to);
      this.show(next);
      return way > 0 ? next < this.to : next > this.from;
    });
  }

  stop(speed = 0): void {
    cancelAnimationFrame(this.frame);
    this.speed = speed;
  }

  private run(step: (seconds: number) => boolean): void {
    let last = performance.now();
    const tick = (now: number) => {
      const seconds = clamp(now - last, 0, 50) / 1000;
      last = now;
      if (step(seconds)) this.frame = requestAnimationFrame(tick);
    };
    this.frame = requestAnimationFrame(tick);
  }

  private show(at: number): void {
    this.at = at;
    // What goes along with the child is moved back by as much (`.scene-follows`).
    this.layer?.style.setProperty('--pan', String(at));
    this.onMove(at);
  }
}

/** For what stands in the scene and goes along; null in one that does not move. */
export const PanContext = createContext<Pan | null>(null);
