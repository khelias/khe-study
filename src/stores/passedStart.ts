/**
 * Who has gone on from the first screen without a hit since the app was opened, because the field did not
 * come or the crates would not fall: home asks their class all the same.
 */
const passed = new Set<string>();

export const passStart = (learnerId: string): void => void passed.add(learnerId);
export const hasPassedStart = (learnerId: string): boolean => passed.has(learnerId);
