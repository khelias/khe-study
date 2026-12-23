import React, { useState } from 'react';
import { AppModal, AppModalHeader } from '../../components/shared';
import { Thing } from '../../components/pictures/Thing';
import { CATEGORIES, GAME_CONFIG } from '../../games/data';
import { menuObject } from '../../games/menuObject';
import { useProfileText } from '../../hooks/useProfileText';
import { useTranslation } from '../../i18n/useTranslation';
import { useGameStore } from '../../stores/gameStore';
import { subjectName } from './focusTopic';
import { gameTitle } from './gameTitle';

/** Picks the games that stand first in the picker. */
export const FavouritesDialog: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const t = useTranslation();
  const { formatText } = useProfileText();
  const saved = useGameStore((state) => state.favouriteGameIds);
  const save = useGameStore((state) => state.setFavouriteGameIds);
  const [draft, setDraft] = useState([...saved]);
  const toggle = (id: string) =>
    setDraft((ids) => (ids.includes(id) ? ids.filter((one) => one !== id) : [...ids, id]));

  return (
    <AppModal
      labelledBy="edit-favourites-title"
      onClose={onClose}
      closeOnBackdrop={false}
      size="md"
      scrollable={false}
      contentClassName="flex max-h-[calc(100dvh-2rem)] flex-col"
    >
      <AppModalHeader
        title={formatText(t.menuSpecific.editFavouritesTitle)}
        titleId="edit-favourites-title"
        onClose={onClose}
        closeLabel={formatText(t.common.close)}
      />
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-2">
        {Object.values(CATEGORIES).map((category) => (
          <fieldset key={category.id} className="mb-4">
            <legend className="ui-label mb-1">{formatText(subjectName(t, category.id))}</legend>
            {Object.values(GAME_CONFIG)
              .filter((conf) => conf.category === category.id)
              .map((conf) => (
                <label
                  key={conf.id}
                  className="ui-row flex min-h-14 cursor-pointer items-center gap-3"
                >
                  <Thing name={menuObject(conf.id)} size={44} />
                  <span className="min-w-0 flex-1 break-words font-bold">
                    {formatText(gameTitle(t, conf.id))}
                  </span>
                  <input
                    type="checkbox"
                    checked={draft.includes(conf.id)}
                    onChange={() => toggle(conf.id)}
                    className="h-6 w-6 shrink-0 accent-study"
                  />
                </label>
              ))}
          </fieldset>
        ))}
      </div>
      <div className="flex gap-2.5 p-4">
        <button type="button" onClick={onClose} className="ui-btn flex-1 px-3">
          {formatText(t.common.cancel)}
        </button>
        <button
          type="button"
          onClick={() => {
            save(draft);
            onClose();
          }}
          className="ui-btn ui-btn-primary flex-1 px-3"
        >
          {formatText(t.menuSpecific.save)}
        </button>
      </div>
    </AppModal>
  );
};
