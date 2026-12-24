import React from 'react';
import { AppModal, AppModalHeader } from '../../components/shared';
import { useProfileText } from '../../hooks/useProfileText';
import { useTranslation } from '../../i18n/useTranslation';
import { useGameStore } from '../../stores/gameStore';

/** The last one stands for every older child too. */
const OLDEST = 10;
const AGES = [4, 5, 6, 7, 8, 9, OLDEST];

/** How old the learner is, so that no game begins too easy; asked once, and on the parent's page. */
export const AgeDialog: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const t = useTranslation();
  const { formatText } = useProfileText();
  const age = useGameStore((state) => state.activeLearnerProfile.ageHint);
  const setLearnerAge = useGameStore((state) => state.setLearnerAge);
  return (
    <AppModal labelledBy="age-dialog-title" onClose={onClose} size="sm" testId="age-dialog">
      <AppModalHeader
        title={formatText(t.home.howOld)}
        titleId="age-dialog-title"
        onClose={onClose}
        closeLabel={formatText(t.common.close)}
      />
      <div className="grid grid-cols-4 gap-2.5 px-5 pb-5">
        {AGES.map((years) => (
          <button
            key={years}
            type="button"
            aria-pressed={years === age}
            onClick={() => {
              setLearnerAge(years);
              onClose();
            }}
            className={`ui-btn min-h-16 px-0 text-[27px] tabular-nums ${years === age ? 'ui-btn-primary' : ''}`}
          >
            {years === OLDEST ? `${years}+` : years}
          </button>
        ))}
      </div>
    </AppModal>
  );
};
