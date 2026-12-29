/** In a game's address it asks for the draft that stands beside the live game. */
export const DRAFT_PARAM = 'proov';

export const isDraft = (): boolean => new URLSearchParams(window.location.search).has(DRAFT_PARAM);

/** Where a learner's progress in Lallipall's draft is, apart from the game's. */
export const draftKeyOf = (learner: string): string => `lallipall_draft:${learner}`;

/** What the drafts keep of learners goes with them. */
export const forgetDrafts = (learners: readonly { id: string }[]): void => {
  try {
    for (const { id } of learners) localStorage.removeItem(draftKeyOf(id));
  } catch {
    // Where the browser keeps nothing there is nothing to forget.
  }
};
