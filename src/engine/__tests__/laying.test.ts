import { describe, expect, it } from 'vitest';
import {
  extraBlocks,
  isFull,
  keepRight,
  putOn,
  revealNext,
  startLaying,
  takeOff,
  tap,
  wrongBlocks,
  type Laying,
} from '../laying';

/** Blocks named by their text and order: `A0`, `A1`. */
const blocks = (...texts: string[]) =>
  texts.map((text, i) => ({
    id: `${text}${texts.slice(0, i).filter((one) => one === text).length}`,
    text,
  }));
const cat = () => startLaying(['C', 'A', 'T'], blocks('T', 'A', 'C', 'X'));
const read = (laying: Laying) =>
  laying.places.map((id) => laying.blocks.find((block) => block.id === id)?.text ?? '_').join('');
const lay = (laying: Laying, ...ids: string[]) => ids.reduce(tap, laying);

describe('laying blocks', () => {
  it('taps a block onto the first free place, and off again', () => {
    const two = lay(cat(), 'T0', 'A0');
    expect(read(two)).toBe('TA_');
    const one = tap(two, 'T0');
    expect(read(one)).toBe('_A_');
    expect(read(tap(one, 'C0'))).toBe('CA_');
  });

  it('leaves a full log as it is on one more tap', () => {
    const full = lay(cat(), 'T0', 'A0', 'C0');
    expect(isFull(full)).toBe(true);
    expect(tap(full, 'X0')).toBe(full);
  });

  it('puts a dragged block on its place, and what lay there takes its old one', () => {
    const two = lay(cat(), 'T0', 'A0');
    expect(read(putOn(two, 'T0', 2))).toBe('_AT');
    expect(read(putOn(two, 'T0', 1))).toBe('AT_');
    // From the grass there is no old place, so the other goes back to the grass.
    expect(read(putOn(two, 'C0', 0))).toBe('CA_');
    expect(putOn(two, 'T0', 0)).toBe(two);
    expect(putOn(two, 'T0', 7)).toBe(two);
  });

  it('keeps the right blocks after a wrong try, for good', () => {
    const tried = lay(cat(), 'T0', 'A0', 'C0');
    expect(wrongBlocks(tried)).toEqual(['T0', 'C0']);
    const kept = keepRight(tried);
    expect(read(kept)).toBe('_A_');
    expect(tap(kept, 'A0')).toBe(kept);
    expect(takeOff(kept, 'A0')).toBe(kept);
    expect(putOn(kept, 'A0', 0)).toBe(kept);
    expect(putOn(kept, 'C0', 1)).toBe(kept);
  });

  it('compares by text without case, so equal blocks can stand for each other', () => {
    const banana = startLaying(['BA', 'NA', 'NA'], blocks('NA', 'BA', 'NA'));
    expect(wrongBlocks(lay(banana, 'BA0', 'NA1', 'NA0'))).toEqual([]);
    const mixed = startLaying(['K', 'a', 'S', 's'], blocks('s', 'S', 'K', 'a'));
    expect(wrongBlocks(lay(mixed, 'K0', 'a0', 's0', 'S0'))).toEqual([]);
  });

  describe('letters given at the start', () => {
    it('come out of the pool in their own case, and stay', () => {
      const start = startLaying(['K', 'a', 'k'], blocks('k', 'a', 'K'), [0]);
      expect(read(start)).toBe('K__');
      expect(start.blocks.map((block) => block.id)).toEqual(['K0', 'k0', 'a0']);
      expect(tap(start, 'K0')).toBe(start);
    });

    it('are made when the pool lacks them', () => {
      expect(read(startLaying(['K', 'A'], blocks('A'), [0, 9]))).toBe('K_');
    });
  });

  describe('the next one shown', () => {
    it('goes on the first place that is not right yet, and stays', () => {
      const shown = revealNext(cat());
      expect(shown && read(shown)).toBe('C__');
      expect(shown?.fixed).toEqual(['C0']);
    });

    it('replaces a wrong block, and comes out of a wrong place itself', () => {
      const shown = revealNext(lay(cat(), 'T0', 'C0'));
      expect(shown && read(shown)).toBe('C__');
      const last = revealNext(lay(cat(), 'C0', 'T0', 'A0'));
      expect(last && read(last)).toBe('CA_');
    });

    it('never moves a block that is already right', () => {
      const banana = startLaying(['BA', 'NA', 'NA'], blocks('NA', 'BA', 'NA'));
      const right = putOn(banana, 'NA0', 2);
      const shown = revealNext(putOn(right, 'BA0', 0));
      expect(shown?.places).toEqual(['BA0', 'NA1', 'NA0']);
    });

    it('has nothing to show on a finished log or when the block is gone', () => {
      expect(revealNext(lay(cat(), 'C0', 'A0', 'T0'))).toBeNull();
      expect(revealNext(cat(), ['C0'])).toBeNull();
    });
  });

  it('names the loose blocks the word has no use for', () => {
    expect(extraBlocks(cat())).toEqual(['X0']);
    expect(extraBlocks(tap(cat(), 'X0'))).toEqual([]);
    expect(extraBlocks(startLaying(['A'], blocks('A', 'a')))).toEqual(['a0']);
  });
});
