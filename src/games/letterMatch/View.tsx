/**
 * Tähedetektiiv: the small letter that goes with the big one on the stump, or the letters missing in
 * a stretch of the alphabet, laid on the log.
 */
import React from 'react';
import { OakStage, type OakGameProps } from '../../components/oak/OakStage';
import { useTranslation } from '../../i18n/useTranslation';
import type { LetterMatchProblem } from '../../types/game';
import { LETTER_MATCH_CONFIG } from './config';

const SEARCHED = { picture: '🔍' }; // design-lint-allow emoji: a picture's name, drawn from the sheet

export const LetterMatchView: React.FC<OakGameProps<LetterMatchProblem>> = ({
  problem,
  ...game
}) => {
  const text = useTranslation().gameScreen.letterMatch;
  return (
    <OakStage
      {...game}
      task={{
        uid: problem.uid,
        parts: problem.parts,
        given: problem.given,
        loose: problem.options.map((letter) => ({ id: letter, text: letter })),
      }}
      kind="letter"
      prompt={
        problem.display
          ? text.instruction
          : problem.parts.length - problem.given.length === 1
            ? text.missing
            : text.missingTwo
      }
      asked={problem.display ? { letter: problem.display } : SEARCHED}
      askedTestId="letter-match-prompt"
      blockTestId="standard-answer"
      paidHints={LETTER_MATCH_CONFIG.paidHints}
    />
  );
};
