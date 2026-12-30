/** The next food in the basket to the right, as a part of its width. */
const APART = 27;

/** Where one of so many lies across the basket, in the middle together. */
export const liesAt = (at: number, of: number): string => `${50 + (at - (of - 1) / 2) * APART}%`;
