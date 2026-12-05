import { beforeEach, describe, expect, it } from 'vitest';
import { scaleSnakeStepMs } from '../../engine/mathSnake';
import { pickedStepMs, useSnakeSpeedStore } from '../snakeSpeedStore';

const KEY = 'khe_study_snake_speed';

describe('snakeSpeedStore', () => {
  beforeEach(() => {
    localStorage.clear();
    useSnakeSpeedStore.setState({ speed: 'normal' });
  });

  it('starts at the middle speed and cycles slow, normal, fast', () => {
    const { cycleSpeed } = useSnakeSpeedStore.getState();
    const seen = [useSnakeSpeedStore.getState().speed];
    for (let i = 0; i < 3; i++) {
      cycleSpeed();
      seen.push(useSnakeSpeedStore.getState().speed);
    }
    expect(seen).toEqual(['normal', 'fast', 'slow', 'normal']);
  });

  it('scales a step by the picked speed', () => {
    useSnakeSpeedStore.setState({ speed: 'slow' });
    expect(pickedStepMs(1000)).toBe(scaleSnakeStepMs(1000, 'slow'));
    expect(pickedStepMs(1000)).toBeGreaterThan(1000);
    useSnakeSpeedStore.setState({ speed: 'fast' });
    expect(pickedStepMs(1000)).toBe(scaleSnakeStepMs(1000, 'fast'));
    expect(pickedStepMs(1000)).toBeLessThan(1000);
  });

  it('keeps the pick on the device and ignores a value it does not know', async () => {
    useSnakeSpeedStore.getState().cycleSpeed();
    expect(JSON.parse(localStorage.getItem(KEY) ?? '{}').state).toEqual({ speed: 'fast' });

    useSnakeSpeedStore.setState({ speed: 'normal' });
    localStorage.setItem(KEY, JSON.stringify({ state: { speed: 'warp' }, version: 0 }));
    await useSnakeSpeedStore.persist.rehydrate();
    expect(useSnakeSpeedStore.getState().speed).toBe('normal');

    localStorage.setItem(KEY, JSON.stringify({ state: { speed: 'slow' }, version: 0 }));
    await useSnakeSpeedStore.persist.rehydrate();
    expect(useSnakeSpeedStore.getState().speed).toBe('slow');
  });
});
