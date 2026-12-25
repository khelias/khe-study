/** The part of Lallipall that comes only when it is played: three.js, the physics and the models. */
import { createField, type Field, type FieldListener } from './field';
import { createScene } from './scene';

/** Null where the device cannot draw it. */
export async function openField(
  canvas: HTMLCanvasElement,
  listener: FieldListener,
  calm: boolean,
): Promise<Field | null> {
  const scene = await createScene(canvas, calm);
  return scene && createField(scene, listener, calm);
}
