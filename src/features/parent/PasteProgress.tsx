import React, { useState } from 'react';
import { useProfileText } from '../../hooks/useProfileText';
import { useTranslation } from '../../i18n/useTranslation';
import { takePasted } from '../../move/merge';

/** Takes the progress copied on the old address's page, for a device the redirect cannot reach. */
export const PasteProgress: React.FC<{ className: string }> = ({ className }) => {
  const t = useTranslation();
  const { formatText } = useProfileText();
  const [taken, setTaken] = useState<boolean | null>(null);

  const paste = async () => {
    let text: string;
    try {
      text = await navigator.clipboard.readText();
    } catch {
      // The phone's own paste question was closed.
      return;
    }
    setTaken(takePasted(text));
  };

  return (
    <>
      <button type="button" onClick={() => void paste()} className={className}>
        {formatText(t.parent.paste)}
      </button>
      <p role="status" className="px-4 text-[15px] text-ink-2 [&:not(:empty)]:pb-3">
        {taken !== null && formatText(taken ? t.parent.pasted : t.parent.pasteFailed)}
      </p>
    </>
  );
};
