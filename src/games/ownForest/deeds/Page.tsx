/** Draft: the forest book: everyone on its shelves, and one animal's page with the parts that were won. */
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
import { isAnimal, isThing, type Season } from '../../../engine/ownForest';
import { playRecording } from '../../../engine/audio';
import { Fitted } from '../Fitted';
import { optionDrawing, signDrawing, soilOf, type Drawing } from '../pictures';
import { Print } from '../Print';
import { CALLS, voiceUrl } from './calls';
import { CAST, member } from './cast';
import { allFood, runs } from './foods';
import { SoundContext } from './Help';
import { large, nameOf } from './names';
import { countOf, hasPart, winnable, type Kept } from './needs';
import { pageOf, type Part } from './pages';
import { foodDrawing, look, lookYoung } from './pictures';
import { GAITS, tintOf, trackOf } from './prints';

const HEADS: Readonly<Record<Part, { name: string; icon: typeof Users }>> = {
  family: { name: 'Pere', icon: Users },
  track: { name: 'Jälg', icon: Footprints },
  voice: { name: 'Hääl', icon: Volume2 },
  food: { name: 'Toit', icon: Leaf },
  home: { name: 'Kodu', icon: House },
  fact: { name: 'Kas teadsid?', icon: Lightbulb },
};
const picture = (one: string, season: Season): Drawing =>
  isThing(one) || one === 'hollow' ? optionDrawing(one, season) : look(one, season);

/** What there is to know, with its pictures. */
export const PartOf: React.FC<{ id: string; part: Part; season: Season }> = ({
  id,
  part,
  season,
}) => {
  const page = pageOf(id);
  const { name, icon: Icon } = HEADS[part];
  return (
    <section className="deed-part" data-part={part}>
      <h3>
        <Icon size={20} strokeWidth={2.5} aria-hidden /> {name}
      </h3>
      {part === 'family' && page.family && (
        <div className="deed-family">
          <Fitted drawing={look(id, 'autumn')} width={112} height={104} act="stand" />
          <Fitted drawing={lookYoung(id)} width={74} height={66} act="stand" />
          <dl>
            {(
              [
                ['isa', page.family.male],
                ['ema', page.family.female],
                ['laps', page.family.young],
              ] as const
            ).map(
              ([who, word]) =>
                word && (
                  <div key={who}>
                    <dt>{who}</dt>
                    <dd>{word}</dd>
                  </div>
                ),
            )}
          </dl>
        </div>
      )}
      {part === 'track' && (
        <>
          <div className={`deed-soil ${soilOf(season)}`}>
            {GAITS[id]?.foot === 'sign' && isAnimal(id) ? (
              <Fitted drawing={signDrawing(id)} width={110} height={80} whole />
            ) : trackOf(id) ? (
              [0, 1, 2].map((i) => (
                <Print
                  key={i}
                  animal={id}
                  track={trackOf(id)}
                  size={58}
                  className={`forest-print-${season} deed-print ${tintOf(id)}`}
                  style={{ marginTop: i % 2 ? 20 : 0 }}
                />
              ))
            ) : null}
          </div>
          <p>{page.moves ?? (page.sign && `${large(page.sign)}.`)}</p>
        </>
      )}
      {part === 'voice' && <Called id={id} />}
      {part === 'home' && (
        <div className="deed-tells">
          <Fitted drawing={picture(page.home.at[0]!, season)} width={86} height={72} />
          <p>{page.home.says}</p>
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
          <p>
            {page.food.says}
            {page.food.cold && ` ${page.food.cold}`}
          </p>
        </>
      )}
      {part === 'fact' && <p>{page.fact}</p>}
    </section>
  );
};

/** Its voice, to be heard again. */
const Called: React.FC<{ id: string }> = ({ id }) => {
  const soundEnabled = useContext(SoundContext);
  const stop = useRef<() => void>(() => undefined);
  useEffect(() => () => stop.current(), []);
  const { does, says } = CALLS[id]!;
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
          <Play size={20} strokeWidth={3} fill="currentColor" aria-hidden /> Kuula
        </button>
      )}
      <p>
        {large(nameOf(id))} {does}. {says}
      </p>
    </>
  );
};

/** Its track, or the sign of one whose track is not known. */
export const Trace: React.FC<{ id: string; size: number; className?: string }> = ({
  id,
  size,
  className = '',
}) => {
  const track = trackOf(id);
  if (track)
    return <Print animal={id} track={track} size={size} className={`${className} ${tintOf(id)}`} />;
  return null;
};

export const Book: React.FC<{ kept: Kept; season: Season; onClose: () => void }> = ({
  kept,
  season,
  onClose,
}) => {
  const [open, setOpen] = useState<string | null>(null);
  const { won, all } = countOf(kept);
  const known = (id: string) => kept.met.includes(id) || (kept.book[id]?.length ?? 0) > 0;
  return (
    <div className="deed-end" role="dialog" aria-label="Metsaraamat">
      <div className="ui-card deed-book" data-testid="deed-pages">
        <div className="flex items-center gap-3">
          {open && (
            <button
              type="button"
              className="ui-icon-btn"
              aria-label="Kõik loomad"
              data-testid="deed-page-back"
              onClick={() => setOpen(null)}
            >
              <ArrowLeft size={24} strokeWidth={3} aria-hidden />
            </button>
          )}
          <h2 className="ui-title flex-1">{open ? large(nameOf(open)) : 'Metsaraamat'}</h2>
          <button
            type="button"
            className="ui-icon-btn"
            aria-label="Sulge"
            data-testid="deed-book-close"
            onClick={onClose}
          >
            <X size={24} strokeWidth={3} aria-hidden />
          </button>
        </div>
        {open ? (
          <div className="deed-page">
            {winnable(open).map((part) =>
              hasPart(kept, open, part) ? (
                <PartOf key={part} id={open} part={part} season={season} />
              ) : (
                <Missing key={part} id={open} part={part} />
              ),
            )}
          </div>
        ) : (
          <>
            <p className="deed-fact">
              {won === all
                ? 'Raamat on täis. Sa tunned kõiki oma metsa loomi!'
                : 'Aita loomi ja täida igaühe leht!'}
            </p>
            <ul className="deed-pages">
              {CAST.map(({ id, name }) => {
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
                      <span className="flex-1">{known(id) ? name : '?'}</span>
                      <Dots
                        all={parts.length}
                        won={parts.filter((one) => hasPart(kept, id, one)).length}
                      />
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>
    </div>
  );
};

const Dots: React.FC<{ all: number; won: number }> = ({ all, won }) => (
  <span className="deed-dots" role="img" aria-label={`${won} / ${all}`}>
    {Array.from({ length: all }, (_, i) => (
      <i key={i} className={i < won ? 'on' : ''} />
    ))}
  </span>
);

/** What the child has to do for a part that is missing. */
function howTo(id: string, part: Part): string {
  switch (part) {
    case 'family':
      return 'Selle saad, kui aitad tal lapse üles leida.';
    case 'track':
      return `Selle saad, kui lähed ${GAITS[id]?.foot === 'sign' ? 'tema märke' : id === 'snail' ? 'ta jälge' : 'ta jälgi'} mööda.`;
    case 'voice':
      return 'Selle saad, kui leiad ta hääle järgi üles.';
    case 'food':
      return 'Selle saad, kui aitad tal kõhu täis süüa.';
    case 'home':
      return id === 'beaver'
        ? 'Selle saad, kui aitad tal tammi ehitada.'
        : 'Selle saad, kui viid ta tormi eest koju.';
    case 'fact':
      return `Selle saad, kui lahendad tema mõistatused${member(id).dark ? ' või leiad ta öösel' : ''}.`;
  }
}
const Missing: React.FC<{ id: string; part: Part }> = ({ id, part }) => {
  const { name, icon: Icon } = HEADS[part];
  return (
    <section className="deed-part deed-part-missing" data-missing={part}>
      <h3>
        <Icon size={20} strokeWidth={2.5} aria-hidden /> {name}
      </h3>
      <p>{howTo(id, part)}</p>
    </section>
  );
};
