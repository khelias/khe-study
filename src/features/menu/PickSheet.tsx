import React, { useEffect } from 'react';
import { cardUrl, thingLayer } from '../../components/camp/pictures';
import { AppModal } from '../../components/shared';
import { useProfileText } from '../../hooks/useProfileText';
import { useTranslation } from '../../i18n/useTranslation';
import type { CampPlace, CampThing } from '../../meta/camps';

/** What a finished set brings: one of these goes into the camp, which stays in sight above. */
export const PickSheet: React.FC<{
  place: CampPlace;
  offer: readonly CampThing[];
  onPick: (thing: CampThing) => void;
}> = ({ place, offer, onPick }) => {
  const t = useTranslation();
  const { formatText } = useProfileText();
  // What is picked drops into the camp at once, so its picture is fetched while the child thinks.
  useEffect(() => {
    for (const thing of offer) new Image().src = thingLayer(place, thing).url;
  }, [place, offer]);
  return (
    <AppModal
      labelledBy="pick-title"
      testId="camp-pick"
      size="lg"
      className="bg-transparent sm:items-end low:justify-end"
      panelClassName="low:max-w-[348px] tablet:[zoom:1.3]"
    >
      <div className="px-3 pb-4 pt-3 text-center">
        {/* The focus on the first thing would look as if it were picked already. */}
        <h2 data-first-focus id="pick-title" tabIndex={-1} className="ui-heading mb-3 outline-none">
          {formatText(t.camp.pick)}
        </h2>
        <div className="flex justify-center gap-2.5">
          {offer.map((thing) => (
            <button
              key={thing}
              type="button"
              data-testid={`pick-${thing}`}
              onClick={() => onPick(thing)}
              className="camp-choice flex min-w-0 max-w-44 flex-1 flex-col items-center gap-1.5 rounded-xl bg-sunken px-1 pb-2.5 pt-3 text-[15px] font-bold leading-tight sm:text-base"
            >
              <span className="grid h-24 place-items-center">
                <img src={cardUrl(place, thing)} alt="" draggable={false} className="max-h-24" />
              </span>
              <span className="max-w-full [overflow-wrap:anywhere]">
                {formatText(t.camp.things[thing])}
              </span>
            </button>
          ))}
        </div>
      </div>
    </AppModal>
  );
};
