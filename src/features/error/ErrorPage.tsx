/** What stands in for the app when it breaks (`src/engine/errorBoundary.tsx`): Lallipall, sorry, and a way back. */
import React from 'react';
import { Figure } from '../../components/lallipall/Figure';
import { getTranslations } from '../../i18n';

export const ErrorPage: React.FC = () => {
  const t = getTranslations();
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-paper p-4 text-center">
      <span aria-hidden className="relative mb-4 h-28">
        <span className="absolute left-0 top-full">
          <Figure act="sorry" />
        </span>
      </span>
      <h2 className="ui-title mb-2">{t.errors.somethingWentWrong}</h2>
      <p className="mb-6 max-w-md text-[15px] text-ink-2">{t.errors.gameError}</p>
      <button onClick={() => window.location.reload()} className="ui-btn ui-btn-primary">
        {t.errors.refreshPage}
      </button>
    </div>
  );
};
