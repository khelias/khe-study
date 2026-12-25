/** Metsaraamat: every animal of the forest, those who live there in colour, and what is true of each. */
import React, { useState } from 'react';
import { ArrowLeft, Snowflake, Sun } from 'lucide-react';
import { AppModal, AppModalHeader } from '../../components/shared/AppModal';
import { ANIMAL_ITEMS } from '../../curriculum/packs/nature/forest';
import {
  FOREST_ANIMALS,
  isAbout,
  livesHere,
  seasonOf,
  type Forest,
  type ForestAnimal,
  type ForestTime,
} from '../../engine/ownForest';
import { getLocale } from '../../i18n';
import { useTranslation } from '../../i18n/useTranslation';
import { Trace } from './Cards';
import { Fitted } from './Fitted';
import { figure, soilOf } from './pictures';
import { callOut } from './useOwnForest';
import { animalName, sentence } from './words';

const TITLE = 'forest-book-title';

interface BookProps {
  forest: Forest;
  time: ForestTime;
  soundEnabled: boolean;
  onClose: () => void;
}

export const Book: React.FC<BookProps> = ({ forest, time, soundEnabled, onClose }) => {
  const t = useTranslation();
  const text = t.games.own_forest;
  const locale = getLocale();
  const season = seasonOf(time.month);
  const [open, setOpen] = useState<ForestAnimal | null>(null);
  const count = FOREST_ANIMALS.filter((animal) => livesHere(forest, animal)).length;
  const page = open && ANIMAL_ITEMS[open];
  return (
    <AppModal labelledBy={TITLE} onClose={onClose} size="xl" testId="forest-book-open">
      <AppModalHeader
        title={page ? sentence(page.name[locale]) : text.book}
        subtitle={page ? undefined : `${count} / ${FOREST_ANIMALS.length}`}
        icon={
          page && (
            <button
              type="button"
              className="ui-icon-btn"
              aria-label={text.back}
              onClick={() => setOpen(null)}
            >
              <ArrowLeft size={24} strokeWidth={3} aria-hidden />
            </button>
          )
        }
        titleId={TITLE}
        onClose={onClose}
        closeLabel={t.common.close}
      />
      {open && page ? (
        <div className="flex flex-col items-center gap-4 px-5 pb-6 sm:flex-row sm:items-start">
          <div className={`${soilOf(season)} flex shrink-0 items-end gap-2 rounded-xl p-3`}>
            <span className={livesHere(forest, open) ? '' : 'forest-unmet'}>
              <Fitted drawing={figure(open, season)} width={130} height={140} />
            </span>
            <span className="flex flex-col gap-2">
              {page.track && <Trace animal={open} size={62} sign={false} />}
              {page.sign && <Trace animal={open} size={66} sign />}
            </span>
          </div>
          <ul className="flex flex-col gap-2.5 text-[19px] leading-snug">
            <li>{page.says.home[locale]}</li>
            {page.says.cold && (
              <li className="flex gap-2">
                <Snowflake size={22} className="mt-1 shrink-0 text-muted" aria-hidden />
                {page.says.cold[locale]}
              </li>
            )}
            <li className="flex gap-2">
              {page.says.cold && <Sun size={22} className="mt-1 shrink-0 text-muted" aria-hidden />}
              {page.says.warm[locale]}
            </li>
            {livesHere(forest, open) && <li className="font-bold">{page.fact[locale]}</li>}
          </ul>
        </div>
      ) : (
        <ul className="grid grid-cols-4 gap-2 px-4 pb-5 max-[359px]:grid-cols-3 sm:gap-3 sm:px-5">
          {FOREST_ANIMALS.map((animal) => {
            const here = livesHere(forest, animal);
            return (
              <li key={animal}>
                <button
                  type="button"
                  data-testid="forest-book-animal"
                  data-here={here}
                  className="flex h-full w-full flex-col items-center rounded-xl bg-sunken px-0.5 pb-1.5 pt-2"
                  onClick={() => {
                    if (here && isAbout(ANIMAL_ITEMS[animal], time.month))
                      callOut(animal, soundEnabled);
                    setOpen(animal);
                  }}
                >
                  <span className={here ? '' : 'forest-unmet'}>
                    <Fitted drawing={figure(animal, season)} width={72} height={72} act="stand" />
                  </span>
                  <span className="text-[14px] font-bold leading-tight">
                    {sentence(animalName(animal, locale))}
                  </span>
                  {!here && !isAbout(ANIMAL_ITEMS[animal], time.month) && (
                    <span className="text-center text-[12px] leading-tight text-muted">
                      {text.comesInSpring}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </AppModal>
  );
};
