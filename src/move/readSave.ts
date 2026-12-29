/** A device's progress as it travels: the two stored strings, as they were. */
export interface Save {
  store: string | null;
  locale: 'et' | 'en' | null;
}

/**
 * The progress in `text`, or null when it is not Lallipall's. The arrival script carries this
 * function's source into the page, so it may use nothing from outside itself.
 */
export function readSave(text: string): Save | null {
  const known = (one: unknown) => {
    const learner = one as { id?: unknown; displayName?: unknown; skillMastery?: unknown } | null;
    return (
      typeof learner?.id === 'string' &&
      typeof learner.displayName === 'string' &&
      typeof learner.skillMastery === 'object' &&
      learner.skillMastery !== null
    );
  };
  try {
    const data = JSON.parse(text) as { s?: unknown; l?: unknown };
    const store = data.s;
    if (store !== null) {
      if (typeof store !== 'string') return null;
      const saved = JSON.parse(store) as { state?: { learners?: unknown }; version?: unknown };
      if (typeof saved.version !== 'number' || typeof saved.state !== 'object') return null;
      const { learners } = saved.state;
      if (learners !== undefined && !(Array.isArray(learners) && learners.every(known)))
        return null;
    }
    return { store, locale: data.l === 'et' || data.l === 'en' ? data.l : null };
  } catch {
    return null;
  }
}
