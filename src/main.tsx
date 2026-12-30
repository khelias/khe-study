import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './index.css';
import App from './App';
import { fetchPictures } from './components/pictures/sheet';
import { fetchPictureSets } from './components/world/pictureSet';
import { fetchSounds, isAudioAwake, wakeAudio } from './engine/audio';
import { fetchCalls } from './games/lallipall/sounds';
import { watchInstallOffer } from './offline/install';
import { registerServiceWorker } from './offline/register';
import { useGameStore } from './stores/gameStore';
import { takeWaitingArrival } from './move/merge';

// Before the first screen, so a game opened by its address counts on the joined save.
takeWaitingArrival();

watchInstallOffer();

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Root element not found');

createRoot(rootElement).render(
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <App />
    </BrowserRouter>
  </StrictMode>,
);

registerServiceWorker();

// A phone takes a moment to open its sound, so it is made ready as the finger comes down, before the click.
window.addEventListener(
  'pointerdown',
  () => {
    if (useGameStore.getState().soundEnabled && !isAudioAwake()) wakeAudio();
  },
  { capture: true },
);

window.addEventListener('load', () => {
  fetchSounds();
  fetchCalls();
  // After the first screen has what it needs.
  setTimeout(() => {
    fetchPictureSets();
    fetchPictures();
  }, 2000);
});
