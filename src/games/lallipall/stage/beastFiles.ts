/** The animals' models as files, without three.js, so that they can set out before it is here. */
import type { Beast } from '../tracks';

const FILES = import.meta.glob<string>('./beasts/*.bin', {
  eager: true,
  query: '?url&no-inline',
  import: 'default',
});
const BEASTS = ['hedgehog', 'frog', 'moose', 'bear', 'hare', 'crane'] as const satisfies Beast[];

/** On their way or here; a game that opens meanwhile takes those and asks for none twice. */
let coming: Promise<[Beast, ArrayBuffer][]> | null = null;

export function fetchBeasts(): Promise<[Beast, ArrayBuffer][]> {
  if (coming) return coming;
  const all = Promise.all(
    BEASTS.map(async (kind): Promise<[Beast, ArrayBuffer]> => {
      const response = await fetch(FILES[`./beasts/${kind}.bin`]!);
      if (!response.ok) throw new Error(`No ${kind}`);
      return [kind, await response.arrayBuffer()];
    }),
  );
  coming = all;
  all.catch(() => (coming = null));
  return all;
}

/** For one game, which makes its own of them; the next asks anew, from the browser's own store. */
export async function takeBeasts(): Promise<[Beast, ArrayBuffer][]> {
  const all = await fetchBeasts();
  coming = null;
  return all;
}
