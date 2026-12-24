/** What a figure or a treasure is: its name and one sentence; the book opens its folk name and story. */
import React, { useState } from 'react';
import { BookOpen, Play, X } from 'lucide-react';

export interface Told {
  name: string;
  desc: string;
  folk?: string;
  story?: string;
  /** When it is best seen, and where the folk name and story come from. */
  when?: string;
  source?: string;
}

interface CardProps {
  told: Told;
  labels: { book: string; next: string; close: string };
  /** On to the next figure, or only out of the card. */
  onNext?: () => void;
  onClose?: () => void;
  ref?: React.Ref<HTMLElement>;
}

export const Card: React.FC<CardProps> = ({ told, labels, onNext, onClose, ref }) => {
  const [open, setOpen] = useState(false);
  const { name, desc, folk, story, when, source } = told;
  const more = [when, folk, story].some(Boolean);
  return (
    <section
      ref={ref}
      data-testid="star-card"
      data-card-up
      aria-label={name}
      className="star-card world-say absolute z-10 flex items-end gap-3 p-4"
    >
      <div className="min-w-0 flex-1 self-center">
        <h2 className="ui-heading text-[28px] leading-tight md:text-[34px]">{name}</h2>
        <p className="text-balance text-lg leading-snug md:text-xl">{desc}</p>
        {open && (
          <div data-testid="star-story" className="mt-2 text-base leading-snug md:text-lg">
            {when && <p>{when}</p>}
            {folk && <p className="mt-2 font-bold">{folk}</p>}
            {story && <p className="mt-1">{story}</p>}
            {source && <p className="mt-2 text-sm text-ink-2">{source}</p>}
          </div>
        )}
      </div>
      <div className="sticky bottom-0 flex flex-none items-center gap-2 low:flex-col-reverse">
        {more && (
          <button
            type="button"
            data-testid="star-book"
            aria-label={labels.book}
            aria-expanded={open}
            onClick={() => setOpen(!open)}
            className="ui-icon-btn star-sign h-13 w-13"
          >
            <BookOpen size={26} strokeWidth={2.5} aria-hidden />
          </button>
        )}
        {onNext && (
          <button
            type="button"
            data-testid="star-next"
            aria-label={labels.next}
            onClick={onNext}
            className="ui-icon-btn world-go h-17 w-17"
          >
            <Play size={32} fill="currentColor" aria-hidden />
          </button>
        )}
        {onClose && (
          <button
            type="button"
            data-testid="star-close"
            aria-label={labels.close}
            onClick={onClose}
            className="ui-icon-btn star-sign h-13 w-13"
          >
            <X size={28} strokeWidth={3} aria-hidden />
          </button>
        )}
      </div>
    </section>
  );
};
