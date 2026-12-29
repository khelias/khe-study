/** Nupukas's own animals, as light models for live 3D (`art/lallipall.py`), and how each moves by its trick. */
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  Mesh,
  MeshStandardMaterial,
  SRGBColorSpace,
} from 'three';
import { clamp } from '../../../../utils/clamp';
import type { Beast, Dweller } from '../../tracks';
import { SHORE, turnBetween, type Point } from '../measures';
import type { Trick, TrickMoment } from '../tricks';

const FILES = import.meta.glob<string>('../beasts/*.bin', {
  eager: true,
  query: '?url&no-inline',
  import: 'default',
});
/** How large each stands in the field. */
const SIZE: Readonly<Record<Beast, number>> = {
  hedgehog: 8.4,
  frog: 9.4,
  moose: 6.6,
  bear: 9,
  hare: 6.6,
  crane: 7.4,
};
export type Models = Readonly<Record<Beast, BufferGeometry>>;

/** Corners in 16 bits, a colour for each, and the triangles: as the script in `art/` writes them. */
function read(bytes: ArrayBuffer): BufferGeometry {
  const [corners = 0, indexes = 0] = new Uint32Array(bytes, 0, 2);
  const size = new Float32Array(bytes, 8, 1)[0]!;
  const count = corners * 3;
  const places = new Int16Array(bytes, 12, count);
  const colors = new Uint8Array(bytes, 12 + count * 2, count);
  const at = 12 + count * 3 + (count % 2);
  const geometry = new BufferGeometry();
  const position = Float32Array.from(places, (v) => (v / 32767) * size);
  const linear = new Float32Array(count);
  const color = new Color();
  for (let i = 0; i < count; i += 3)
    color
      .setRGB(colors[i]! / 255, colors[i + 1]! / 255, colors[i + 2]! / 255, SRGBColorSpace)
      .toArray(linear, i);
  geometry.setAttribute('position', new BufferAttribute(position, 3));
  geometry.setAttribute('color', new BufferAttribute(linear, 3));
  geometry.setIndex(new BufferAttribute(new Uint16Array(bytes, at, indexes), 1));
  geometry.computeVertexNormals();
  return geometry;
}

export async function loadModels(): Promise<Models> {
  const kinds = Object.keys(SIZE) as Beast[];
  const all = await Promise.all(
    kinds.map(async (kind) => {
      const response = await fetch(FILES[`../beasts/${kind}.bin`]!);
      if (!response.ok) throw new Error(`No ${kind}`);
      return [kind, read(await response.arrayBuffer())] as const;
    }),
  );
  return Object.fromEntries(all) as Record<Beast, BufferGeometry>;
}

/** What a moment pushes the springy body by: down above 0, up below it. */
/** How hard he presses the frog down as he is pulled back in its mouth. */
const PRESSES = 189;
const POKES: Partial<Record<TrickMoment, number>> = {
  gulp: 5,
  spit: -7,
  prick: 4,
  burst: -3,
  honk: 5,
  toss: -7,
  belly: 9,
  push: -6,
  kick: -8,
  juggle: 3.5,
};

export const furred = (models: Models, beast: Beast, size = SIZE[beast]): Mesh => {
  const fur = new MeshStandardMaterial({ vertexColors: true, roughness: 0.78 });
  const mesh = new Mesh(models[beast], fur);
  mesh.scale.setScalar(size);
  mesh.castShadow = true;
  return mesh;
};

export function makeBeast({ beast, x, z }: Dweller, models: Models, calm: boolean) {
  const root = new Group();
  const inner = new Group();
  const mesh = furred(models, beast);
  mesh.receiveShadow = true;
  inner.add(mesh);
  root.add(inner);
  root.position.set(x, SHORE, z);
  root.rotation.y = -Math.PI / 2;
  let spring = 0;
  let speed = 0;
  let swell = 0;
  let nod = 0;
  let spin = 0;
  let clock = Math.abs(x * 7 + z * 3) % 6;
  return {
    root,
    poke: (moment: TrickMoment) => {
      speed += POKES[moment] ?? 0;
    },
    tick: (dt: number, ball: Point, trick: Trick | null, pull: number) => {
      clock += dt;
      speed += (-spring * 210 - speed * 7) * dt;
      spring = clamp(spring + speed * dt, -0.4, 0.4);
      const time = trick?.time ?? 0;
      // With him in its throat the frog shakes now here, now there.
      const full = trick && beast === 'frog' && time > 0.2 && !trick.waits;
      if (trick?.waits === 'pull') speed += pull * PRESSES * dt;
      swell += ((full ? 0.14 : 0) - swell) * (1 - Math.exp(-dt * 12));
      const wobble = full ? Math.sin(time * 19) * 0.07 : 0;
      const nods = trick && beast === 'moose' && time > 0.22;
      const to = nods ? Math.sin(((time - 0.22) / 0.4) * Math.PI) * 0.45 : 0;
      nod += (to - nod) * (1 - Math.exp(-dt * 24));
      const turns = trick && beast === 'hare' ? Math.PI * Math.min(1, time / 0.25) : 0;
      spin += (turns - spin) * (1 - Math.exp(-dt * (trick ? 40 : 5)));
      const breathe = calm ? 0 : Math.sin(clock * 2.4) * 0.018;
      const down = spring + breathe;
      inner.scale.set(
        1 + down * 0.6 + swell + wobble,
        1 - down + swell * 0.7 - wobble * 0.6,
        1 + down * 0.6 + swell - wobble,
      );
      inner.rotation.set(nod, spin, full ? Math.sin(time * 13) * 0.09 : 0);
      // A small hop now and then.
      inner.position.y = calm || trick ? 0 : Math.max(0, Math.sin(clock * 1.3) - 0.93) * 4;
      if (trick && !trick.waits) return;
      // While he is aimed it looks where he will go.
      const looks = trick ? Math.PI / 2 : Math.atan2(ball.x - x, ball.z - z);
      root.rotation.y += turnBetween(root.rotation.y, looks) * (1 - Math.exp(-dt * 6));
    },
  };
}
export type LiveBeast = ReturnType<typeof makeBeast>;
