import React from 'react';
import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import { useGameStore } from '../../stores/gameStore';
import { useTranslation } from '../../i18n/useTranslation';
import { useProfileText } from '../../hooks/useProfileText';
import { AppModal, AppModalHeader } from '../../components/shared';
import { learnerName } from './gameTitle';

/** Who plays now, and the way to the parent's page. */
export const LearnerDialog: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const t = useTranslation();
  const { formatText } = useProfileText();
  const learners = useGameStore((state) => state.learners);
  const activeId = useGameStore((state) => state.activeLearnerId);
  const setActiveLearner = useGameStore((state) => state.setActiveLearner);
  return (
    <AppModal labelledBy="learner-dialog-title" onClose={onClose} size="sm">
      <AppModalHeader
        title={formatText(t.home.whoPlays)}
        titleId="learner-dialog-title"
        onClose={onClose}
        closeLabel={formatText(t.common.close)}
      />
      <div className="flex flex-col gap-2.5 px-5 pb-5">
        {learners.map((learner) => {
          const active = learner.id === activeId;
          return (
            <button
              key={learner.id}
              type="button"
              aria-pressed={active}
              onClick={() => {
                setActiveLearner(learner.id);
                onClose();
              }}
              className="ui-btn w-full justify-between"
            >
              <span className="truncate">{learnerName(t, learner.displayName)}</span>
              {active && <Check size={22} strokeWidth={3} aria-hidden className="text-study" />}
            </button>
          );
        })}
        <Link
          to="/parent"
          className="mx-auto mt-2 flex min-h-11 items-center px-3 text-[17px] font-bold underline underline-offset-4"
        >
          {formatText(t.parent.entry)}
        </Link>
      </div>
    </AppModal>
  );
};
