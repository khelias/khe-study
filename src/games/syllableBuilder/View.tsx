/** Silbimeister: syllables laid on the log under the squirrel's oak until they name the picture. */
import React from 'react';
import { OakStage, type OakGameProps } from '../../components/oak/OakStage';
import { useTranslation } from '../../i18n/useTranslation';
import type { SyllableBuilderProblem } from '../../types/game';

export const SyllableGameView: React.FC<OakGameProps<SyllableBuilderProblem>> = ({
  problem,
  ...game
}) => {
  const t = useTranslation();
  return (
    <OakStage
      {...game}
      task={{ uid: problem.uid, parts: problem.syllables, loose: problem.shuffled }}
      kind="syllable"
      prompt={t.gameScreen.syllableBuilder.instruction}
      asked={{ picture: problem.emoji }}
      askedTestId="syllable-builder-picture"
    />
  );
};
