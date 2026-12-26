/** What stands on a track, in the stuff of its place: stumps, floes or rocks, what throws him up, and walls. */
import {
  BoxGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  SphereGeometry,
  TorusGeometry,
  type Mesh,
  type MeshStandardMaterialParameters,
} from 'three';
import type { Bouncer, Dweller, Place, Stand, Wall } from '../../tracks';
import { CRATE, SHORE, WATER } from '../measures';
import { clay, painted, put } from './clay';

const SHORES: Readonly<Record<Place, string>> = {
  bog: '#83a34a',
  ice: '#f4f8fc',
  beach: '#ecd29b',
};

export function addStand(
  to: Group,
  place: Place,
  { x, z, radius, top }: Pick<Stand, 'x' | 'z' | 'radius' | 'top'>,
): void {
  const height = top - WATER + 1;
  const y = top - height / 2;
  if (place === 'ice') {
    const side = clay('#9fd0e2', { roughness: 0.25 });
    const block = new CylinderGeometry(radius, radius * 1.05, height, 40);
    put(to, block, [side, clay('#f7fbff'), side], x, y, z);
    const rim = new TorusGeometry(radius * 0.97, 0.09, 10, 40).rotateX(Math.PI / 2);
    put(to, rim, clay('#ffffff'), x, top - 0.05, z).scale.y = 1.1;
  } else {
    const wood = place === 'bog';
    const side = clay(wood ? '#8d6239' : '#9a948a');
    const lid = clay(wood ? '#e6bf86' : '#c9c1b2');
    const foot = radius * (wood ? 1.1 : 1.22);
    const block = new CylinderGeometry(radius, foot, height, wood ? 40 : 14);
    put(to, block, [side, lid, side], x, y, z);
    if (wood)
      for (const k of [0.3, 0.55, 0.8]) {
        const ring = new TorusGeometry(radius * k, 0.022, 6, 48).rotateX(Math.PI / 2);
        put(to, ring, clay('#c4935a'), x, top + 0.002, z);
      }
  }
  const wide = radius * (place === 'beach' ? 1.2 : 1.08);
  const shore = new TorusGeometry(wide, 0.2, 10, 40).rotateX(Math.PI / 2);
  put(to, shore, clay(SHORES[place]), x, WATER + 0.02, z).scale.y = 0.7;
}

/** A toadstool in the bog, a snow tube on the ice, a sunshade on the beach. */
export function makeBouncer(place: Place, { x, z, size: k }: Bouncer): Group {
  const bouncer = new Group();
  bouncer.position.set(x, WATER - 0.2, z);
  const part = (
    geometry: Parameters<typeof put>[1],
    color: string,
    y: number,
    more: MeshStandardMaterialParameters = {},
  ): Mesh => put(bouncer, geometry, clay(color, { roughness: 0.5, ...more }), 0, y * k);
  if (place === 'ice') {
    for (let i = 0; i < 8; i++) {
      const piece = new TorusGeometry(0.72 * k, 0.4 * k, 18, 8, Math.PI / 4)
        .rotateZ((i * Math.PI) / 4)
        .rotateX(Math.PI / 2);
      part(piece, i % 2 ? '#f6c343' : '#d2382f', 0.72);
    }
    part(new CylinderGeometry(0.5 * k, 0.5 * k, 0.3 * k, 24), '#2c7fb8', 0.78);
    part(new CylinderGeometry(k, 1.15 * k, 0.4 * k, 30), '#ffffff', 0.2);
  } else if (place === 'beach') {
    part(new CylinderGeometry(0.07 * k, 0.07 * k, 1.9 * k, 12), '#f7f1e4', 0.9);
    for (let i = 0; i < 10; i++) {
      const start = (i * Math.PI) / 5;
      const cloth = new SphereGeometry(1.22 * k, 6, 14, start, Math.PI / 5, 0, Math.PI / 2.1);
      part(cloth, i % 2 ? '#fff8ea' : '#e2662f', 1.02, { side: DoubleSide }).scale.y = 0.72;
    }
    part(new SphereGeometry(0.09 * k, 14, 10), '#e2662f', 1.92);
    part(new SphereGeometry(0.95 * k, 24, 10), SHORES.beach, 0.12).scale.y = 0.35;
  } else {
    part(new CylinderGeometry(0.38 * k, 0.52 * k, 1.2 * k, 24), '#fff1dc', 0.6);
    const cap = new SphereGeometry(1.15 * k, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2);
    part(cap, '#d2382f', 1.02).scale.y = 0.72;
    part(new CylinderGeometry(1.15 * k, 0.5 * k, 0.16 * k, 40), '#ffe9cc', 0.95);
    for (let i = 0; i < 12; i++) {
      const [round, down] = [i * 2.4, i ? 0.42 + (i % 3) * 0.36 : 0];
      const dot = new SphereGeometry((0.13 + (i % 4) * 0.025) * k, 14, 10);
      const spot = part(dot, '#fff8ea', 1.02 + Math.cos(down) * 1.15 * 0.72);
      spot.position.x = Math.sin(down) * Math.cos(round) * 1.15 * k;
      spot.position.z = Math.sin(down) * Math.sin(round) * 1.15 * k;
      spot.scale.y = 0.5;
    }
  }
  return bouncer;
}

/** What a wall is made of: its side, where it is cut, and its posts or its top. */
export const WALL_SHADES: Readonly<Record<Place, readonly [string, string, string]>> = {
  bog: ['#97683c', '#e6bf86', '#7a5330'],
  ice: ['#a9d8e8', '#c6e7f1', '#ffffff'],
  beach: ['#b8aa94', '#e2d6c0', '#8f836f'],
};

export function addWall(to: Group, place: Place, { x, z, half, top }: Wall): void {
  const [side, cut, post] = WALL_SHADES[place];
  if (place === 'ice') {
    const height = top - WATER;
    const [across, up] = [Math.round((half * 2) / 1.05), Math.ceil(height / 0.7)];
    const [wide, high] = [(half * 2) / across, height / up];
    for (let i = 0; i < across; i++)
      for (let j = 0; j < up; j++) {
        const color = (i + j) % 2 ? side : cut;
        const brick = new BoxGeometry(1.1, high * 0.95, wide * 0.96);
        const at = [x, WATER + high * (j + 0.5), z - half + wide * (i + 0.5)] as const;
        put(to, brick, clay(color, { roughness: 0.25 }), ...at);
      }
    put(to, new BoxGeometry(1.2, 0.14, half * 2 + 0.1), clay(post), x, top, z);
    return;
  }
  const r = 0.62;
  for (let y = top - r; y > WATER - r; y -= r * 1.9) {
    const log = new CylinderGeometry(r, r, half * 2, 28).rotateX(Math.PI / 2);
    put(to, log, [clay(side), clay(cut), clay(cut)], x, y, z);
  }
  for (const end of [-1, 1]) {
    const pole = new CylinderGeometry(0.16, 0.16, top + 1.4, 12);
    put(to, pole, clay(post), x - 0.75, top / 2 - 0.4, z + end * (half - 0.7));
  }
}

/** The little shore an animal stands on. */
export function addShore(to: Group, place: Place, { x, z }: Dweller): void {
  // On the ice a darker floe, or the white hare is lost on it.
  const ground = clay(place === 'ice' ? '#86b4c9' : SHORES[place]);
  const shore = put(to, new SphereGeometry(1.35, 32, 12), ground, x, SHORE - 0.26, z);
  shore.scale.y = 0.2;
}

export const crateGeometry = () => new BoxGeometry(CRATE, CRATE, CRATE);
export const crateWood = () =>
  clay('#ffffff', {
    map: painted(128, 128, (paint) => {
      paint.fillStyle = '#d7994f';
      paint.fillRect(0, 0, 128, 128);
      paint.fillStyle = '#c08340';
      for (const y of [42, 84]) paint.fillRect(0, y, 128, 4);
      paint.strokeStyle = '#a86d31';
      paint.lineWidth = 20;
      paint.strokeRect(6, 6, 116, 116);
      paint.lineWidth = 15;
      paint.beginPath();
      paint.moveTo(14, 114);
      paint.lineTo(114, 14);
      paint.stroke();
    }),
  });
