/** What flies about for a moment: drops, grass, and the nuts a bee knocks loose. */
import type { RunEvent, RunState } from '../../engine/shapeDash';
import { drawPiece } from './pictures';

interface Bit {
  x: number;
  up: number;
  aside: number;
  rise: number;
  life: number;
  /** A nut's picture where there is none. */
  colour?: string;
}
export type Bits = Bit[];

const WATER = 'rgb(216 241 255)';
const GRASS = 'rgb(228 236 171)';
const GRAVITY = 700;

const scatter = (bits: Bits, x: number, up: number, colour: string, count: number): void => {
  for (let i = 0; i < count; i++) {
    const aside = (Math.random() - 0.5) * 260;
    bits.push({ x, up, aside, rise: 120 + Math.random() * 230, life: 0.7, colour });
  }
};

/** `lost` is how many nuts a bee took just now. */
export function throwBits(bits: Bits, event: RunEvent, { x, lift, mode }: RunState, lost: number) {
  if (event === 'splash') scatter(bits, x, 0, WATER, 14);
  if (event === 'jump' && mode === 'slide') scatter(bits, x - 20, lift, GRASS, 8);
  if (event !== 'sting') return;
  for (let i = 0; i < lost; i++) {
    bits.push({ x, up: lift + 30, aside: -60 - 60 * i, rise: 220 + 40 * i, life: 1.1 });
  }
}

export function moveBits(bits: Bits, dt: number): void {
  for (const bit of bits) {
    bit.life -= dt;
    bit.x += bit.aside * dt;
    bit.up += bit.rise * dt;
    bit.rise -= GRAVITY * dt;
  }
  const left = bits.filter(({ life }) => life > 0);
  bits.splice(0, bits.length, ...left);
}

export function drawBits(ctx: CanvasRenderingContext2D, bits: Bits): void {
  for (const { x, up, life, colour } of bits) {
    if (!colour) {
      drawPiece(ctx, 'nut', x, -up);
      continue;
    }
    ctx.globalAlpha = Math.min(1, life * 2);
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(x, -up, 4, 0, 2 * Math.PI);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
