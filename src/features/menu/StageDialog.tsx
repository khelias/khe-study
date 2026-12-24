import React from 'react';
import { AppModal, AppModalHeader } from '../../components/shared';
import { useProfileText } from '../../hooks/useProfileText';
import { useTranslation } from '../../i18n/useTranslation';
import { STAGE } from '../../learner';
import { useGameStore } from '../../stores/gameStore';

/** Where the learner goes to school, so that no game begins too easy or too hard; also on the parent's page. */
export const StageDialog: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const t = useTranslation();
  const { formatText } = useProfileText();
  const chosen = useGameStore((state) => state.activeLearnerProfile.schoolStage);
  const setSchoolStage = useGameStore((state) => state.setSchoolStage);
  return (
    <AppModal labelledBy="stage-dialog-title" onClose={onClose} size="sm" testId="stage-dialog">
      <AppModalHeader
        title={formatText(t.home.whichGrade)}
        titleId="stage-dialog-title"
        onClose={onClose}
        closeLabel={formatText(t.common.close)}
      />
      <div className="grid gap-2.5 px-5 pb-5">
        {Object.values(STAGE).map((stage) => (
          <button
            key={stage}
            type="button"
            aria-pressed={stage === chosen}
            onClick={() => {
              setSchoolStage(stage);
              onClose();
            }}
            className={`ui-btn min-h-14 px-4 text-xl ${stage === chosen ? 'ui-btn-primary' : ''}`}
          >
            {formatText(t.home.stages[stage])}
          </button>
        ))}
      </div>
    </AppModal>
  );
};
