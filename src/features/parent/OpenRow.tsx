import React from 'react';
import { ChevronRight } from 'lucide-react';
import { useProfileText } from '../../hooks/useProfileText';

export const rowClass =
  'ui-row flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left text-[17px]';

/** A row of the parent's page that opens something. */
export const OpenRow: React.FC<{ label: string; value?: string; onClick: () => void }> = ({
  label,
  value,
  onClick,
}) => {
  const { formatText } = useProfileText();
  return (
    <button type="button" onClick={onClick} className={rowClass}>
      <span className="min-w-0 flex-1">
        <span className="font-bold">{formatText(label)}</span>
        {value && <span className="block text-[15px] text-ink-2">{formatText(value)}</span>}
      </span>
      <ChevronRight size={22} aria-hidden className="shrink-0 text-muted" />
    </button>
  );
};
