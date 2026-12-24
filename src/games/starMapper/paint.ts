/**
 * The layer over the sky and the camp: the figures, the glow of their stars, the lines, and the sparks
 * and the hand that show which way to turn. The game loop paints it on every frame.
 */
import {
  bvToRgb,
  easeOut,
  skyMatrix,
  applyMat3,
  equatorialVector,
  type Camera,
  type Vec3,
} from './sky/astro';
import { BRIGHT_STARS } from './sky/brightStars';
import type { SkyFigure } from './sky/figure';
import { fitSimilarity, type Point } from './sky/frame';
import {
  between,
  fitInto,
  homeOf,
  horizonY,
  onStage,
  wayTo,
  type Box,
  type Stage,
} from './sky/stage';
import { figureFrame, figurePicture, FINGERTIP, HAND_URL, STAR_PICTURES } from './pictures';

export type Phase = 'rise' | 'seek' | 'fit' | 'home';

/** Seconds: the figure comes up from the camp; its stars catch it one by one, this long after each other. */
export const RISE = 1.3;
export const CATCH = { first: 0.35, each: 0.13 };

export interface Shown {
  stage: Stage;
  camera: Camera;
  /** Seconds since the game began and since the phase did. */
  time: number;
  since: number;
  phase: Phase;
  figure: SkyFigure;
  /** It is held over the camp, not looked for. */
  held: boolean;
  near: number;
  /** How brightly the figure's own stars are lit before it is home. */
  lit: number;
  /** In a finding task: every figure that may be meant, and whether lines join their stars. */
  among: readonly SkyFigure[];
  joined: boolean;
  wrong: SkyFigure | null;
  sparks: boolean;
  /** Seconds the hand has been showing, or null. */
  hand: number | null;
  /** Where a figure at home has room beside its card, and when each star was last played. */
  room: Box | null;
  struck: readonly number[];
  /** Two directions a meteor flies between, and how far it is, 0 to 1. */
  meteor: { from: Vec3; to: Vec3; at: number } | null;
  /** Minu taevas: the figures found, all in their places. */
  found: readonly SkyFigure[];
  /** Less motion. */
  still: boolean;
  /** The sky behind has no stars of its own (no WebGL), so they are drawn here, at this moment. */
  starsAt: number | null;
}

/** The night's own colours, on the canvas only (ADR 0007). */
const LIGHT = {
  star: '255,220,130', // design-lint-allow palette: a lit star, ADR-0007
  pale: '225,238,255', // design-lint-allow palette: a star that stands out, ADR-0007
  line: 'rgba(190,218,255,.45)', // design-lint-allow palette: a figure's lines, ADR-0007
  bright: '#cfe3ff', // design-lint-allow palette: a named figure's lines, ADR-0007
  ring: '#eaf4ff', // design-lint-allow palette: where the figure wants a star, ADR-0007
  warm: '#ffd76a', // design-lint-allow palette: the same when it is near, ADR-0007
};

const sprites = new Map<string, HTMLCanvasElement>();
function sprite(rgb: string): HTMLCanvasElement {
  const made = sprites.get(rgb);
  if (made) return made;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const g = canvas.getContext('2d');
  if (g) {
    const glow = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    glow.addColorStop(0, `rgba(${rgb},1)`);
    glow.addColorStop(0.22, `rgba(${rgb},1)`);
    glow.addColorStop(0.28, `rgba(${rgb},.32)`);
    glow.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = glow;
    g.fillRect(0, 0, 64, 64);
  }
  sprites.set(rgb, canvas);
  return canvas;
}

function paintGlow(
  g: CanvasRenderingContext2D,
  [x, y]: Point,
  r: number,
  alpha: number,
  rgb = LIGHT.star,
): void {
  if (alpha <= 0) return;
  g.globalAlpha = Math.min(1, alpha);
  g.drawImage(sprite(rgb), x - r, y - r, r * 2, r * 2);
  g.globalAlpha = 1;
}

const toPoint = ({ x, y }: { x: number; y: number }): Point => [x, y];

/** Where the figure is held on the screen: as it stands at home, whichever way the sky is turned. */
export function heldPoints(figure: SkyFigure, stage: Stage, fov: number): Point[] {
  const at = onStage({ ...homeOf(figure, stage), fov }, stage);
  return figure.stars.map((star) => toPoint(at(star)));
}

/** Paints the frame, and returns where the figure's stars are drawn. */
export function paintNight(g: CanvasRenderingContext2D, shown: Shown): Point[] {
  const { stage, camera, time, since, phase, figure, near, still } = shown;
  const { width, height, middle } = stage;
  const large = width > 700 && height > 600 ? 1.3 : 1;
  const at = onStage(camera, stage);
  const ms = time * 1000;

  const glow = (point: Point, r: number, alpha: number, rgb?: string) =>
    paintGlow(g, point, r, alpha, rgb);
  const join = (one: SkyFigure, points: readonly (Point | null)[], color: string, wide: number) => {
    g.strokeStyle = color;
    g.lineWidth = wide;
    g.beginPath();
    for (const [a, b] of one.lines) {
      const [from, to] = [points[a], points[b]];
      if (!from || !to) continue;
      g.moveTo(...from);
      g.lineTo(...to);
    }
    g.stroke();
  };
  /** Null for a star behind the child. */
  const inSky = ({ stars }: SkyFigure) =>
    stars.map((star) => {
      const p = at(star);
      return p.visible ? toPoint(p) : null;
    });

  g.clearRect(0, 0, width, height);
  g.lineCap = g.lineJoin = 'round';
  if (shown.starsAt !== null) paintStars(g, shown.starsAt, at, stage, horizonY(camera, stage));

  if (shown.meteor) {
    const { from, to, at: way } = shown.meteor;
    const [a, b] = [at(from), at(to)];
    if (a.visible && b.visible) {
      const head: Point = [a.x + (b.x - a.x) * way, a.y + (b.y - a.y) * way];
      for (let i = 0; i < 9; i++) {
        const back = Math.max(0, way - i * 0.03);
        const point: Point = [a.x + (b.x - a.x) * back, a.y + (b.y - a.y) * back];
        glow(i === 0 ? head : point, (9 - i) * large, 0.9 - i * 0.09, LIGHT.pale);
      }
    }
  }

  for (const one of shown.found) {
    const points = inSky(one);
    const seen = points.filter((point) => point !== null);
    const whole = seen.length === points.length;
    if (whole && figurePicture(one.id)) {
      drawFigure(g, one, seen, 1, 1, figureFrame(ms + one.radius * 900, still));
    } else join(one, points, LIGHT.bright, 2);
    for (const point of seen) glow(point, 13 * large, 0.9);
  }

  for (const one of shown.among) {
    const points = inSky(one);
    if (shown.joined) join(one, points, LIGHT.line, 2);
    for (const point of points) if (point) glow(point, 11 * large, 1, LIGHT.pale);
  }

  const caught = phase === 'fit' || phase === 'home';
  const own = figure.stars.map(at);
  const pulse = still ? 0 : 2;
  const caughtAt = (i: number) => CATCH.first + i * CATCH.each;
  if (shown.found.length === 0 && phase !== 'home') {
    own.forEach((p, i) => {
      if (!p.visible) return;
      if (phase === 'fit' && since > caughtAt(i)) glow(toPoint(p), 21 * large, 1);
      else glow(toPoint(p), (13 + pulse * Math.sin(ms / 300 + i)) * large, caught ? 1 : shown.lit);
    });
  }
  if (shown.wrong) join(shown.wrong, inSky(shown.wrong), LIGHT.bright, 2.5);

  let points: Point[] = own.map(toPoint);
  if (shown.held || caught) {
    const at0 = heldPoints(figure, stage, camera.fov);
    const up = phase === 'rise' && !still ? easeOut(Math.min(1, since / RISE)) : 1;
    const bob = phase === 'home' && !still ? Math.sin(ms / 500) * 4 : 0;
    const size = 0.35 + 0.65 * up;
    points = at0.map(([x, y]) => [
      width / 2 + (x - width / 2) * size,
      middle + (y - middle) * size + (1 - up) * height * 0.42,
    ]);
    if (phase === 'home' && shown.room) {
      const toRoom = fitInto(cornersOf(figure, points), shown.room, 1.25);
      const there = still ? 1 : easeOut(Math.min(1, since / 0.7));
      points = between(points, points.map(toRoom), there);
    }
    points = points.map(([x, y]) => [x, y + bob]);

    const solid =
      phase === 'home'
        ? 1
        : phase === 'fit'
          ? easeOut(Math.min(1, Math.max(0, (since - 0.25) / 0.7)))
          : 0;
    const frame = phase === 'home' ? figureFrame(ms, still) : 0;
    if (figurePicture(figure.id)) drawFigure(g, figure, points, solid, 0.72 + 0.28 * near, frame);
    else join(figure, points, LIGHT.bright, 3);

    if (!caught) {
      g.globalAlpha = 0.95;
      g.strokeStyle = near > 0.75 ? LIGHT.warm : LIGHT.ring;
      g.lineWidth = 2;
      for (const [x, y] of points) {
        g.beginPath();
        g.arc(x, y, 7 * large, 0, 7);
        g.stroke();
      }
      g.globalAlpha = 1;
    } else if (phase === 'home') {
      points.forEach((point, i) => {
        const rung = Math.max(0, 1 - (time - (shown.struck[i] ?? -9)) / 0.45);
        glow(point, (14 + 24 * rung) * large, 0.9);
      });
    }
  }

  const way = wayTo(camera, figure);
  if (shown.sparks) {
    const reach = Math.min(width, height) * 0.44;
    for (let i = 0; i < 7; i++) {
      // Without motion they stand in a row that grows brighter towards the stars.
      const t = still ? (i + 1) / 8 : (ms / 1500 + i / 7) % 1;
      const far = 30 + t * reach;
      glow(
        [width / 2 + way[0] * far, middle + way[1] * far],
        9 * large,
        still ? t : Math.sin(t * Math.PI),
      );
    }
  }
  if (shown.hand !== null) paintHand(g, shown.hand, way, stage, still);
  return points;
}

/** The corners of its picture where that lies on its stars, or the stars alone where there is none. */
function cornersOf({ id, plane }: SkyFigure, points: readonly Point[]): readonly Point[] {
  const picture = figurePicture(id);
  if (!picture) return points;
  const { a, b, e, f } = fitSimilarity(plane, points);
  const [left, top, width, height] = picture.place;
  return [
    [left, top],
    [left + width, top],
    [left, top + height],
    [left + width, top + height],
  ].map(([x = 0, y = 0]) => [a * x - b * y + e, b * x + a * y + f] as const);
}

/** The figure's picture laid on its stars: glass until `solid` is 1. */
function drawFigure(
  g: CanvasRenderingContext2D,
  { id, plane }: SkyFigure,
  points: readonly Point[],
  solid: number,
  alpha: number,
  frame: number,
): void {
  const { a, b, e, f } = fitSimilarity(plane, points);
  g.save();
  g.transform(a, b, -b, a, e, f);
  for (const [glass, seen] of [
    [true, alpha * (1 - solid)],
    [false, solid],
  ] as const) {
    const picture = figurePicture(id, glass);
    const image = picture && seen > 0 ? STAR_PICTURES.image(picture.url) : undefined;
    if (!picture || !image) continue;
    const [left, top, width, height, frames] = picture.place;
    const cell = image.naturalWidth / frames;
    g.globalAlpha = seen;
    const from = Math.min(frame, frames - 1) * cell;
    g.drawImage(image, from, 0, cell, image.naturalHeight, left, top, width, height);
  }
  g.restore();
}

/** Made when they are first drawn, since most screens never do. */
let bright: { v: Vec3; mag: number }[] | undefined;
const PLAIN_STAR = bvToRgb(0.3)
  .map((part) => Math.round(part * 255))
  .join(',');

function paintStars(
  g: CanvasRenderingContext2D,
  utcMs: number,
  at: ReturnType<typeof onStage>,
  { width, height }: Stage,
  horizon: number,
): void {
  const matrix = skyMatrix(utcMs);
  // The wood on the far shore is as high as this over the horizon.
  const lowest = Math.min(height, horizon - 60);
  bright ??= [...BRIGHT_STARS.values()].map(({ ra, dec, mag }) => ({
    v: equatorialVector(ra, dec),
    mag,
  }));
  for (const { v, mag } of bright) {
    const { x, y, visible } = at(applyMat3(matrix, v));
    if (!visible || x < 0 || x > width || y < 0 || y > lowest) continue;
    paintGlow(g, [x, y], Math.max(1.4, (3.6 - 0.55 * mag) * 2.6), 1.2 - mag * 0.14, PLAIN_STAR);
  }
}

/** The hand drags the sky the way that brings the stars to the figure, and lets go. */
function paintHand(
  g: CanvasRenderingContext2D,
  seconds: number,
  [wx, wy]: Point,
  { width, height, middle }: Stage,
  still: boolean,
): void {
  const image = STAR_PICTURES.image(HAND_URL);
  if (!image) return;
  const t = still ? 0.5 : (seconds % 2.2) / 1.6;
  const along = (t < 1 ? (still ? t : easeOut(t)) : 1) - 0.5;
  const reach = Math.min(width, height) * 0.5;
  const size = 64;
  const x = width / 2 - wx * reach * along - size * FINGERTIP.x;
  const y = middle - wy * reach * along - size * FINGERTIP.y + 30;
  g.globalAlpha = still ? 1 : t > 1 ? Math.max(0, 1 - (t - 1) * 3) : Math.min(1, t * 8);
  g.drawImage(image, x, y, size, (size * image.naturalHeight) / image.naturalWidth);
  g.globalAlpha = 1;
}
