const isHolder = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

/**
 * `next`, a copy of `old` read anew, with the objects of `old` wherever nothing in them has changed: a
 * screen that tells its things apart by identity does not take them for others.
 */
export function shareUnchanged<T>(old: unknown, next: T): T {
  if (Object.is(old, next)) return next;
  if (!isHolder(old) || !isHolder(next) || Array.isArray(old) !== Array.isArray(next)) return next;
  const shared: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(next)) shared[key] = shareUnchanged(old[key], value);
  const keys = new Set([...Object.keys(old), ...Object.keys(next)]);
  if ([...keys].every((key) => Object.is(old[key], shared[key]))) return old as T;
  return (Array.isArray(next) ? Object.values(shared) : shared) as T;
}
