/** The packs of one mechanic to pick from (Numbrimadu, Võidujooks). */
import React from 'react';
import { useTranslation } from '../../i18n/useTranslation';
import { useProfileText } from '../../hooks/useProfileText';
import { AppModal, AppModalHeader } from '../../components/shared';
import type { GameConfig, MechanicConfig } from '../../types/game';

interface PackPickerModalProps {
  mechanicConfig: MechanicConfig;
  bindings: Array<{
    config: GameConfig;
    /** Null for a race, which has none. */
    level: number | null;
    isNew: boolean;
  }>;
  onSelect: (gameId: string) => void;
  onClose: () => void;
}

export const PackPickerModal: React.FC<PackPickerModalProps> = ({
  mechanicConfig,
  bindings,
  onSelect,
  onClose,
}) => {
  const t = useTranslation();
  const { formatText } = useProfileText();

  const heading = formatText(
    t.mechanics[mechanicConfig.id as keyof typeof t.mechanics]?.title ?? mechanicConfig.title,
  );

  return (
    <AppModal labelledBy="pack-picker-title" onClose={onClose} size="md">
      <AppModalHeader
        title={heading}
        titleId="pack-picker-title"
        subtitle={formatText(t.menuSpecific.choosePack)}
        onClose={onClose}
        closeLabel={String(t.common.close)}
      />

      <ul className="px-3 pb-3">
        {bindings.map(({ config, level, isNew }) => {
          const copy = t.games[config.id as keyof typeof t.games];
          const title = formatText(copy?.title ?? config.title);
          const desc = formatText(copy?.desc ?? config.desc);
          return (
            <li key={config.id} className="ui-row">
              <button
                type="button"
                onClick={() => onSelect(config.id)}
                className="flex min-h-16 w-full items-center gap-3 px-2 py-2 text-left"
                aria-label={`${title} - ${desc}`}
              >
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2 text-lg font-bold leading-snug">
                    {title}
                    {isNew && <span className="ui-pill">{formatText(t.menuSpecific.newGame)}</span>}
                  </span>
                  <span className="block leading-snug text-ink-2">{desc}</span>
                </span>
                {level !== null && (
                  <span className="ui-pill shrink-0 tabular-nums">
                    {formatText(t.game.level)} {level}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </AppModal>
  );
};
