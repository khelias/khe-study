/**
 * LevelSelectorModal Component
 *
 * Modal for playing the current game at a level the learner has reached.
 */

import React, { useState } from 'react';
import { useTranslation } from '../../i18n/useTranslation';
import { useProfileText } from '../../hooks/useProfileText';
import { useGameStore } from '../../stores/gameStore';
import { AppModal, AppModalHeader } from '../../components/shared';

interface LevelSelectorModalProps {
  currentLevel: number;
  gameType: string;
  onClose: () => void;
  onLevelChange: (level: number) => void;
}

export const LevelSelectorModal: React.FC<LevelSelectorModalProps> = ({
  currentLevel,
  gameType,
  onClose,
  onLevelChange,
}) => {
  const t = useTranslation();
  const { formatText } = useProfileText();
  const highestLevel = useGameStore((state) => state.getLevelProgress(gameType).highestLevel);
  const [selectedLevel, setSelectedLevel] = useState<number>(currentLevel);

  const handleConfirm = () => {
    if (selectedLevel !== currentLevel) {
      onLevelChange(selectedLevel);
    }
    onClose();
  };

  // Only reached levels (ADR 0005 point 3).
  const levels = Array.from({ length: highestLevel }, (_, i) => i + 1);

  return (
    <AppModal labelledBy="level-selector-title" onClose={onClose} size="md">
      <AppModalHeader
        title={formatText(String(t.gameScreen.selectLevel))}
        titleId="level-selector-title"
        onClose={onClose}
        closeLabel={formatText(t.common.close)}
      />

      <div className="px-5 pb-5">
        <div className="mb-5 grid max-h-[50dvh] grid-cols-5 gap-2 overflow-y-auto p-1">
          {levels.map((level) => (
            <button
              key={level}
              type="button"
              onClick={() => setSelectedLevel(level)}
              aria-pressed={selectedLevel === level}
              className={`ui-btn min-h-14 px-0 text-xl tabular-nums ${selectedLevel === level ? 'ui-btn-primary' : ''}`}
            >
              {level}
            </button>
          ))}
        </div>
        <p className="mb-5 text-ink-2">{formatText(t.gameScreen.moreLevels)}</p>
        <div className="flex gap-2.5">
          <button type="button" onClick={onClose} className="ui-btn flex-1 px-3">
            {formatText(t.common.cancel)}
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={selectedLevel === currentLevel}
            className="ui-btn ui-btn-primary flex-1 px-3"
          >
            {formatText(t.common.confirm)}
          </button>
        </div>
      </div>
    </AppModal>
  );
};
