/** Whether this device draws 3D, as far as a game has found out: asking costs a context, so nobody asks ahead. */
const MARK = 'study_no_webgl';

export function lacksWebgl(): boolean {
  try {
    return localStorage.getItem(MARK) !== null;
  } catch {
    return false;
  }
}

/** Noted by a game that tried, for the path not to deal one that cannot be played here. */
export function noteWebgl(works: boolean): void {
  try {
    if (works) localStorage.removeItem(MARK);
    else localStorage.setItem(MARK, '1');
  } catch {
    // Without a storage the path may deal it once more.
  }
}
