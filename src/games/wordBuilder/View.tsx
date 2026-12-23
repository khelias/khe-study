/** Sõnameister: letters laid on the log under the squirrel's oak until they name the picture. */
import React from 'react';
import { OakStage, type OakGameProps } from '../../components/oak/OakStage';
import { useTranslation } from '../../i18n/useTranslation';
import type { WordBuilderProblem } from '../../types/game';
import { WORD_BUILDER_CONFIG } from './config';

export const WordGameView: React.FC<OakGameProps<WordBuilderProblem>> = ({ problem, ...game }) => {
  const t = useTranslation();
  return (
    <OakStage
      {...game}
      task={{
        uid: problem.uid,
        parts: Array.from(problem.target),
        loose: problem.shuffled.map(({ id, char }) => ({ id, text: char })),
        given: problem.preFilledPositions,
      }}
      kind="letter"
      prompt={t.gameScreen.wordBuilder.instruction}
      asked={{ picture: problem.emoji }}
      askedTestId="word-builder-emoji"
      paidHints={WORD_BUILDER_CONFIG.paidHints}
    />
  );
};
