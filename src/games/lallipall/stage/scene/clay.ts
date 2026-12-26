/** Everything on the field is of one soft, matt stuff. */
import {
  CanvasTexture,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  type BufferGeometry,
  type Group,
  type Material,
  type MeshStandardMaterialParameters,
  type Object3D,
} from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

export const clay = (
  color: string,
  more: MeshStandardMaterialParameters = {},
): MeshStandardMaterial => new MeshStandardMaterial({ color, roughness: 0.8, ...more });

/** A piece that throws a shadow and takes one, put into its parent. */
export function put(
  parent: Object3D,
  geometry: BufferGeometry,
  material: Material | Material[],
  x = 0,
  y = 0,
  z = 0,
): Mesh {
  const mesh = new Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

/** The many still pieces of a thing as one for each stuff, since each piece is drawn by itself. */
export function joined(thing: Group): Group {
  thing.updateMatrixWorld(true);
  const home = thing.matrixWorld.clone().invert();
  const pieces = new Map<Material, { geometries: BufferGeometry[]; castShadow: boolean }>();
  thing.traverse((one) => {
    if (!(one instanceof Mesh)) return;
    const { geometry, material, castShadow } = one as Mesh<BufferGeometry, Material>;
    geometry.applyMatrix4(one.matrixWorld.premultiply(home));
    const alike = pieces.get(material) ?? { geometries: [], castShadow };
    // Only pieces with an index, as most have, go together.
    alike.geometries.push(geometry.index ? geometry : mergeVertices(geometry));
    pieces.set(material, alike);
  });
  thing.clear();
  for (const [material, { geometries, castShadow }] of pieces)
    put(thing, mergeGeometries(geometries), material).castShadow = castShadow;
  return thing;
}

/** Frees what a thing holds on the graphics card, but for what others still use. */
export function dispose(
  thing: Object3D,
  shared: ReadonlySet<BufferGeometry | Material> = new Set(),
): void {
  thing.traverse((one) => {
    if (!(one instanceof Mesh)) return;
    if (one instanceof InstancedMesh) one.dispose();
    const { geometry, material } = one as Mesh<BufferGeometry, Material | Material[]>;
    if (!shared.has(geometry)) geometry.dispose();
    for (const each of [material].flat()) {
      if (shared.has(each)) continue;
      if (each instanceof MeshStandardMaterial) each.map?.dispose();
      each.dispose();
    }
  });
}

export function painted(
  width: number,
  height: number,
  draw: (paint: CanvasRenderingContext2D) => void,
  repeat: readonly [number, number] = [1, 1],
): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const paint = canvas.getContext('2d');
  if (paint) draw(paint);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set(...repeat);
  texture.anisotropy = 4;
  return texture;
}
