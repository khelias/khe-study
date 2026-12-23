import React from 'react';
import { Check, X } from 'lucide-react';
import type { AnswerMark } from '../../hooks/useAnswerMarks';

/** The tick or cross beside a marked answer's content. */
export const AnswerMarkIcon: React.FC<{ mark: AnswerMark | null }> = ({ mark }) => {
  if (mark === 'right') return <Check size={20} strokeWidth={3} aria-hidden className="shrink-0" />;
  if (mark === 'wrong') return <X size={18} strokeWidth={3} aria-hidden className="shrink-0" />;
  return null;
};

/** The same mark in a corner of a drawn answer, whose picture leaves no room beside its content. */
export const AnswerBadge: React.FC<{ mark: AnswerMark | null; className?: string }> = ({
  mark,
  className = 'right-0 top-0',
}) =>
  mark && (
    <span
      className={`absolute grid size-7 place-items-center rounded-full bg-surface ${mark === 'right' ? 'text-ok' : 'text-bad'} ${className}`}
    >
      <AnswerMarkIcon mark={mark} />
    </span>
  );
