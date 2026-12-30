import { useSyncExternalStore } from 'react';

/** Chrome's offer to install the page; it can be used once. */
interface InstallOffer extends Event {
  prompt: () => Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

/** How this device puts the app on its home screen; null when it is there or cannot be. */
type InstallWay = 'ask' | 'safari' | 'menu' | null;

let offer: InstallOffer | null = null;
/** Remembers in a browser tab that the app is there; Chrome's next offer means it was removed. */
const ADDED_KEY = 'lallipall_installed';
const setAdded = (added: boolean) => {
  try {
    if (added) localStorage.setItem(ADDED_KEY, '1');
    else localStorage.removeItem(ADDED_KEY);
  } catch {
    // Storage that cannot be written only brings the row back.
  }
};
const listeners = new Set<() => void>();
const changed = () => listeners.forEach((listener) => listener());

/** Opened from a home-screen icon or as an installed app. */
export const isInstalled = (): boolean =>
  (navigator as Navigator & { standalone?: boolean }).standalone === true ||
  window.matchMedia('(display-mode: standalone)').matches;

/** Chrome makes its offer once, soon after the page has loaded, so this runs at the start. */
export function watchInstallOffer(): void {
  window.addEventListener('beforeinstallprompt', (event) => {
    // Without this Chrome shows a bar of its own over the child's screen.
    event.preventDefault();
    offer = event as InstallOffer;
    setAdded(false);
    changed();
  });
  window.addEventListener('appinstalled', () => {
    offer = null;
    setAdded(true);
    changed();
  });
}

function installWay(): InstallWay {
  if (localStorage.getItem(ADDED_KEY) || isInstalled()) return null;
  // Only iPhones and iPads have both; a Mac has no touch.
  if ('standalone' in navigator && navigator.maxTouchPoints > 0) return 'safari';
  if (!window.matchMedia('(pointer: coarse)').matches) return null;
  return offer ? 'ask' : 'menu';
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

export const useInstallWay = (): InstallWay => useSyncExternalStore(subscribe, installWay);

/** Opens Chrome's own question. After a no, or a refusal, the row shows the menu's steps. */
export async function askToInstall(): Promise<void> {
  const asked = offer;
  offer = null;
  try {
    if ((await asked?.prompt())?.outcome === 'accepted') setAdded(true);
  } catch {
    // The browser would not ask again.
  }
  changed();
}
