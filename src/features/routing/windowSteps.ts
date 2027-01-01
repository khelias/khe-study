import { openLayer } from '@khelias/ui/back';

/** The steps in the browser's history that windows have put over the page (useCloseRequest), open or closed since. */
export const windowsOver = () =>
  (window.history.state as { kheLayers?: { depth: number } } | null)?.kheLayers?.depth ?? 0;

let stepping = false;

/**
 * Goes back over those steps to the page's own and then does `change`, which puts another page in its place:
 * put over a window's step, it would leave the page itself under it for "Back" to find.
 */
export function inPlaceOfPage(change: () => void): void {
  if (stepping) return;
  if (windowsOver() === 0) {
    change();
    return;
  }
  stepping = true;
  // A window of our own hears of the step; past a closed one the browser would go on by itself.
  const closed = openLayer(() => {
    stepping = false;
    closed();
    change();
  });
  window.history.go(-windowsOver());
}
