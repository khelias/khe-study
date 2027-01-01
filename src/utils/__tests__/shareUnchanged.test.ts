import { expect, it } from 'vitest';
import { shareUnchanged } from '../shareUnchanged';

it('keeps the old objects but where something changed', () => {
  const old = { songs: [[1, null], [2]], meta: { stars: 1, path: { day: 'a' } }, stage: undefined };
  const next = { songs: [[1, null], [2], [3]], meta: { stars: 2, path: { day: 'a' } } };
  const shared = shareUnchanged(old, next);
  expect(shared).toEqual(next);
  expect(shared.songs[0]).toBe(old.songs[0]);
  expect(shared.meta.path).toBe(old.meta.path);
  expect(shareUnchanged(old, JSON.parse(JSON.stringify(old)))).toBe(old);
  expect(shareUnchanged([1, 2], [1])).toEqual([1]);
});
