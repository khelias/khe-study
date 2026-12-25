import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './index.css';
import App from './App';
import { fetchPictures } from './components/pictures/sheet';
import { fetchPictureSets } from './components/world/pictureSet';
import { fetchSounds } from './engine/audio';
import { fetchCalls } from './games/lallipall/sounds';
import { registerServiceWorker } from './offline/register';
import { PRODUCT_ROOT } from './theme/productRoot';

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Root element not found');

createRoot(rootElement).render(
  <StrictMode>
    <BrowserRouter basename={PRODUCT_ROOT}>
      <App />
    </BrowserRouter>
  </StrictMode>,
);

registerServiceWorker();

// After the first screen has what it needs.
window.addEventListener('load', () => {
  setTimeout(() => {
    fetchSounds();
    fetchCalls();
    fetchPictureSets();
    fetchPictures();
  }, 2000);
});
