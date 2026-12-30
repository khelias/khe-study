/**
 * Where the child goes to school, asked on home in signs a small child knows: blocks for the kindergarten
 * and numbers for the grades (ADR 0009 point 3). Who is in the kindergarten then shows whether it reads.
 */
import React, { useState } from 'react';
import { ArrowLeft, X } from 'lucide-react';
import { Picture } from '../../components/pictures/Picture';
import { Thing } from '../../components/pictures/Thing';
import { useProfileText } from '../../hooks/useProfileText';
import { useTranslation } from '../../i18n/useTranslation';
import { STAGE, type SchoolStage } from '../../learner';
import { useGameStore } from '../../stores/gameStore';
import { Says } from './Says';

const GRADES = [STAGE.grade1, STAGE.grade2, STAGE.grade3];
/** All three begin with one letter in Estonian, so that it alone does not tell; the right one is not first. */
const ANIMALS = [
  { name: 'dog', picture: '🐶' }, // design-lint-allow emoji: names the picture
  { name: 'cat', picture: '🐱' }, // design-lint-allow emoji: names the picture
  { name: 'fish', picture: '🐟' }, // design-lint-allow emoji: names the picture
] as const;

export const StageQuestion: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const t = useTranslation();
  const { formatText } = useProfileText();
  const setSchoolStage = useGameStore((state) => state.setSchoolStage);
  const [reads, setReads] = useState(false);
  const choose = (stage: SchoolStage) => {
    setSchoolStage(stage);
    onClose();
  };
  const { reading, kindergarten, grades, whichGrade } = t.home;
  return (
    <section data-testid="stage-question" data-home-asks aria-labelledby="stage-question-title">
      <div className="stage-title">
        {reads && (
          <button
            type="button"
            onClick={() => setReads(false)}
            className="ui-icon-btn bg-sunken"
            aria-label={formatText(reading.back)}
          >
            <ArrowLeft size={22} strokeWidth={3} aria-hidden />
          </button>
        )}
        <Says key={String(reads)} id="stage-question-title" asks>
          {formatText(reads ? reading.asks : whichGrade)}
        </Says>
        {!reads && (
          <button
            type="button"
            onClick={onClose}
            className="ui-icon-btn stage-close bg-sunken"
            aria-label={formatText(t.common.close)}
          >
            <X size={22} strokeWidth={3} aria-hidden />
          </button>
        )}
      </div>
      {reads ? (
        <>
          <p className="stage-word">{reading.word}</p>
          <div className="stage-choices">
            {ANIMALS.map(({ name, picture }) => (
              <button
                key={name}
                type="button"
                aria-label={formatText(reading[name])}
                onClick={() => choose(name === 'cat' ? STAGE.reader : STAGE.kindergarten)}
                className="home-card stage-choice"
              >
                <Picture of={picture} size={56} />
              </button>
            ))}
            <button
              type="button"
              aria-label={formatText(reading.notYet)}
              onClick={() => choose(STAGE.kindergarten)}
              className="home-card stage-choice"
            >
              <b aria-hidden>?</b>
            </button>
          </div>
        </>
      ) : (
        <div className="stage-choices">
          <button
            type="button"
            onClick={() => setReads(true)}
            className="home-card stage-choice stage-choice-wide"
          >
            <Thing name="letter-match" size={88} className="-my-2" />
            {formatText(kindergarten)}
          </button>
          {grades.map(({ number, is, more }, i) => (
            <button
              key={number}
              type="button"
              onClick={() => choose(GRADES[i]!)}
              className="home-card stage-choice"
            >
              <b>{number}</b>{' '}
              <span>
                {formatText(is)}
                {more && <i> {formatText(more)}</i>}
              </span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
};
