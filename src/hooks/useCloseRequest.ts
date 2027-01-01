import { useEffect, useEffectEvent } from 'react';

/**
 * Closes the newest window on Esc and on an Android phone's "Back", which otherwise leaves the page.
 * Where the browser has no CloseWatcher (Safari before 27.3), it is Esc alone.
 */
export function useCloseRequest(onClose: (() => void) | undefined): void {
  const close = useEffectEvent(() => onClose?.());
  const closes = onClose !== undefined;

  useEffect(() => {
    if (!closes) return undefined;
    if (typeof CloseWatcher === 'undefined') {
      const press = (event: KeyboardEvent) => {
        if (event.key === 'Escape') close();
      };
      window.addEventListener('keydown', press);
      return () => window.removeEventListener('keydown', press);
    }
    let watcher: CloseWatcher;
    // One is good for one request, and a window may only go a step back at the first.
    const watch = () => {
      watcher = new CloseWatcher();
      watcher.onclose = () => {
        watch();
        close();
      };
    };
    watch();
    return () => watcher.destroy();
  }, [closes]);
}
