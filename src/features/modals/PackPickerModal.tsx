/** The packs of one mechanic to pick from (Numbrimadu, Võidujooks). */
import React, { useState } from 'react';
import { useTranslation } from '../../i18n/useTranslation';
import { useProfileText } from '../../hooks/useProfileText';
import { AppModal, AppModalHeader } from '../../components/shared';
import { Thing } from '../../components/pictures/Thing';
import { menuObject } from '../../games/menuObject';
import { fill } from '../../utils/fill';
import type { GameConfig, MechanicConfig } from '../../types/game';

interface PackPickerModalProps {
  /** What the packs share. */
  card: GameConfig | MechanicConfig;
  /** Those to choose from at once, and those behind a button. */
  suited: readonly GameConfig[];
  others: readonly GameConfig[];
  onSelect: (gameId: string) => void;
  onClose: () => void;
}

export const PackPickerModal: React.FC<PackPickerModalProps> = ({
  card,
  suited,
  others,
  onSelect,
  onClose,
}) => {
  const t = useTranslation();
  const { formatText } = useProfileText();
  const [all, setAll] = useState(false);

  const heading = formatText(t.mechanics[card.id as keyof typeof t.mechanics]?.title ?? card.title);
  /** Sums and differences go up to a number, tables from one to it. */
  const range = ({ sign, to }: NonNullable<GameConfig['drills']>): string =>
    sign === '+' || sign === '−'
      ? formatText(fill(t.menuSpecific.numbersTo, { count: to }))
      : `1–${to}`;

  return (
    <AppModal labelledBy="pack-picker-title" onClose={onClose} size="md">
      <AppModalHeader
        title={heading}
        titleId="pack-picker-title"
        icon={<Thing name={menuObject(card.id)} size={56} className="-my-3" />}
        onClose={onClose}
        closeLabel={String(t.common.close)}
      />

      <ul className="grid grid-cols-2 gap-2.5 px-4 pb-4">
        {[...suited, ...(all ? others : [])].map((config) => {
          const copy = t.games[config.id as keyof typeof t.games];
          const title = formatText(copy?.title ?? config.title);
          const desc = formatText(copy?.desc ?? config.desc);
          return (
            <li key={config.id} className="only:col-span-2">
              <button
                // The button that had the focus is gone.
                autoFocus={config === others[0]}
                type="button"
                onClick={() => onSelect(config.id)}
                className="ui-card flex h-full min-h-32 w-full flex-col items-center justify-center gap-1 bg-sunken px-2 py-2.5 text-center text-xl font-bold leading-tight transition-transform duration-100 active:scale-95 squat:min-h-24"
                aria-label={`${title} - ${desc}`}
              >
                {config.drills ? (
                  <>
                    <span className="font-display text-[64px] font-normal leading-[0.9] text-study">
                      {config.drills.sign}
                    </span>
                    {range(config.drills)}
                  </>
                ) : (
                  <>
                    <Thing name={menuObject(config.id)} size={72} />
                    <span className="text-[17px]">{title}</span>
                  </>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      {others.length > 0 && !all && (
        <div className="px-4 pb-4">
          <button type="button" onClick={() => setAll(true)} className="ui-btn w-full">
            {formatText(t.menuSpecific.showAllPacks)}
          </button>
        </div>
      )}
    </AppModal>
  );
};
