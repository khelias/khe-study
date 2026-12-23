import React from 'react';
import { useTranslation } from '../../i18n/useTranslation';
import { AppModal, AppModalHeader } from '../../components/shared';
import { Thing } from '../../components/pictures/Thing';

/** How the app works, for a parent. */
export const TutorialModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const t = useTranslation();
  const { path, rounds, levels, rewards } = t.tutorial;
  const points = [
    { ...path, thing: 'robo-path' },
    { ...rounds, thing: 'heart-full' },
    { ...levels, thing: 'balance-scale' },
    { ...rewards, thing: 'star-gold' },
  ];

  return (
    <AppModal labelledBy="tutorial-modal-title" onClose={onClose}>
      <AppModalHeader
        title={t.parent.howItWorks}
        titleId="tutorial-modal-title"
        onClose={onClose}
        closeLabel={t.common.close}
      />
      <ul className="min-h-0 flex-1 overflow-y-auto px-5 pb-5">
        {points.map(({ title, content, thing }) => (
          <li key={thing} className="ui-row flex items-start gap-4 py-4">
            <Thing name={thing} size={44} />
            <div>
              <h3 className="font-bold">{title}</h3>
              <p className="text-ink-2">{content}</p>
            </div>
          </li>
        ))}
      </ul>
    </AppModal>
  );
};
