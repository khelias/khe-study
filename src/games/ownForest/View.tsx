/**
 * Oma mets in the lit world (ADR 0008): a sign on the ground tells who came by, and that animal moves
 * in once the child has given it its home and its food. The forest stays the learner's, by the real
 * day, hour and season.
 */
import React, { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { markNudge, useFirstMove } from '../../components/markFirst';
import { PaidHintButtons } from '../../components/shared';
import { SignButton } from '../../components/shared/Sign';
import { isLarge, isLow } from '../../components/world/fit';
import { HeldContext } from '../../components/world/held';
import { WorldFrame } from '../../components/world/WorldFrame';
import { ANIMAL_ITEMS } from '../../curriculum/packs/nature/forest';
import { aheadOf, seasonOf, tellingAt, type ForestAnimal } from '../../engine/ownForest';
import { useEliminateWrongOption } from '../../hooks/useEliminateWrongOption';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { getLocale } from '../../i18n';
import { useTranslation } from '../../i18n/useTranslation';
import { usePlaySessionStore } from '../../stores/playSessionStore';
import type { OwnForestProblem } from '../../types/game';
import { GAME_CONFIG } from '../data';
import type { GameViewProps } from '../registry';
import { Book } from './Book';
import { Cards, Trace } from './Cards';
import { Fitted } from './Fitted';
import { layCards, layForest } from './layout';
import { figure, forestPictures, optionDrawing, soilOf } from './pictures';
import { Scene } from './Scene';
import { callOut, useForestTime, useOwnForest } from './useOwnForest';
import { animalName, ask, sentence, told } from './words';

interface OwnForestViewProps extends Omit<GameViewProps, 'problem'> {
  problem: OwnForestProblem;
  stars?: number;
  spendStars?: (count: number) => boolean;
}

export const OwnForestView: React.FC<OwnForestViewProps> = ({
  problem,
  onAnswer,
  soundEnabled,
  stars = 0,
  spendStars,
  paused = false,
}) => {
  const t = useTranslation();
  const text = t.games.own_forest;
  const locale = getLocale();
  const first = useFirstMove();
  const time = useForestTime();
  const season = seasonOf(time.month);
  const ready = forestPictures(season).useReady();
  const [bookOpen, setBookOpen] = useState(false);
  const { forest, play, marks, pick, goOn } = useOwnForest(problem, {
    time,
    paused: paused || bookOpen,
    soundEnabled,
    onAnswer,
  });
  const { phase, task, change } = play;
  const { level } = problem;
  const asks = phase === 'ask';
  const missed = marks.wrong.length > 0;

  const { options, right } = task;
  const wrong = options.filter((one) => one !== right && !marks.wrong.includes(one));
  const { eliminated, eliminate } = useEliminateWrongOption(wrong, [task], spendStars);
  const hints = GAME_CONFIG.own_forest?.paidHints ?? [];
  const playing = usePlaySessionStore((state) => state.round?.status === 'playing');

  const comes = change?.movesIn;
  /** Why it is worth coming back. */
  const ahead = () => {
    const what = aheadOf(forest, time, ANIMAL_ITEMS);
    return (
      what &&
      {
        hollow: text.hollowTomorrow,
        someone: text.tomorrow,
        spring: text.inSpring,
        nobody: text.allHere,
      }[what]
    );
  };
  const lines =
    phase === 'met' && comes
      ? [
          text.movedIn.replace('{who}', animalName(comes, locale)),
          ANIMAL_ITEMS[comes].fact[locale],
          ahead(),
        ]
      : phase === 'told'
        ? [told(task, time.month, text, locale)]
        : ask({ task, level, month: time.month, missed }, text, locale);
  const [say = '', ...more] = lines.filter((line) => !!line).map((line) => sentence(line!));

  const openBook = () => {
    // Whoever looks it up has had help with this one, as with the lamp's.
    if (asks) usePlaySessionStore.getState().payForHint(0);
    setBookOpen(true);
  };
  const call = (animal: ForestAnimal) => callOut(animal, soundEnabled);

  /** What the question is about, beside its words. */
  const picture = (side: number) => {
    if (!asks) return null;
    if (task.kind === 'sign') {
      if (task.clue === 'riddle') return null;
      return (
        <span
          className={`grid shrink-0 place-items-center rounded-xl p-1.5 ${task.animal === 'bat' ? 'forest-dusk' : soilOf(season)}`}
        >
          <Trace animal={task.animal} size={side} sign={task.clue === 'sign'} />
        </span>
      );
    }
    if (task.kind !== 'home' && task.kind !== 'food') return null;
    const shown = tellingAt(level) === 'picture' || missed;
    return (
      <span className="flex shrink-0 items-end gap-1">
        {!task.guest && (
          <Fitted drawing={figure(task.animal, season)} width={side * 0.8} height={side * 0.8} />
        )}
        {shown && (
          <Fitted drawing={optionDrawing(task.right, season)} width={side} height={side * 0.9} />
        )}
      </span>
    );
  };

  return (
    <div className="absolute inset-0 isolate">
      <HeldContext value={paused || bookOpen}>
        <WorldFrame
          taskKey={problem.uid}
          ready={ready}
          status={[say, ...more].join(' ')}
          className="forest"
          prompt={
            <PromptCard say={say} more={more}>
              {picture}
            </PromptCard>
          }
          promptTo={(safe) => (isLow(safe) ? layForest(safe, safe).dock.width + 16 : undefined)}
          promptFrom={(safe) => (isLow(safe) ? 76 : undefined)}
          hint={
            <PaidHintButtons
              hints={hints}
              stars={stars}
              isOff={() => !asks || wrong.length - eliminated.length < 1}
              onHintClick={() => eliminate()}
              placement="inline"
            />
          }
        >
          {(screen, safe) => {
            const low = isLow(safe);
            const layout = layForest(screen, safe);
            const cards = layCards(layout, options.length, low);
            const { dock } = layout;
            return (
              <>
                <Scene
                  forest={forest}
                  time={time}
                  layout={layout}
                  task={task}
                  phase={phase}
                  comes={comes}
                  laid={change?.thing}
                  onCall={call}
                />
                {phase !== 'met' && (
                  <div key={`${task.kind} ${task.animal}`} data-testid="forest-cards">
                    <Cards
                      task={task}
                      cards={cards}
                      season={season}
                      withTraces={tellingAt(level) === 'picture'}
                      right={right}
                      first={first && asks}
                      locked={!asks}
                      gone={eliminated}
                      markOf={marks.markOf}
                      onPick={pick}
                    />
                  </div>
                )}
                {phase === 'met' && playing && (
                  <div className="absolute grid place-items-center" style={dock}>
                    <SignButton
                      sign="next"
                      main
                      label={text.goOn}
                      size={isLarge(safe) ? 92 : 76}
                      className="ui-sign-calls"
                      data-testid="forest-next"
                      {...markNudge(true)}
                      onClick={goOn}
                    />
                  </div>
                )}
                <button
                  type="button"
                  data-testid="forest-book"
                  aria-haspopup="dialog"
                  aria-label={text.book}
                  className="ui-icon-btn absolute z-40"
                  style={{ left: safe.left + 12, top: safe.top + (low ? 64 : 8) }}
                  onClick={openBook}
                >
                  <BookOpen size={26} strokeWidth={2.5} aria-hidden />
                </button>
              </>
            );
          }}
        </WorldFrame>
      </HeldContext>
      {bookOpen && (
        <Book
          forest={forest}
          time={time}
          soundEnabled={soundEnabled}
          onClose={() => setBookOpen(false)}
        />
      )}
    </div>
  );
};

/** The words, and what they are about on their left; smaller where the screen is low. */
const PromptCard: React.FC<{
  say: string;
  more: readonly string[];
  children: (side: number) => React.ReactNode;
}> = ({ say, more, children }) => {
  const low = useMediaQuery('(max-height: 520px) and (orientation: landscape)');
  const wide = useMediaQuery('(min-width: 768px)');
  const side = low ? 46 : wide ? 104 : 76;
  const drawn = children(side);
  return (
    <div data-testid="forest-prompt" className="flex items-center justify-center gap-3">
      {drawn}
      <div>
        <p className={`text-balance ${say.length > 42 ? 'world-prompt-long' : ''}`}>{say}</p>
        {more.map((line) => (
          <p key={line} className="world-prompt-sub mt-0.5 text-balance leading-snug">
            {line}
          </p>
        ))}
      </div>
    </div>
  );
};
