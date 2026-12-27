import { readdirSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import places from '../art/places.json';
import { animalUrl, type AnimalName } from '../pictures';

const FOLDER = 'src/components/animals/art';
const boxes = Object.entries(places) as [AnimalName, readonly number[]][];

describe("the animals' pictures", () => {
  it('have a file each, and no file is left without a box', () => {
    for (const [name] of boxes) expect(animalUrl(name), name).not.toBe('');
    const drawn = readdirSync(FOLDER).filter((file) => /\.(webp|avif)$/.test(file));
    expect(new Set(drawn.map((file) => file.replace(/\.\w+$/, '')))).toEqual(
      new Set(boxes.map(([name]) => name)),
    );
  });

  it('stay light enough to be saved whole on a phone', () => {
    const bytes = readdirSync(FOLDER).reduce(
      (sum, file) => sum + statSync(`${FOLDER}/${file}`).size,
      0,
    );
    expect(bytes / 1e6).toBeLessThan(12);
  });
});
