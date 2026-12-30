import { HANDOVER_LIVE, MOVED, OLD_ORIGIN, SITE_ORIGIN } from '../site';
import { isInstalled } from '../offline/install';
import { ASKED_KEY } from './arrival';

/**
 * On a device with no save, a press on a game, or on the steps for an iPhone's home screen, goes once
 * through the old address, whose page sends the progress back to this same page. True when the page
 * is being left.
 */
export function leaveForOldProgress(): boolean {
  if (!MOVED || !HANDOVER_LIVE || window.location.origin !== SITE_ORIGIN) return false;
  if (localStorage.getItem(ASKED_KEY) !== 'ask' || !navigator.onLine || isInstalled()) return false;
  // Only the arrival marks the device as asked, so a trip that fails is tried again another time;
  // this tab's mark keeps it from going round.
  if (sessionStorage.getItem(ASKED_KEY)) return false;
  sessionStorage.setItem(ASKED_KEY, 'tried');
  // A page brought back by the back button still holds the save as it was before.
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) window.location.reload();
  });
  const { pathname, search } = window.location;
  window.location.replace(`${OLD_ORIGIN}/study${pathname}${search}`);
  return true;
}
