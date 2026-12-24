import { beforeEach, describe, it, expect } from 'vitest';
import { useGameEngine } from '../useGameEngine';
import { renderHook } from '@testing-library/react';
import { GEOMETRY_FIGURES_PACK } from '../../curriculum/packs/geometry/figures';
import { MATH_GEOMETRY_SHAPES_PACK } from '../../curriculum/packs/math/geometry_shapes';
import { useGameStore } from '../../stores/gameStore';

// Import game registrations to ensure games are registered
import '../../games/registrations';

describe('useGameEngine - Problem UID Uniqueness', () => {
  beforeEach(() => {});

  it('generates unique problem UIDs on consecutive calls', () => {
    const { result } = renderHook(() => useGameEngine());

    // Generate multiple problems for word_builder
    const problem1 = result.current.generateUniqueProblemForGame('word_builder', 1);
    const problem2 = result.current.generateUniqueProblemForGame('word_builder', 1);
    const problem3 = result.current.generateUniqueProblemForGame('word_builder', 1);

    // All problems should have unique UIDs
    expect(problem1?.uid).toBeDefined();
    expect(problem2?.uid).toBeDefined();
    expect(problem3?.uid).toBeDefined();

    if (problem1 && problem2 && problem3) {
      expect(problem1.uid).not.toBe(problem2.uid);
      expect(problem2.uid).not.toBe(problem3.uid);
      expect(problem1.uid).not.toBe(problem3.uid);
    }
  });

  it('generates unique UIDs for word_cascade problems', () => {
    const { result } = renderHook(() => useGameEngine());

    // Generate multiple problems for word_cascade
    const problem1 = result.current.generateUniqueProblemForGame('word_cascade', 1);
    const problem2 = result.current.generateUniqueProblemForGame('word_cascade', 1);
    const problem3 = result.current.generateUniqueProblemForGame('word_cascade', 1);

    // All problems should have unique UIDs
    expect(problem1?.uid).toBeDefined();
    expect(problem2?.uid).toBeDefined();
    expect(problem3?.uid).toBeDefined();

    if (problem1 && problem2 && problem3) {
      expect(problem1.uid).not.toBe(problem2.uid);
      expect(problem2.uid).not.toBe(problem3.uid);
      expect(problem1.uid).not.toBe(problem3.uid);
    }
  });

  it('generates unique UIDs across rapid successive calls', () => {
    const { result } = renderHook(() => useGameEngine());

    // Generate 10 problems rapidly
    const problems = [];
    for (let i = 0; i < 10; i++) {
      const problem = result.current.generateUniqueProblemForGame('word_builder', 1);
      if (problem) {
        problems.push(problem);
      }
    }

    // Extract all UIDs
    const uids = problems.map((p) => p.uid);

    // All UIDs should be unique (no duplicates)
    const uniqueUids = new Set(uids);
    expect(uniqueUids.size).toBe(uids.length);
  });

  it('avoids generating the same word consecutively for word games', () => {
    const { result } = renderHook(() => useGameEngine());

    // Use level 3 for a larger word pool (level 1 pool is too small for guaranteed dedup)
    const problems = [];
    for (let i = 0; i < 4; i++) {
      const problem = result.current.generateUniqueProblemForGame('word_builder', 3);
      if (problem && problem.type === 'word_builder') {
        problems.push(problem);
      }
    }

    // Count consecutive duplicates — at most 1 allowed (small pool fallback)
    let consecutiveRepeats = 0;
    for (let i = 0; i < problems.length - 1; i++) {
      const current = problems[i];
      const next = problems[i + 1];
      if (current && next && current.target === next.target) {
        consecutiveRepeats++;
      }
    }
    expect(consecutiveRepeats).toBeLessThanOrEqual(1);
  });

  it('records generated Shape Shift puzzle ids in content-pack history', () => {
    useGameStore.setState({ playedContentByPack: {} });
    const { result } = renderHook(() => useGameEngine());
    const problem = result.current.generateUniqueProblemForGame('shape_shift', 1);

    expect(problem?.type).toBe('shape_shift');
    if (problem?.type === 'shape_shift') {
      const played = useGameStore.getState().getPlayedContent(GEOMETRY_FIGURES_PACK.id);
      for (const { figure } of problem.tasks) expect(played).toContain(figure);
    }
  });

  it('records generated Shape Dash curriculum item ids in content-pack history', () => {
    useGameStore.setState({ playedContentByPack: {} });
    const { result } = renderHook(() => useGameEngine());
    const problem = result.current.generateUniqueProblemForGame('shape_dash', 1);

    expect(problem?.type).toBe('shape_dash');
    if (problem?.type === 'shape_dash') {
      expect(problem.gates).toHaveLength(5);
      const playedIds = useGameStore.getState().getPlayedContent(MATH_GEOMETRY_SHAPES_PACK.id);
      for (const { contentItemId } of problem.gates) {
        expect(playedIds).toContain(contentItemId);
      }
    }
  });

  it('asks for block figures the learner has not met lately first', () => {
    const small = GEOMETRY_FIGURES_PACK.items.filter(
      ({ blocks, halved }) => blocks.length === 3 && !halved,
    );
    const fresh = small.slice(0, 4).map(({ id }) => id);
    useGameStore.setState({
      playedContentByPack: {
        [GEOMETRY_FIGURES_PACK.id]: small.slice(4).map(({ id }) => id),
      },
    });
    const { result } = renderHook(() => useGameEngine());
    const problem = result.current.generateUniqueProblemForGame('shape_shift', 1);

    if (problem?.type !== 'shape_shift') throw new Error('no block figures');
    expect(problem.tasks.map(({ figure }) => figure).sort()).toEqual([...fresh].sort());
  });
});
