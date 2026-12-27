import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { givesWay, Pan, springStep } from '../pan';

describe('a scene moved by the finger', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  const wide = (calm = false) => {
    const pan = new Pan(() => undefined);
    pan.room(0, 390, calm);
    return pan;
  };

  it('stays under the finger, and gives way less and less past an edge', () => {
    const pan = wide();
    pan.hold(300);
    pan.drag(200, 10);
    expect(pan.at).toBe(100);
    pan.drag(400, 20);
    expect(pan.at).toBeLessThan(0);
    expect(pan.at).toBeGreaterThan(-100);
    expect(givesWay(1000)).toBeLessThan(70);
  });

  it('a flick goes on, and let go at rest it stays', () => {
    const pan = wide();
    pan.hold(300);
    for (let i = 1; i <= 5; i++) pan.drag(300 - i * 15, i * 16);
    const { at } = pan;
    pan.letGo(80);
    vi.advanceTimersByTime(3000);
    expect(pan.at).toBeGreaterThan(at + 50);

    const still = wide();
    still.hold(300);
    still.drag(200, 10);
    still.letGo(900);
    vi.advanceTimersByTime(3000);
    expect(still.at).toBe(100);
  });

  it('goes where it is sent, no further than its edge, and at once for whoever asks for less motion', () => {
    const pan = wide();
    pan.go(900);
    expect(pan.at).toBe(0);
    vi.advanceTimersByTime(3000);
    expect(pan.at).toBe(390);
    const calm = wide(true);
    calm.go(900);
    expect(calm.at).toBe(390);
  });

  it('goes on while something is held at the edge', () => {
    const pan = wide();
    pan.edge(1);
    vi.advanceTimersByTime(500);
    pan.edge(0);
    const { at } = pan;
    expect(at).toBeGreaterThan(80);
    vi.advanceTimersByTime(500);
    expect(pan.at).toBe(at);
  });

  it('a spring comes to its end without going past it', () => {
    let now = { at: 0, speed: 0 };
    for (let i = 0; i < 120; i++) {
      now = springStep(now, 100, 0.5, 1 / 60);
      expect(now.at).toBeLessThanOrEqual(100.001);
    }
    expect(now.at).toBeCloseTo(100, 1);
  });
});
