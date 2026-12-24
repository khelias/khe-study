/**
 * PaidHintButtons - Global hint system for games with star-based hints
 *
 * One lamp for the hints in GameConfig.paidHints. It opens what each does and costs (`HintOffer`); the
 * star goes when the child takes one there. The first of a round is free, so that a child without a
 * star gets out too.
 */

import React, { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { Lightbulb } from 'lucide-react';
import { flushSync } from 'react-dom';
import { useTranslation } from '../../i18n/useTranslation';
import { Z_INDEX } from '../../utils/zIndex';
import { hintPrice } from '../../engine/round';
import { usePlaySessionStore } from '../../stores/playSessionStore';
import type { PaidHint } from '../../types/game';
import { HintOffer } from './HintOffer';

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
  const [offered, setOffered] = useState<HTMLElement | null>(null);
  const round = usePlaySessionStore((state) => state.round);
  const close = useCallback(() => setOffered(null), []);
  // The view gives a new handler on every render; a taken hint calls the one of the game going on.
  const onHintRef = useRef(onHintClick);
  useLayoutEffect(() => {
    onHintRef.current = onHintClick;
  });
  const take = (id: string) => {
    flushSync(close);
    onHintRef.current(id);
  };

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

  const open = hints.filter((hint) => !disabled && !(isOff?.(hint.id) ?? false));
  const offers = open.map((hint) => ({
    id: hint.id,
    cost: hintPrice(round, hint.cost),
    title: getNestedValue(t, hint.labelKey) ?? '',
  }));
  /** Only a lamp that has something to give calls a child who is stuck. */
  const canTake = offers.some((offer) => offer.cost <= stars);
  return (
    <div className={containerClass} style={containerStyle}>
      <button
        type="button"
        data-testid="hint-lamp"
        aria-haspopup="dialog"
        aria-label={t.gameScreen.tipButton.show}
        onClick={(event) => setOffered(event.currentTarget)}
        disabled={open.length === 0}
        className={`ui-icon-btn ${canTake ? 'lamp' : ''}`}
      >
        <Lightbulb size={26} strokeWidth={2.5} fill="var(--sun)" aria-hidden />
      </button>
      {offered && offers.length > 0 && (
        <HintOffer hints={offers} stars={stars} beside={offered} onTake={take} onClose={close} />
      )}
    </div>
  );
};
