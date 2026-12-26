import { Mesh, type BufferGeometry } from 'three';
import { describe, expect, it } from 'vitest';
import { FRIENDS } from '../../../engine/lallipall';
import { makeFriend } from '../stage/scene/friends';

/** What an old tablet still draws with the rest of the field. */
const MOST_TRIANGLES = 65_000;

describe('the heads of the friends', () => {
  it.each(FRIENDS)('%s is light to draw', (who) => {
    let count = 0;
    makeFriend(who).root.traverse((one) => {
      if (!(one instanceof Mesh)) return;
      const { index, attributes } = one.geometry as BufferGeometry;
      count += (index?.count ?? attributes.position?.count ?? 0) / 3;
    });
    expect(count).toBeGreaterThan(1000);
    expect(count).toBeLessThanOrEqual(MOST_TRIANGLES);
  });
});
