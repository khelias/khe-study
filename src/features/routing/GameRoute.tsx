import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { usePlaySessionStore } from '../../stores/playSessionStore';
import { useGameStore } from '../../stores/gameStore';
import { GameScreen } from '../gameplay/GameScreen';
import { GameResultScreen } from '../gameplay/GameResultScreen';
import { slugToGameId, isValidGameSlug } from '../../utils/gameSlug';
import { GAME_CONFIG, getMechanicIdForGame } from '../../games/data';
import { FIRST_PARAM } from '../../games/firstGame';
import { hasEndless } from '../../games/registry';
import { isNewHere } from '../../meta/newHere';
import { parsePathSlot } from '../../meta/path';
import { setDocumentTitle } from '../../i18n';
import { useTranslation } from '../../i18n/useTranslation';
import { useProfileText } from '../../hooks/useProfileText';
import { leaveForOldProgress } from '../../move/detour';
import { CLASS_PARAM, stageFromAddress } from '../../learner/classParam';

/**
 * GameRoute component handles direct navigation to a specific game via URL.
 * It initializes the game state and ensures proper profile behavior.
 */
export const GameRoute: React.FC = () => {
  const { gameSlug } = useParams<{ gameSlug: string }>();
  const navigate = useNavigate();
  // 'default' is the page's own load; any other key is a press inside the app.
  const { key } = useLocation();
  const [searchParams] = useSearchParams();
  const pathSlot = parsePathSlot(searchParams.get('path'));
  const wantsEndless = searchParams.has('endless');
  const isFirstThrow = searchParams.has(FIRST_PARAM);
  const klass = searchParams.get(CLASS_PARAM);
  const gameState = usePlaySessionStore((state) => state.gameState);
  const startGame = usePlaySessionStore((state) => state.startGame);
  const recordGameStart = useGameStore((state) => state.recordGameStart);
  const t = useTranslation();
  const { formatText } = useProfileText();
  const gameTitle = gameSlug
    ? t.games[slugToGameId(gameSlug) as keyof typeof t.games]?.title
    : undefined;
  const tabTitle = gameTitle ? formatText(gameTitle) : undefined;

  useEffect(() => {
    setDocumentTitle(tabTitle);
    return () => setDocumentTitle();
    // t: a language switch resets the title, also for a game named the same in both.
  }, [tabTitle, t]);

  // A child deleted in another tab leaves its game.
  const [playedBy] = useState(() => useGameStore.getState().activeLearnerId);
  const isGone = useGameStore((state) => !state.learners.some(({ id }) => id === playedBy));
  useEffect(() => {
    if (isGone) void navigate('/', { replace: true });
  }, [isGone, navigate]);

  // Start once per visit, so reaching round_over does not restart the game; a new game or another
  // round of the path starts again.
  const startedRef = useRef<string | null>(null);
  /** The visit that was a first throw as it began, which it stays once that is won. */
  const staysRef = useRef<string | null>(null);

  useEffect(() => {
    // Validate the game slug
    if (!gameSlug) {
      void navigate('/');
      return;
    }

    const gameId = slugToGameId(gameSlug);
    const validGameIds = Object.keys(GAME_CONFIG);

    if (!isValidGameSlug(gameSlug, validGameIds)) {
      // Invalid game slug, redirect to menu
      void navigate('/');
      return;
    }

    // The trip loads the page anew, and an iPhone then keeps it silent until a tap, which the first throw is not.
    if (isFirstThrow && isNewHere(useGameStore.getState().activeLearnerProfile))
      staysRef.current = key;
    // Not on the page's own load, or a search robot would be sent away too.
    if (key !== 'default' && staysRef.current !== key && leaveForOldProgress()) return;

    // Start the game only once per route visit
    const endless = wantsEndless && hasEndless(gameId);
    const visit = `${gameSlug} ${pathSlot} ${endless}`;
    if (startedRef.current !== visit && (gameState === 'menu' || gameState === 'round_over')) {
      startedRef.current = visit;
      const { activeLearnerProfile, setSchoolStage } = useGameStore.getState();
      const stage = stageFromAddress(klass, activeLearnerProfile);
      if (stage !== undefined) setSchoolStage(stage);
      // Check "first time" before incrementing so GameScreen can auto-show description
      const { stats, movesShown } = useGameStore.getState().activeLearnerProfile.meta;
      const isFirstTime = (stats?.gamesByType?.[gameId] ?? 0) === 0;
      const shows = GAME_CONFIG[gameId]?.showsFirstMove === true;
      const goesOn = startGame(gameId, {
        autoShowGameDescription: isFirstTime && !shows,
        firstMove: shows && !movesShown.includes(getMechanicIdForGame(gameId)),
        pathSlot,
        endless,
      });
      if (!goesOn) recordGameStart(gameId);
    }
  }, [
    gameSlug,
    gameState,
    navigate,
    startGame,
    recordGameStart,
    pathSlot,
    wantsEndless,
    isFirstThrow,
    klass,
    key,
  ]);

  // Render appropriate screen based on game state
  if (gameState === 'playing') {
    return <GameScreen />;
  }

  if (gameState === 'round_over') {
    return <GameResultScreen />;
  }

  // While initializing, show nothing (will redirect if invalid)
  return null;
};
