import React, { useEffect, useLayoutEffect } from 'react';
import { Navigate, Outlet, Routes, Route } from 'react-router-dom';
import { ErrorBoundary } from './engine/errorBoundary';
import { ErrorPage } from './features/error/ErrorPage';
import { endDeleted } from './stores/gameStore';
import { usePlaySessionStore } from './stores/playSessionStore';
import { ChooseScreen } from './features/menu/ChooseScreen';
import { HomeScreen } from './features/menu/HomeScreen';
import { CampScreen } from './features/map/CampScreen';
import { MapScreen } from './features/map/MapScreen';
import { AlbumScreen } from './features/album/AlbumScreen';
import { ParentScreen } from './features/parent/ParentScreen';
import { GameRoute } from './features/routing/GameRoute';
import { LocaleInUrl } from './features/routing/LocaleInUrl';
import { ThemeApplier } from './features/theme/ThemeApplier';

// Games play only under /games/:slug, so reaching another page (the back button included) ends the one running.
const OutsideGame: React.FC = () => {
  const gameState = usePlaySessionStore((state) => state.gameState);
  const returnToMenu = usePlaySessionStore((state) => state.returnToMenu);

  // Before paint, so leaving a game shows no blank frame.
  useLayoutEffect(() => {
    if (gameState !== 'menu') returnToMenu();
  }, [gameState, returnToMenu]);

  // After the game's own cleanups, which write.
  useEffect(endDeleted, []);

  return gameState === 'menu' ? <Outlet /> : null;
};

const App: React.FC = () => (
  <ErrorBoundary fallback={<ErrorPage />}>
    <ThemeApplier />
    <LocaleInUrl />
    <div className="app-bg h-dvh overflow-hidden font-sans">
      <Routes>
        <Route element={<OutsideGame />}>
          <Route path="/" element={<HomeScreen />} />
          <Route path="/choose" element={<ChooseScreen />} />
          <Route path="/map" element={<MapScreen />} />
          <Route path="/camps/:place" element={<CampScreen />} />
          {/* Where a full camp was before it moved to the album. */}
          <Route path="/map/:place" element={<CampScreen />} />
          <Route path="/album" element={<AlbumScreen />} />
          <Route path="/parent" element={<ParentScreen />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
        <Route path="/games/:gameSlug" element={<GameRoute />} />
      </Routes>
    </div>
  </ErrorBoundary>
);

export default App;
