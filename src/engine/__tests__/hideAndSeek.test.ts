import { describe, expect, it } from 'vitest';
import {
  FINDS,
  HEAP,
  HIDES,
  THINGS,
  blownAway,
  dealHideAndSeek,
  foxWalk,
  heapAt,
  meadowOf,
  type Hiding,
} from '../hideAndSeek';
import { dealt } from './dealt';

const deals = dealt(dealHideAndSeek);
const name = (heap: Hiding) => `${heap.thing} ${heap.way}`;
const SCREENS = [
  [320, 568],
  [390, 844],
  [430, 700],
  [768, 1024],
  [844, 390],
  [1024, 768],
  [1480, 924],
  [1920, 1080],
] as const;

describe('hide and seek', () => {
  it('lays enough heaps, no two in one place, and one thing holds two of them', () => {
    deals(({ seek, hide }, level) => {
      const count = level < 3 ? 7 : level < 5 ? 8 : 9;
      expect(seek.heaps).toHaveLength(count);
      expect(hide.heaps).toHaveLength(count - 2);
      for (const { heaps } of [seek, hide]) {
        expect(new Set(heaps.map(name)).size).toBe(heaps.length);
        const things = heaps.filter((heap) => heap.way !== 'between').map((heap) => heap.thing);
        expect(new Set(things).size).toBeLessThan(things.length);
      }
    });
  });

  it('keeps the heaps clear of each other and on the meadow on every screen', () => {
    const nearest = { gap: Infinity, edge: Infinity };
    deals(
      ({ seek, hide }) => {
        for (const [w, h] of SCREENS) {
          const meadow = meadowOf(w, h);
          for (const { heaps } of [seek, hide]) {
            const spots = heaps.map((heap) => heapAt(meadow, heap));
            spots.forEach((one, i) => {
              nearest.edge = Math.min(nearest.edge, one.x, meadow.w - one.x, meadow.h - one.y);
              for (const two of spots.slice(i + 1)) {
                const gap = Math.hypot(one.x - two.x, (one.y - two.y) * 1.3);
                nearest.gap = Math.min(nearest.gap, gap);
              }
            });
          }
        }
      },
      [1, 5, 9, 20],
    );
    expect(nearest.gap).toBeGreaterThanOrEqual(HEAP);
    expect(nearest.edge).toBeGreaterThan(8);
  });

  it('asks for five different animals', () => {
    deals(({ seek }) => {
      expect(seek.clues).toHaveLength(FINDS);
      expect(new Set(seek.clues.map((clue) => clue.heap)).size).toBe(FINDS);
      for (const { heap } of seek.clues) expect(seek.heaps[heap]).toBeDefined();
    });
  });

  it('asks between two things from level 5, and lays no heap at the side of either', () => {
    deals(({ seek }, level) => {
      const middle = seek.heaps.findIndex((heap) => heap.way === 'between');
      // Three behind things leave no room for it.
      if (seek.heaps.filter((heap) => heap.way === 'behind').length > 2 && level >= 11) return;
      expect(middle >= 0).toBe(level >= 5);
      if (middle < 0) return;
      expect(seek.clues.some((clue) => clue.heap === middle)).toBe(true);
      const near = seek.heaps
        .filter((one) => one.way === 'beside' || one.way === 'behind')
        .map((one) => one.thing);
      expect(near).not.toContain('rock');
      expect(near).not.toContain('stump');
    });
  });

  it('says what the place is not from level 9, and one heap alone fits it', () => {
    deals(({ seek }, level) => {
      const nots = seek.clues.flatMap(({ heap, not }, turn) => (not ? [{ heap, not, turn }] : []));
      if (level < 9) expect(nots).toEqual([]);
      else if (level < 13) expect(nots[0]?.turn).toBe(0);
      for (const { heap, not, turn } of nots) {
        const gone = seek.clues.slice(0, turn).map((clue) => clue.heap);
        const { way } = seek.heaps[heap]!;
        expect(level >= 11 ? [1, 2] : [1]).toContain(not.length);
        const alike = seek.heaps.filter((one, i) => one.way === way && !gone.includes(i));
        for (const thing of not) expect(alike.map((one) => one.thing)).toContain(thing);
        expect(alike.filter((one) => !not.includes(one.thing))).toEqual([seek.heaps[heap]]);
      }
    });
  });

  it('tells tales from level 13, of heaps that are still there', () => {
    const kinds = new Map<number, Set<string>>();
    deals(({ seek }, level) => {
      const met = kinds.get(level) ?? new Set();
      kinds.set(level, met);
      seek.clues.forEach(({ heap, not, tale }, turn) => {
        expect(Boolean(tale)).toBe(level >= 13 && !not);
        if (!tale) return;
        met.add(tale.kind === 'moved' && tale.nowFirst ? 'now first' : tale.kind);
        const gone = seek.clues.slice(0, turn).map((clue) => clue.heap);
        const others =
          tale.kind === 'moved'
            ? [tale.from]
            : tale.kind === 'chain'
              ? [tale.from, tale.then]
              : [tale.other];
        expect(new Set([heap, ...others]).size).toBe(others.length + 1);
        for (const other of others) {
          expect(seek.heaps[other]).toBeDefined();
          expect(gone).not.toContain(other);
        }
      });
    });
    const at = (level: number) => [...kinds.get(level)!].sort();
    expect(at(13)).toEqual(['moved']);
    expect(at(15)).toEqual(['moved', 'now first']);
    expect(at(17)).toEqual(['chain', 'follow']);
    expect(at(20)).toEqual(['follow', 'swap']);
  });

  it('lays the heap between two things clear of both, on every screen', () => {
    for (const [w, h] of SCREENS) {
      const meadow = meadowOf(w, h);
      const { x } = heapAt(meadow, { thing: 'rock', way: 'between', other: 'stump' });
      const { rock, stump } = meadow.things;
      expect(x - HEAP / 2).toBeGreaterThan(rock.x + THINGS.rock.w / 2);
      expect(x + HEAP / 2).toBeLessThan(stump.x - THINGS.stump.w / 2);
    }
  });

  it('leaves a safe heap on every go, and more of them at first', () => {
    deals(({ hide }, level) => {
      expect(hide.looks.length).toBe(HIDES + 2);
      hide.looks.forEach((looks, go) => {
        expect(new Set(looks).size).toBe(looks.length);
        expect(looks.length).toBeLessThan(hide.heaps.length);
        expect(looks.length).toBe(Math.min(2 + go, 4) + (level >= 7 ? 1 : 0));
      });
    });
  });

  it('sends the fox to the nearest heap last, and to the squirrel after all the others', () => {
    const meadow = meadowOf(390, 844);
    const heaps: Hiding[] = [
      { thing: 'tree', way: 'under' },
      { thing: 'toadstool', way: 'front' },
      { thing: 'tree', way: 'beside' },
      { thing: 'rock', way: 'on' },
    ];
    expect(foxWalk(meadow, heaps, [2, 1, 3], 0)).toEqual([1, 3, 2]);
    expect(foxWalk(meadow, heaps, [0, 3, 1], 0)).toEqual([1, 3, 0]);
    expect(foxWalk(meadow, heaps, [0, 1], 9)).toEqual([0, 1]);
  });

  it('blows only wrong heaps away, and never all of them', () => {
    deals(
      (deal) => {
        const gone = [deal.seek.clues[0]!.heap, deal.seek.clues[1]!.heap];
        const blown = blownAway(deal, false, 2, gone);
        expect(blown).not.toContain(deal.seek.clues[2]!.heap);
        expect(blown.some((i) => gone.includes(i))).toBe(false);
        expect(blown.length).toBeLessThan(deal.seek.heaps.length - 3);
        // One the child has looked in is no help.
        const other = blown[0]!;
        expect(blownAway(deal, false, 2, gone, [other])).not.toContain(other);
        const named = deal.hide.looks[2]!;
        const swept = blownAway(deal, true, 2);
        expect(swept).toHaveLength(Math.ceil(named.length / 2));
        expect(swept.every((i) => named.includes(i))).toBe(true);
      },
      [1, 9],
    );
  });
});
