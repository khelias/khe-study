/**
 * The screen the sky is turned on: a figure is held still in the middle of the room under the bar, and
 * the sky, at its real scale, goes by behind it.
 */
import { clamp } from '../../../utils/clamp';
import {
  angleBetween,
  cameraFacing,
  focalPx,
  horizontalToVector,
  projector,
  unproject,
  vectorToHorizontal,
  wrap360,
  yawDelta,
  type Camera,
  type ScreenPoint,
  type Vec3,
} from './astro';
import type { SkyFigure } from './figure';
import { figurePicture } from '../pictures';
import { applySimilarity, fitSimilarity, toPoint, type Point } from './frame';

const RAD = Math.PI / 180;

export interface Stage {
  width: number;
  height: number;
  /** Where the bar ends. */
  top: number;
  /** The point the camera looks at, from the top. */
  middle: number;
}

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** A phone on its side. */
const LOW = 480;
const PITCH = { least: 4, most: 86 };
/** Within this many degrees of its stars a figure is home. */
export const HOME_WITHIN = 5;

export function layStage(width: number, height: number, top: number): Stage {
  const from = top + 12;
  return { width, height, top, middle: Math.min(height * 0.5, from + (height - from) * 0.44) };
}

/** The view in which a figure takes most of the narrow side, so that its stars are far apart. */
export function fovFor(radius: number, { width, height, top }: Stage): number {
  const upright = width < height;
  const room = Math.min(width * 0.8, (height - top - 90) * (height < LOW ? 0.78 : 0.62));
  const perDegree = room / (2 * radius);
  const fov = (2 * Math.atan(height / 2 / (perDegree / RAD))) / RAD;
  return upright ? clamp(fov, 48, 84) : clamp(fov, 40, 66);
}

/** How near the screen's side a figure's picture comes. */
const SIDE = 6;
/** Along the edge of a picture's box, in shares of it, with the corners cut, where no figure reaches. */
const EDGE: readonly Point[] = [
  [0, 0.15],
  [0, 0.85],
  [1, 0.15],
  [1, 0.85],
  [0.15, 0],
  [0.85, 0],
  [0.15, 1],
  [0.85, 1],
];

/** The camera under which the figure stands on its own stars. */
export const facing = ({ centre, radius }: SkyFigure, stage: Stage): Camera =>
  cameraFacing(centre, fovFor(radius, stage));

/** The same, far enough back for the whole picture. */
export function homeOf(figure: SkyFigure, stage: Stage): Camera {
  const home = facing(figure, stage);
  const place = figurePicture(figure.id, true)?.place;
  if (!place) return home;
  const stars = figure.stars.map(onStage(home, stage)).map(toPoint);
  const onStars = fitSimilarity(figure.plane, stars);
  const [left, top, width, height] = place;
  const middle = stage.width / 2;
  const reach = Math.max(
    ...EDGE.map(([x, y]) => {
      const [across] = applySimilarity(onStars, [left + x * width, top + y * height]);
      return Math.abs(across - middle);
    }),
  );
  const back = Math.max(1, reach / (middle - SIDE));
  return { ...home, fov: (2 * Math.atan(Math.tan((home.fov * RAD) / 2) * back)) / RAD };
}

/** Where a direction is on the stage. */
export function onStage(
  camera: Camera,
  { width, height, middle }: Stage,
): (v: Vec3) => ScreenPoint {
  const project = projector(camera, width, height);
  const down = middle - height / 2;
  return (v) => {
    const at = project(v);
    return { ...at, y: at.y + down };
  };
}

export const horizonY = (camera: Camera, { height, middle }: Stage): number =>
  middle + Math.tan(camera.pitch * RAD) * focalPx(camera, height);

export const degreesPerPx = (camera: Camera, { height }: Stage): number =>
  Math.atan(1 / focalPx(camera, height)) / RAD;

export const turned = (camera: Camera, yaw: number, pitch: number): Camera => ({
  ...camera,
  yaw: wrap360(camera.yaw + yaw),
  pitch: clamp(camera.pitch + pitch, PITCH.least, PITCH.most),
});

/** How far a finger that moved this much turns the sky, in degrees: what it holds stays under it. */
export function turnOf(camera: Camera, dx: number, dy: number, stage: Stage) {
  const each = degreesPerPx(camera, stage);
  return { yaw: (-dx * each) / Math.max(0.3, Math.cos(camera.pitch * RAD)), pitch: dy * each };
}

export const awayFrom = (camera: Camera, { centre }: SkyFigure): number =>
  angleBetween(horizontalToVector(camera.pitch, camera.yaw), centre);

/** 1 when the figure is home, 0 from 40 degrees on. */
export const nearness = (away: number): number => Math.max(0, 1 - away / 40);

/** On the screen, which way its stars are: a vector of length 1. */
export function wayTo(camera: Camera, { centre }: SkyFigure): Point {
  const to = vectorToHorizontal(centre);
  const x = yawDelta(camera.yaw, to.az) * Math.cos(camera.pitch * RAD);
  const y = camera.pitch - to.alt;
  const length = Math.hypot(x, y) || 1;
  return [x / length, y / length];
}

/** What a tap means: the asked one if the finger is anywhere near it, else the nearest. */
export function pickAt(
  [x, y]: Point,
  figures: readonly SkyFigure[],
  askedId: string,
  camera: Camera,
  stage: Stage,
): SkyFigure | null {
  const { width, height, middle } = stage;
  const at = unproject(x, y - (middle - height / 2), camera, width, height);
  const reach = Math.max(3, 30 * degreesPerPx(camera, stage));
  const near = figures
    .map((figure) => ({ figure, off: angleBetween(at, figure.centre) - figure.radius }))
    .filter(({ off }) => off < reach)
    .sort((a, b) => a.off - b.off);
  return (near.find(({ figure }) => figure.id === askedId) ?? near[0])?.figure ?? null;
}

/** Turns points on the screen so that what they frame lies in the room, as large as it lets it be. */
export function fitInto(
  frame: readonly Point[],
  room: Box,
  most = Infinity,
): (point: Point) => Point {
  const xs = frame.map(([x]) => x);
  const ys = frame.map(([, y]) => y);
  const [left, right] = [Math.min(...xs), Math.max(...xs)];
  const [top, bottom] = [Math.min(...ys), Math.max(...ys)];
  const scale = Math.min(most, room.width / (right - left || 1), room.height / (bottom - top || 1));
  return ([x, y]) => [
    room.x + room.width / 2 + (x - (left + right) / 2) * scale,
    room.y + room.height / 2 + (y - (top + bottom) / 2) * scale,
  ];
}

export const between = (a: readonly Point[], b: readonly Point[], t: number): Point[] =>
  a.map(([x, y], i) => [x + (b[i]![0] - x) * t, y + (b[i]![1] - y) * t]);

/** The figure the camera has to turn least for. */
export const nearestTo = (camera: Camera, figures: readonly SkyFigure[]): SkyFigure | undefined =>
  [...figures].sort((a, b) => awayFrom(camera, a) - awayFrom(camera, b))[0];
