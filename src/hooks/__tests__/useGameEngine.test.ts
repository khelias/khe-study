import { describe, it, expect } from 'vitest';
import { useGameEngine } from '../useGameEngine';
import { renderHook } from '@testing-library/react';

// Import game registrations to ensure games are registered
import '../../games/registrations';

describe('useGameEngine - Problem UID Uniqueness', () => {
  it('generates unique problem UIDs on consecutive calls', () => {
    const { result } = renderHook(() => useGameEngine());

    // Generate multiple problems for word_builder
    const problem1 = result.current.generateProblemForGame('word_builder', 1);
    const problem2 = result.current.generateProblemForGame('word_builder', 1);
    const problem3 = result.current.generateProblemForGame('word_builder', 1);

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
    const problem1 = result.current.generateProblemForGame('word_cascade', 1);
    const problem2 = result.current.generateProblemForGame('word_cascade', 1);
    const problem3 = result.current.generateProblemForGame('word_cascade', 1);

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
      const problem = result.current.generateProblemForGame('word_builder', 1);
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
});
