import { openLayer } from '@khelias/ui/back';
import { useEffect, useEffectEvent } from 'react';
import { syncAddress } from '../i18n';

/** What is open, the newest last. */
const open: object[] = [];

/**
 * Closes the newest window on Esc and on the phone's "Back", which otherwise leaves the page. A window that
 * goes a step back at first asks once for itself and once more for the step: each is good for one "Back".
 */
export function useCloseRequest(onClose: (() => void) | undefined): void {
  const close = useEffectEvent(() => onClose?.());
  const closes = onClose !== undefined;

  useEffect(() => {
    if (!closes) return undefined;
    const layer = {};
    open.push(layer);
    const closed = openLayer(() => {
      // "Back" leads to the address from before the window, where another language may have been chosen.
      syncAddress();
      close();
    });
    const press = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && open[open.length - 1] === layer) close();
    };
    window.addEventListener('keydown', press);
    return () => {
      window.removeEventListener('keydown', press);
      open.splice(open.indexOf(layer), 1);
      closed();
    };
  }, [closes]);
}
