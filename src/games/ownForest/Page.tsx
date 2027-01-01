/** The forest book: everyone on its shelves, and one animal's page with the parts that were won. */
import React, { useContext, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Footprints,
  House,
  Leaf,
  Lightbulb,
  Play,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import { ANIMAL_ITEMS } from '../../curriculum/packs/nature/forest';
import { playRecording } from '../../engine/audio';
import type { Forest, ForestAnimal, Part, Season } from '../../engine/ownForest';
import { useTranslation } from '../../i18n/useTranslation';
import { voiceUrl } from '../../components/animals/voices';
import { callOf } from './calls';
import { CAST, member } from './cast';
import { Fitted } from './Fitted';
import { allFood, runs } from './foods';
import { SoundContext } from './Help';
import { countOf, hasPart, winnable } from './needs';
import { allFoodOf, homeOf, movesOf } from './pages';
import { foodDrawing, look, lookYoung, signDrawing, soilOf, thingDrawing } from './pictures';
import { Print } from './Print';
import { trackOf } from './prints';
import { about, large, nameOf, say, trailOf } from './words';
import { FocusTrap } from '../../components/AccessibilityHelpers';
import { useCloseRequest } from '../../hooks/useCloseRequest';

const ICONS: Readonly<Record<Part, typeof Users>> = {
  family: Users,
  track: Footprints,
  voice: Volume2,
  food: Leaf,
  home: House,
  fact: Lightbulb,
};
const useBook = () => useTranslation().games.own_forest.book;

/** What there is to know, with its pictures. */
export const PartOf: React.FC<{ id: ForestAnimal; part: Part; season: Season }> = ({
  id,
  part,
  season,
}) => {
  const text = useBook();
  const Icon = ICONS[part];
  const { family, sign, homes, fact } = ANIMAL_ITEMS[id];
  const home = homes[0]!;
  return (
    <section className="deed-part" data-part={part}>
      <h3>
        <Icon size={20} strokeWidth={2.5} aria-hidden /> {text.parts[part]}
      </h3>
      {part === 'family' && family && (
        <div className="deed-family">
          <Fitted drawing={look(id, 'autumn')} width={112} height={104} act="stand" />
          <Fitted drawing={lookYoung(id)} width={74} height={66} act="stand" />
          <dl>
            {(
              [
                [text.father, family.male],
                [text.mother, family.female],
                [text.young, family.young],
              ] as const
            ).map(
              ([who, words]) =>
                words && (
                  <div key={who}>
                    <dt>{who}</dt>
                    <dd>{say(words)}</dd>
                  </div>
                ),
            )}
          </dl>
        </div>
      )}
      {part === 'track' && (
        <>
          <div className={`deed-soil ${soilOf(season)}`}>
            {trailOf(id) === 'signs' ? (
              <Fitted drawing={signDrawing(id)} width={110} height={80} whole />
            ) : trackOf(id) ? (
              [0, 1, 2].map((i) => (
                <Print
                  key={i}
                  animal={id}
                  size={58}
                  season={season}
                  style={{ marginTop: i % 2 ? 20 : 0 }}
                />
              ))
            ) : null}
          </div>
          <p>{movesOf(id) ?? (sign && `${large(say(sign))}.`)}</p>
        </>
      )}
      {part === 'voice' && <Called id={id} />}
      {part === 'home' && (
        <div className="deed-tells">
          <Fitted
            drawing={thingDrawing(home === 'hollow' ? 'oldtree-hollow' : home, season)}
            width={86}
            height={72}
          />
          <p>{homeOf(id)}</p>
        </div>
      )}
      {part === 'food' && (
        <>
          <div className="deed-meal">
            {allFood(id).map((food) => (
              <Fitted
                key={food}
                drawing={foodDrawing(food, season)}
                width={58}
                height={50}
                whole={!runs(food)}
                act="stand"
              />
            ))}
          </div>
          <p>{allFoodOf(id)}</p>
        </>
      )}
      {part === 'fact' && <p>{say(fact)}</p>}
    </section>
  );
};

/** Its voice, to be heard again. */
const Called: React.FC<{ id: ForestAnimal }> = ({ id }) => {
  const soundEnabled = useContext(SoundContext);
  const stop = useRef<() => void>(() => undefined);
  useEffect(() => () => stop.current(), []);
  const text = useTranslation().games.own_forest;
  const { does, says } = callOf(id);
  return (
    <>
      {soundEnabled && (
        <button
          type="button"
          className="ui-btn deed-play"
          data-testid="deed-voice-again"
          onClick={() => {
            stop.current();
            stop.current = playRecording(voiceUrl(id));
          }}
        >
          <Play size={20} strokeWidth={3} fill="currentColor" aria-hidden /> {text.listen}
        </button>
      )}
      <p>
        {about(text.book.calls, id, { does })} {says}
      </p>
    </>
  );
};

export const Book: React.FC<{ forest: Forest; season: Season; onClose: () => void }> = ({
  forest,
  season,
  onClose,
}) => {
  const { close } = useTranslation().games.own_forest;
  const text = useBook();
  const [open, setOpen] = useState<ForestAnimal | null>(null);
  useCloseRequest(onClose);
  useCloseRequest(open ? () => setOpen(null) : undefined);
  const { won, all } = countOf(forest);
  const known = (id: ForestAnimal) => forest.met.includes(id) || (forest.book[id]?.length ?? 0) > 0;
  return (
    <div
      className="deed-end"
      role="dialog"
      aria-modal="true"
      aria-label={text.title}
      data-testid="deed-pages"
    >
      <FocusTrap key={open} className="ui-card deed-book">
        <div className="flex items-center gap-3">
          {open && (
            <button
              type="button"
              className="ui-icon-btn"
              aria-label={text.all}
              data-testid="deed-page-back"
              onClick={() => setOpen(null)}
            >
              <ArrowLeft size={24} strokeWidth={3} aria-hidden />
            </button>
          )}
          <h2 className="ui-title flex-1">{open ? large(nameOf(open)) : text.title}</h2>
          <button
            type="button"
            className="ui-icon-btn"
            aria-label={close}
            data-testid="deed-book-close"
            onClick={onClose}
          >
            <X size={24} strokeWidth={3} aria-hidden />
          </button>
        </div>
        {open ? (
          <div className="deed-page">
            {winnable(open).map((part) =>
              hasPart(forest, open, part) ? (
                <PartOf key={part} id={open} part={part} season={season} />
              ) : (
                <Missing key={part} id={open} part={part} />
              ),
            )}
          </div>
        ) : (
          <>
            <p className="deed-fact">{won === all ? text.full : text.toDo}</p>
            <ul className="deed-pages">
              {CAST.map(({ id }) => {
                const parts = winnable(id);
                return (
                  <li key={id}>
                    <button
                      type="button"
                      className="deed-face h-full w-full"
                      data-testid="deed-page"
                      data-who={id}
                      onClick={() => setOpen(id)}
                    >
                      <span className={known(id) ? '' : 'forest-unmet'}>
                        <Fitted drawing={look(id, season)} width={70} height={66} act="stand" />
                      </span>
                      <span className="flex-1">{known(id) ? nameOf(id) : '?'}</span>
                      <Dots
                        all={parts.length}
                        won={parts.filter((one) => hasPart(forest, id, one)).length}
                      />
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </FocusTrap>
    </div>
  );
};

/** How many of all, as dots. */
export const Dots: React.FC<{ all: number; won: number }> = ({ all, won }) => (
  <span className="deed-dots" role="img" aria-label={`${won} / ${all}`}>
    {Array.from({ length: all }, (_, i) => (
      <i key={i} className={i < won ? 'on' : ''} />
    ))}
  </span>
);

/** What the child has to do for a part that is missing. */
const Missing: React.FC<{ id: ForestAnimal; part: Part }> = ({ id, part }) => {
  const text = useBook();
  const Icon = ICONS[part];
  const trail = trailOf(id);
  const way =
    part === 'track' && trail !== 'tracks'
      ? trail
      : part === 'home' && id === 'beaver'
        ? 'dam'
        : part === 'fact' && member(id).dark
          ? 'factAtNight'
          : part;
  return (
    <section className="deed-part deed-part-missing" data-missing={part}>
      <h3>
        <Icon size={20} strokeWidth={2.5} aria-hidden /> {text.parts[part]}
      </h3>
      <p>{text.howTo[way]}</p>
    </section>
  );
};
