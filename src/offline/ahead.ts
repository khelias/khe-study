/** What is fetched before anybody asks for it, in the order in which a child on a slow line misses it. */
import { fetchPictures } from '../components/pictures/sheet';
import { fetchPictureSets, shownArrived } from '../components/world/pictureSet';
import { fetchSounds } from '../engine/audio';
import { getMechanicIdForGame } from '../games/data';
import { fetchCalls } from '../games/lallipall/sounds';
import { fetchBeasts } from '../games/lallipall/stage/beastFiles';
import { isNewHere } from '../meta/newHere';
import { useGameStore } from '../stores/gameStore';
import { lacksWebgl } from '../utils/webgl';
import { registerServiceWorker } from './register';

/** React puts the first screen on the page just after the window has loaded. */
const FIRST_SCREEN_MS = 200;
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const offered = (): string[] =>
  useGameStore
    .getState()
    .activeLearnerProfile.meta.path?.slots.map(({ gameId }) => getMechanicIdForGame(gameId)) ?? [];

/** The field a child who is new here throws on, right after the button on home that leads there. */
async function fetchFirstThrow(): Promise<void> {
  const isHome = window.location.pathname === import.meta.env.BASE_URL;
  if (!isHome || !isNewHere(useGameStore.getState().activeLearnerProfile) || lacksWebgl()) return;
  try {
    await Promise.all([import('../games/lallipall/stage'), fetchBeasts()]);
  } catch {
    // The game asks for it again.
  }
}

/** The first screen's own pictures, then the field of a first throw, the sounds, the games on offer, and the others while the worker saves all. */
export async function fetchAhead(): Promise<void> {
  await pause(FIRST_SCREEN_MS);
  await shownArrived();
  await fetchFirstThrow();
  fetchSounds();
  fetchCalls();
  await fetchPictureSets(offered, () => {
    fetchPictures();
    registerServiceWorker();
  });
}
