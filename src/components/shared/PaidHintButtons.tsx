/**
 * PaidHintButtons - Global hint system for games with star-based hints
 *
 * Renders hint buttons configured in GameConfig.paidHints
 */

import React from 'react';
import { useTranslation } from '../../i18n/useTranslation';
import { Z_INDEX } from '../../utils/zIndex';
import type { PaidHint } from '../../types/game';
import { Thing } from '../pictures/Thing';
import { HintIcon } from '../HintIcon';

interface PaidHintButtonsProps {
  hints: PaidHint[];
  stars: number;
  onHintClick: (hintId: string) => void;
  disabled?: boolean;
  /** A hint that has nothing to do right now. */
  isOff?: (hintId: string) => boolean;
  placement?: 'fixed' | 'inline';
}

export const PaidHintButtons: React.FC<PaidHintButtonsProps> = ({
  hints,
  stars,
  onHintClick,
  disabled = false,
  isOff,
  placement = 'fixed',
}) => {
  const t = useTranslation();

  if (hints.length === 0) return null;

  // Helper to get nested translation value
  const getNestedValue = (obj: unknown, path: string): string | undefined => {
    const parts = path.split('.');
    let current: unknown = obj;
    for (const part of parts) {
      if (typeof current === 'object' && current !== null && part in current) {
        current = (current as Record<string, unknown>)[part];
      } else {
        return undefined;
      }
    }
    return typeof current === 'string' ? current : undefined;
  };

  const containerClass =
    placement === 'inline'
      ? 'flex flex-wrap justify-center gap-2 sm:gap-3'
      : 'fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 flex flex-col gap-3';
  const containerStyle = placement === 'fixed' ? { zIndex: Z_INDEX.HINTS } : undefined;

  return (
    <div className={containerClass} style={containerStyle}>
      {hints.map((hint) => {
        const isDisabled = disabled || stars < hint.cost || (isOff?.(hint.id) ?? false);
        const rawLabel = getNestedValue(t, hint.labelKey);
        const costText = (
          hint.cost === 1 ? t.common.forStars_one : t.common.forStars_other
        ).replace('{count}', String(hint.cost));
        const labelText = rawLabel ? `${rawLabel} (${costText})` : costText;

        return (
          <button
            type="button"
            key={hint.id}
            data-testid={`paid-hint-${hint.id}`}
            onClick={() => !isDisabled && onHintClick(hint.id)}
            disabled={isDisabled}
            className="group relative ui-icon-btn sm:h-14 sm:w-14"
            title={labelText}
            aria-label={labelText}
          >
            <HintIcon id={hint.id} size={22} strokeWidth={2.5} aria-hidden />
            <span className="absolute -right-1.5 -top-1.5 inline-flex items-center gap-0.5 rounded-full bg-surface py-0.5 ring-2 ring-paper pl-1.5 pr-0.5 text-sm font-bold leading-none text-ink tabular-nums group-disabled:text-muted">
              {hint.cost}
              <Thing name="star-gold" size={16} />
            </span>
          </button>
        );
      })}
    </div>
  );
};
