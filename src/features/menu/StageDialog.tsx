import React from 'react';
import { AppModal, AppModalHeader } from '../../components/shared';
import { useProfileText } from '../../hooks/useProfileText';
import { useTranslation } from '../../i18n/useTranslation';
import { STAGE } from '../../learner';
import { useGameStore } from '../../stores/gameStore';

/** Where the learner goes to school, so that no game begins too easy or too hard. */
export const StageChoices: React.FC<{ onChosen: () => void }> = ({ onChosen }) => {
  const t = useTranslation();
  const { formatText } = useProfileText();
  const chosen = useGameStore((state) => state.activeLearnerProfile.schoolStage);
  const setSchoolStage = useGameStore((state) => state.setSchoolStage);
  return (
    <div className="home-answers">
      {Object.values(STAGE).map((stage) => (
        <button
          key={stage}
          type="button"
          aria-pressed={stage === chosen}
          onClick={() => {
            setSchoolStage(stage);
            onChosen();
          }}
          className={`ui-btn px-4 ${stage === chosen ? 'ui-btn-primary' : 'bg-sunken'}`}
        >
          {formatText(t.home.stages[stage])}
        </button>
      ))}
    </div>
  );
};

/** The same question on the parent's page. */
export const StageDialog: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const t = useTranslation();
  const { formatText } = useProfileText();
  return (
    <AppModal labelledBy="stage-dialog-title" onClose={onClose} size="sm" testId="stage-dialog">
      <AppModalHeader
        title={formatText(t.home.whichGrade)}
        titleId="stage-dialog-title"
        onClose={onClose}
        closeLabel={formatText(t.common.close)}
      />
      <div className="px-5 pb-5">
        <StageChoices onChosen={onClose} />
      </div>
    </AppModal>
  );
};
