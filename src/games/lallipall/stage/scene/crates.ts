/** What the crates of each place are made of: whole, cracked, and the pieces they fly to. */
import type { MeshStandardMaterial } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Place } from '../../tracks';
import { CRATE } from '../measures';
import type { Wear } from '../sim';
import { clay, painted } from './clay';

type Paint = CanvasRenderingContext2D;
/** The side of a crate as it is painted, in pixels. */
const SIDE = 256;

const line = (paint: Paint, points: readonly (readonly [number, number])[]) => {
  paint.beginPath();
  points.forEach(([x, y], i) => (i === 0 ? paint.moveTo(x, y) : paint.lineTo(x, y)));
  paint.stroke();
};
const dot = (paint: Paint, x: number, y: number, r: number, color: string) => {
  paint.fillStyle = color;
  paint.beginPath();
  paint.arc(x, y, r, 0, Math.PI * 2);
  paint.fill();
};
/** Dots strewn over the side, the same each time. */
const strew = (many: number, put: (x: number, y: number, i: number) => void) => {
  for (let i = 0; i < many; i++) put((i * 97.3) % SIDE, (i * 151.7 + (i % 7) * 13) % SIDE, i);
};

const wood = (paint: Paint) => {
  paint.fillStyle = '#d7994f';
  paint.fillRect(0, 0, SIDE, SIDE);
  paint.fillStyle = '#c08340';
  for (const y of [84, 168]) paint.fillRect(0, y, SIDE, 7);
  paint.strokeStyle = 'rgb(150 92 40 / 35%)';
  paint.lineWidth = 3;
  for (const y of [40, 60, 112, 140, 196, 218])
    line(paint, [
      [30, y],
      [110, y + 5],
      [226, y - 2],
    ]);
  paint.strokeStyle = '#a86d31';
  paint.lineWidth = 40;
  paint.strokeRect(12, 12, SIDE - 24, SIDE - 24);
  paint.lineWidth = 30;
  line(paint, [
    [28, 228],
    [228, 28],
  ]);
  for (const x of [16, 240]) for (const y of [16, 240]) dot(paint, x, y, 7, '#6f4520');
  // Moss that hangs over the upper edge, with berries in it.
  strew(26, (x, _, i) => dot(paint, x, 6 + (i % 4) * 7, 20 - (i % 4) * 3, '#7fa045'));
  strew(18, (x, _, i) => dot(paint, x + 9, 4 + (i % 3) * 8, 11, '#96b957'));
  for (const [x, y] of [
    [58, 26],
    [76, 34],
    [172, 22],
  ] as const)
    dot(paint, x, y, 9, '#d2382f');
};

const ice = (paint: Paint) => {
  const shade = paint.createLinearGradient(0, 0, SIDE, SIDE);
  shade.addColorStop(0, '#d9f3fb');
  shade.addColorStop(0.55, '#8fcbe2');
  shade.addColorStop(1, '#6db4d3');
  paint.fillStyle = shade;
  paint.fillRect(0, 0, SIDE, SIDE);
  // A fish that was frozen in, with a round eye.
  paint.fillStyle = '#ef8f3a';
  paint.beginPath();
  paint.ellipse(118, 136, 62, 36, 0, 0, Math.PI * 2);
  paint.fill();
  paint.beginPath();
  paint.moveTo(168, 136);
  paint.lineTo(214, 102);
  paint.lineTo(214, 170);
  paint.fill();
  paint.fillStyle = '#fff1dc';
  for (const x of [112, 140]) paint.fillRect(x, 106, 9, 60);
  dot(paint, 84, 126, 13, '#ffffff');
  dot(paint, 82, 127, 6, '#1d1512');
  paint.strokeStyle = 'rgb(255 255 255 / 75%)';
  paint.lineWidth = 16;
  paint.strokeRect(10, 10, SIDE - 20, SIDE - 20);
  paint.lineWidth = 12;
  line(paint, [
    [40, 96],
    [96, 40],
  ]);
  line(paint, [
    [44, 128],
    [66, 106],
  ]);
  strew(9, (x, y, i) => dot(paint, x, y, 4 + (i % 3) * 2, 'rgb(255 255 255 / 55%)'));
};

const sand = (paint: Paint) => {
  paint.fillStyle = '#e6c37e';
  paint.fillRect(0, 0, SIDE, SIDE);
  paint.fillStyle = 'rgb(196 148 78 / 45%)';
  for (const y of [78, 168]) paint.fillRect(0, y, SIDE, 9);
  strew(150, (x, y, i) => dot(paint, x, y, 2 + (i % 3), i % 2 ? '#d2a75c' : '#f5dca4'));
  // The gate of a castle, and a shell over it.
  paint.fillStyle = '#a9793a';
  paint.beginPath();
  paint.arc(128, 172, 38, Math.PI, 0);
  paint.lineTo(166, 256);
  paint.lineTo(90, 256);
  paint.fill();
  paint.fillStyle = '#fff1e0';
  paint.beginPath();
  paint.arc(128, 96, 32, Math.PI, 0);
  paint.lineTo(128, 116);
  paint.fill();
  paint.strokeStyle = '#e39a86';
  paint.lineWidth = 5;
  for (const x of [106, 128, 150])
    line(paint, [
      [128, 114],
      [x, 68],
    ]);
};

const PAINTS = { bog: wood, ice, beach: sand };
const CRACKS = { bog: '#4b2c12', ice: '#ffffff', beach: '#8a5f28' };
const crack = (paint: Paint, color: string) => {
  paint.strokeStyle = color;
  paint.lineJoin = 'round';
  for (const [wide, ...points] of [
    [11, [140, 0], [118, 52], [150, 96], [112, 142], [138, 196], [104, 256]],
    [8, [150, 96], [200, 118], [256, 104]],
    [8, [112, 142], [62, 128], [30, 168], [0, 160]],
    [6, [138, 196], [184, 206], [212, 256]],
  ] as [number, ...[number, number][]][]) {
    paint.lineWidth = wide;
    line(paint, points);
  }
};

/** A question mark, drawn and not written, since the letters may not be there yet. */
const asks = (paint: Paint, color: string, wide: number) => {
  paint.strokeStyle = color;
  paint.lineWidth = wide;
  paint.lineCap = paint.lineJoin = 'round';
  paint.beginPath();
  paint.arc(128, 100, 36, Math.PI * 1.05, Math.PI * 2.35);
  paint.quadraticCurveTo(128, 136, 128, 158);
  paint.stroke();
  dot(paint, 128, 194, wide * 0.62, color);
};
const surprise = (paint: Paint) => {
  paint.fillStyle = '#ffc62e';
  paint.fillRect(0, 0, SIDE, SIDE);
  paint.strokeStyle = '#f08a1d';
  paint.lineWidth = 34;
  paint.strokeRect(10, 10, SIDE - 20, SIDE - 20);
  for (const x of [26, 230]) for (const y of [26, 230]) dot(paint, x, y, 8, '#fff3c9');
  asks(paint, '#9c4d09', 38);
  asks(paint, '#ffffff', 26);
};

const ROUGH: Readonly<Record<Place, number>> = { bog: 0.8, ice: 0.12, beach: 1 };
const ROUND: Readonly<Record<Place, number>> = { bog: 0.035, ice: 0.09, beach: 0.13 };
const lights = (stuff: MeshStandardMaterial): MeshStandardMaterial => {
  const lit = stuff.clone();
  lit.emissive.set('#ff9d00');
  lit.emissiveIntensity = 0.5;
  return lit;
};

type Worn = Exclude<Wear, 'broken'>;
/** A crate of a place: its shape, and its stuff by its wear, `lit` for one that will be hit. */
export function crateOf(place: Place) {
  const stuff = (cracked: boolean) =>
    clay('#ffffff', {
      roughness: ROUGH[place],
      map: painted(SIDE, SIDE, (paint) => {
        PAINTS[place](paint);
        if (cracked) crack(paint, CRACKS[place]);
      }),
    });
  const [whole, cracked] = [stuff(false), stuff(true)];
  const asking = clay('#ffffff', {
    roughness: 0.6,
    map: painted(SIDE, SIDE, surprise),
  });
  return {
    box: mergeVertices(new RoundedBoxGeometry(CRATE, CRATE, CRATE, 2, ROUND[place])),
    plain: { whole, cracked, asking } as Readonly<Record<Worn | 'asking', MeshStandardMaterial>>,
    lit: { whole: lights(whole), cracked: lights(cracked), asking: lights(asking) } as Readonly<
      Record<Worn | 'asking', MeshStandardMaterial>
    >,
  };
}

/** The pieces of a broken one: how large, and in which colours. */
export const PIECES: Readonly<
  Record<
    Place,
    { sizes: readonly (readonly [number, number, number])[]; shades: readonly string[] }
  >
> = {
  bog: {
    sizes: [
      [0.12, 0.26, 0.9],
      [0.9, 0.26, 0.12],
      [0.12, 0.2, 0.62],
    ],
    shades: ['#d7994f', '#a86d31', '#e6b878'],
  },
  ice: {
    sizes: [
      [0.42, 0.3, 0.2],
      [0.24, 0.5, 0.22],
      [0.3, 0.2, 0.36],
    ],
    shades: ['#c6e7f1', '#8fcbe2', '#ffffff'],
  },
  beach: {
    sizes: [
      [0.34, 0.26, 0.32],
      [0.22, 0.2, 0.24],
      [0.16, 0.16, 0.16],
    ],
    shades: ['#e6c37e', '#d2a75c', '#f5dca4'],
  },
};
