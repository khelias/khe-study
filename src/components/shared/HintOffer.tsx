import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useProfileText } from '../../hooks/useProfileText';
import { useTranslation } from '../../i18n/useTranslation';
import { usePlaySessionStore } from '../../stores/playSessionStore';
import { Z_INDEX } from '../../utils/zIndex';
import { FocusTrap } from '../AccessibilityHelpers';
import { Thing } from '../pictures/Thing';

const EDGE = 10;

interface HintOfferProps {
  /** What the hint does. */
  title: string;
  cost: number;
  stars: number;
  /** The hint's button, which the offer stands beside. */
  beside: HTMLElement;
  onTake: () => void;
  onClose: () => void;
}

/** What a paid hint does and costs, before a star goes for it. The game waits meanwhile. */
export const HintOffer: React.FC<HintOfferProps> = ({
  title,
  cost,
  stars,
  beside,
  onTake,
  onClose,
}) => {
  const t = useTranslation();
  const { formatText } = useProfileText();
  const text = t.gameScreen.hintOffer;
  const boxRef = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<{ left: number; top: number } | null>(null);
  const setHintOpen = usePlaySessionStore((state) => state.setHintOpen);

  useEffect(() => {
    setHintOpen(true);
    return () => setHintOpen(false);
  }, [setHintOpen]);

  useLayoutEffect(() => {
    const put = () => {
      const box = boxRef.current;
      if (!box) return;
      const button = beside.getBoundingClientRect();
      const under = button.bottom + EDGE;
      const room = window.innerHeight - EDGE - box.offsetHeight;
      setPlace({
        left: Math.max(EDGE, Math.min(button.left, window.innerWidth - EDGE - box.offsetWidth)),
        top: Math.max(EDGE, under <= room ? under : button.top - EDGE - box.offsetHeight),
      });
    };
    put();
    window.addEventListener('resize', put);
    return () => window.removeEventListener('resize', put);
  }, [beside]);

  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', press);
    return () => window.removeEventListener('keydown', press);
  }, [onClose]);

  return createPortal(
    <div className="fixed inset-0 font-sans" style={{ zIndex: Z_INDEX.MODALS }} onClick={onClose}>
      <FocusTrap>
        <div
          ref={boxRef}
          role="dialog"
          aria-modal
          aria-labelledby="hint-offer-title"
          data-testid="hint-offer"
          className="ui-card absolute w-[min(17rem,calc(100vw-20px))] p-4 text-lg leading-snug"
          style={place ?? { visibility: 'hidden' }}
          onClick={(event) => event.stopPropagation()}
        >
          <p id="hint-offer-title" className="font-bold">
            {title}
          </p>
          {stars >= cost ? (
            <>
              <p className="mb-3 mt-1 flex items-center gap-1">
                {formatText(text.youHave).replace('{count}', String(stars))}
                <Thing name="star-gold" size={22} />
              </p>
              <button
                type="button"
                data-testid="hint-take"
                onClick={onTake}
                className="ui-btn ui-btn-primary w-full gap-2"
              >
                {formatText(text.take)}
                <span className="inline-flex items-center gap-0.5 rounded-full bg-surface py-0.5 pl-2.5 pr-1.5 text-base tabular-nums">
                  {cost}
                  <Thing name="star-gold" size={18} />
                </span>
              </button>
            </>
          ) : (
            <p className="mt-1">
              {formatText(cost === 1 ? text.tooFew_one : text.tooFew_other).replace(
                '{count}',
                String(cost),
              )}
            </p>
          )}
        </div>
      </FocusTrap>
    </div>,
    document.body,
  );
};
