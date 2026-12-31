/** Lapsevanemale: the focus a parent picks for the active learner's path. */

import React, { useEffect } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useGameStore } from '../../stores/gameStore';
import { useTranslation } from '../../i18n/useTranslation';
import { useProfileText } from '../../hooks/useProfileText';
import { focusSubjectsFor, subjectOfSkill } from '../../games/pathCandidates';
import { isOpenFree, sameFocus } from '../../meta/path';
import { stageOf } from '../../learner';
import type { ParentFocus } from '../../meta/types';
import { AppModal, AppModalHeader } from '../../components/shared';
import { gameTitle, learnerName } from '../menu/gameTitle';
import { focusTopic, skillName, subjectName } from '../menu/focusTopic';

const subjectOfFocus = (focus: ParentFocus | null): string | null =>
  !focus ? null : focus.kind === 'subject' ? focus.subject : subjectOfSkill(focus.skillId);

const FocusChooser: React.FC = () => {
  const t = useTranslation();
  const { formatText } = useProfileText();
  const name = useGameStore((state) => state.activeLearnerProfile.displayName);
  const focus = useGameStore((state) => state.activeLearnerProfile.meta.focus);
  const stage = useGameStore((state) => stageOf(state.activeLearnerProfile));
  const path = useGameStore((state) => state.activeLearnerProfile.meta.path);
  const setParentFocus = useGameStore((state) => state.setParentFocus);
  const openSubject = subjectOfFocus(focus);

  const option = (label: string, value: ParentFocus | null, hint?: string, indent = false) => (
    <label
      key={label}
      className={`ui-row flex min-h-11 cursor-pointer items-center gap-3 py-2.5 ${indent ? 'pl-8' : ''}`}
    >
      <input
        type="radio"
        name="parent-focus"
        checked={sameFocus(focus, value)}
        onChange={() => setParentFocus(value)}
        className="h-5 w-5 shrink-0 accent-[var(--study)]"
      />
      <span className="flex flex-col">
        <span className={indent ? 'text-[15px]' : 'font-semibold'}>{formatText(label)}</span>
        {hint && <span className="text-sm text-muted">{formatText(hint)}</span>}
      </span>
    </label>
  );

  return (
    <div className="px-5 pb-6">
      <p className="mb-3 text-[15px] text-ink-2">{formatText(t.parent.intro)}</p>
      <fieldset>
        <legend className="sr-only">
          {formatText(t.parent.title.replace('{name}', learnerName(t, name)))}
        </legend>
        {option(t.parent.auto, null, t.parent.autoHint)}
        {focusSubjectsFor(stage).map(({ subject, skillIds }) => (
          <React.Fragment key={subject}>
            {option(subjectName(t, subject), {
              kind: 'subject',
              subject,
            })}
            {openSubject === subject &&
              skillIds.map((skillId) =>
                option(skillName(skillId), { kind: 'skill', skillId }, undefined, true),
              )}
          </React.Fragment>
        ))}
      </fieldset>
      {path && (
        <div className="mt-5 rounded-xl bg-sunken p-4" data-testid="parent-preview">
          <p className="ui-label mb-1">
            {formatText(t.parent.preview.replace('{name}', learnerName(t, name)))}
          </p>
          {focus && (
            <p className="font-semibold">
              {formatText(t.path.focusLine.replace('{topic}', focusTopic(t, focus)))}
            </p>
          )}
          <p className="text-[15px] text-ink-2">
            {path.slots
              .map((slot) =>
                formatText(isOpenFree(slot) ? t.path.freeForParent : gameTitle(t, slot.gameId)),
              )
              .join(', ')}
          </p>
        </div>
      )}
    </div>
  );
};

interface ParentModalProps {
  onClose: () => void;
}

export const ParentModal: React.FC<ParentModalProps> = ({ onClose }) => {
  const t = useTranslation();
  const { formatText } = useProfileText();
  const name = useGameStore((state) => state.activeLearnerProfile.displayName);
  const ensurePath = useGameStore((state) => state.ensurePath);

  // The preview shows the path, so there has to be one.
  useEffect(() => {
    ensurePath();
  }, [ensurePath]);

  return (
    <AppModal labelledBy="parent-modal-title" onClose={onClose} size="sm" testId="parent-modal">
      <AppModalHeader
        title={formatText(t.parent.title.replace('{name}', learnerName(t, name)))}
        titleId="parent-modal-title"
        icon={<ShieldCheck size={20} aria-hidden />}
        onClose={onClose}
        closeLabel={formatText(t.parent.close)}
      />
      <FocusChooser />
    </AppModal>
  );
};
