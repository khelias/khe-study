import type { readSave } from './readSave';

/** Whether this device still has to fetch its progress from the old address: 'ask' or 'asked'. */
export const ASKED_KEY = 'lallipall_asked';
/** Where the arrival script leaves a save that has to be joined with the one here. */
export const ARRIVAL = '__lallipallArrival';
/** The save that last arrived, so the old address's copy does not bring back what was deleted. */
export const TAKEN_KEY = 'lallipall_taken';

/**
 * Runs inline, first in <head>, from its own source: it takes `#seis=` out of the address and
 * believes it only when the old address sent the visitor. With no save here it stores the arriving
 * one as it came, before the app reads its storage. Then the page loads again, since the browser's
 * navigation entry keeps the first address for any later script, the analytics one included.
 */
export function takeArrival(
  read: typeof readSave,
  oldOrigin: string,
  storeKey: string,
  askedKey: string,
  arrival: string,
  localeKey: string,
  takenKey: string,
): void {
  let arrived = false;
  try {
    const hash = /^#seis=(.*)$/.exec(location.hash);
    arrived = hash !== null;
    if (hash)
      history.replaceState(
        history.state,
        '',
        location.pathname.replace(/^\/+/, '/') + location.search,
      );
    const here = localStorage.getItem(storeKey);
    if (hash && document.referrer.startsWith(oldOrigin + '/')) {
      const save = read(decodeURIComponent(hash[1] as string));
      if (!save) return;
      if (save.locale && !localStorage.getItem(localeKey)) {
        localStorage.setItem(localeKey, save.locale);
      }
      if (save.store) {
        let sum = 5381;
        for (let at = 0; at < save.store.length; at++) {
          sum = (Math.imul(sum, 33) ^ save.store.charCodeAt(at)) >>> 0;
        }
        const taken = save.store.length + ':' + sum;
        if (localStorage.getItem(takenKey) !== taken) {
          if (here) sessionStorage.setItem(arrival, save.store);
          else localStorage.setItem(storeKey, save.store);
          localStorage.setItem(takenKey, taken);
        }
      }
      localStorage.setItem(askedKey, 'asked');
    } else if (!here && !localStorage.getItem(askedKey)) {
      localStorage.setItem(askedKey, 'ask');
    }
  } catch {
    // Storage that cannot be written leaves the old address's copy where it is.
  } finally {
    if (arrived) {
      window.stop();
      location.reload();
    }
  }
}
