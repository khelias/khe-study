import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from '../../i18n/useTranslation';
import { usePlaySessionStore } from '../../stores/playSessionStore';
import { Z_INDEX } from '../../utils/zIndex';
import { FocusTrap } from '../AccessibilityHelpers';
import { HintIcon } from '../HintIcon';
import { Thing } from '../pictures/Thing';

const EDGE = 10;

interface HintOfferProps {
  /** What each hint does and costs; nothing when it is free. */
  hints: readonly { id: string; title: string; cost: number }[];
  stars: number;
  /** The hint's button, which the offer stands beside. */
  beside: HTMLElement;
  onTake: (id: string) => void;
  onClose: () => void;
}

/** What a paid hint does and costs, before a star goes for it. The game waits meanwhile. */
export const HintOffer: React.FC<HintOfferProps> = ({ hints, stars, beside, onTake, onClose }) => {
  const t = useTranslation();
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
          className="ui-card absolute w-[min(20rem,calc(100vw-20px))] p-3 text-lg leading-snug"
          style={place ?? { visibility: 'hidden' }}
          onClick={(event) => event.stopPropagation()}
        >
          <h2 id="hint-offer-title" className="sr-only">
            {t.gameScreen.tipButton.show}
          </h2>
          <ul className="flex flex-col gap-2">
            {hints.map(({ id, title, cost }) => (
              <li key={id}>
                <button
                  type="button"
                  data-testid={`hint-take-${id}`}
                  disabled={stars < cost}
                  onClick={() => onTake(id)}
                  className="ui-btn w-full justify-start gap-3 px-4 text-left disabled:opacity-60"
                >
                  <HintIcon id={id} size={24} strokeWidth={2.5} aria-hidden />
                  <span className="flex-1 leading-tight">{title}</span>
                  {cost > 0 && (
                    <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-surface py-0.5 pl-2.5 pr-1.5 text-base tabular-nums">
                      {cost}
                      <Thing name="star-gold" size={20} />
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </FocusTrap>
    </div>,
    document.body,
  );
};
