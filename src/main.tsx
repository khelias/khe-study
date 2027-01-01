import { wireRoomsMenu } from '@khelias/ui/back';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './index.css';
import App from './App';
import { isAudioAwake, wakeAudio } from './engine/audio';
import { fetchAhead } from './offline/ahead';
import { watchInstallOffer } from './offline/install';
import { useGameStore } from './stores/gameStore';
import { takeWaitingArrival } from './move/merge';

// Before the first screen, so a game opened by its address counts on the joined save.
takeWaitingArrival();

watchInstallOffer();

// Before the router listens: "Back" goes past the step of a window that was closed before a reload.
wireRoomsMenu();

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Root element not found');

createRoot(rootElement).render(
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <App />
    </BrowserRouter>
  </StrictMode>,
);

// A phone takes a moment to open its sound, so it is made ready as the finger comes down, before the click.
window.addEventListener(
  'pointerdown',
  () => {
    if (useGameStore.getState().soundEnabled && !isAudioAwake()) wakeAudio();
  },
  { capture: true },
);

window.addEventListener('load', () => void fetchAhead());
