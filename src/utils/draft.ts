/**
 * What the draft of Lallipall's map kept on the device, apart from the learners' profiles, until the map
 * took the game's place. It is read as an older store is brought up to date, and stays for the way back.
 */
const DRAFT = 'lallipall_draft';
const keyOf = (learner: string): string => `${DRAFT}:${learner}`;

/** The first draft kept one progress for the whole device, which is the active learner's. */
export const readDraft = (learner: string, isActive: boolean): unknown => {
  try {
    const kept = localStorage.getItem(keyOf(learner)) ?? (isActive && localStorage.getItem(DRAFT));
    return kept ? JSON.parse(kept) : null;
  } catch {
    return null;
  }
};

/** What the draft kept of learners goes with them. */
export const forgetDrafts = (learners: readonly { id: string }[]): void => {
  try {
    for (const { id } of learners) localStorage.removeItem(keyOf(id));
  } catch {
    // Where the browser keeps nothing there is nothing to forget.
  }
};
