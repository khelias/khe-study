import React from 'react';
import { Lightbulb } from 'lucide-react';
import { playSound } from '../engine/audio';
import { useTranslation } from '../i18n/useTranslation';
import { useProfileText } from '../hooks/useProfileText';

interface TipButtonProps {
  onTip?: () => void;
  soundEnabled: boolean;
  disabled?: boolean;
}

export const TipButton: React.FC<TipButtonProps> = ({ onTip, soundEnabled, disabled = false }) => {
  const t = useTranslation();
  const { formatText } = useProfileText();
  const label = formatText(
    disabled ? t.gameScreen.tipButton.unavailable : t.gameScreen.tipButton.show,
  );

  const handleClick = (): void => {
    if (disabled) return;
    playSound('click', soundEnabled);
    if (onTip) onTip();
  };

  return (
    <button
      onClick={handleClick}
      disabled={disabled}
      className="ui-icon-btn lamp bg-surface transition-colors enabled:active:bg-sunken"
      aria-label={label}
      title={label}
    >
      <Lightbulb size={26} strokeWidth={2.5} fill="var(--sun)" aria-hidden />
    </button>
  );
};
