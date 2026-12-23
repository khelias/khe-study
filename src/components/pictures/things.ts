/** The drawn things of the menus (`art/objects.py`): one per game, a star, hearts and a bell. */
export const THINGS = Object.fromEntries(
  Object.entries(
    import.meta.glob<string>('./objects/*.webp', { eager: true, import: 'default' }),
  ).map(([path, url]) => [path.slice('./objects/'.length, -'.webp'.length), url]),
);

export const hasThing = (name: string): boolean => name in THINGS;
