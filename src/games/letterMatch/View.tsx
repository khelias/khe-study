/** Tähedetektiiv: the small letter that goes with the big one on the stump, laid on the log. */
import React from 'react';
import { OakStage, type OakGameProps } from '../../components/oak/OakStage';
import { useTranslation } from '../../i18n/useTranslation';
import type { LetterMatchProblem } from '../../types/game';

export const LetterMatchView: React.FC<OakGameProps<LetterMatchProblem>> = ({
  problem,
  ...game
}) => {
  const t = useTranslation();
  return (
    <OakStage
      {...game}
      task={{
        uid: problem.uid,
        parts: [problem.answer],
        loose: problem.options.map((letter) => ({ id: letter, text: letter })),
      }}
      kind="letter"
      prompt={t.gameScreen.letterMatch.instruction}
      asked={{ letter: problem.display }}
      askedTestId="letter-match-prompt"
      blockTestId="standard-answer"
    />
  );
};
