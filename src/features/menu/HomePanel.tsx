/**
 * What the child has to do next, under its camp: say where it goes to school, pick a thing, sail on
 * from a full camp, or play one of the three games (ADR 0009 point 3).
 */
import React, { useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Check, LayoutGrid, X } from 'lucide-react';
import { Sign, SignButton } from '../../components/shared';
import { Sticker } from '../../components/stickers/Sticker';
import { Thing } from '../../components/pictures/Thing';
import { menuObject } from '../../games/menuObject';
import { useProfileText } from '../../hooks/useProfileText';
import { useTranslation } from '../../i18n/useTranslation';
import { usePictures } from '../../components/world/pictureSet';
import type { Landing } from '../../meta/camps';
import { isOpenFree } from '../../meta/path';
import type { GamePath } from '../../meta/types';
import { breakable, playLabel, slotTitle } from './gameTitle';
import { StageChoices } from './StageDialog';

/** What the panel says; the focus comes to it when it asks something new. */
const Says: React.FC<{ children: string; id?: string; asks?: boolean }> = ({
  children,
  id,
  asks = false,
}) => {
  const focus = useCallback((heading: HTMLElement | null) => heading?.focus(), []);
  return (
    <h2
      id={id}
      ref={asks ? focus : undefined}
      tabIndex={asks ? -1 : undefined}
      className="ui-heading outline-none max-[359px]:text-xl"
    >
      {children}
    </h2>
  );
};

/** Every game, and what the child has earned. */
const Ways: React.FC<{ onGo: () => void }> = ({ onGo }) => {
  const t = useTranslation();
  const { formatText } = useProfileText();
  const way =
    'ui-btn min-h-12 whitespace-nowrap bg-sunken px-4 text-[17px] max-[359px]:px-3 max-[359px]:text-[15px] low:px-3 low:text-[15px]';
  return (
    <nav className="mt-3 flex justify-center gap-2.5">
      <Link to="/choose" onClick={onGo} className={way}>
        <LayoutGrid size={20} fill="currentColor" strokeWidth={1} aria-hidden />
        {formatText(t.home.choose)}
      </Link>
      <Link to="/album" onClick={onGo} className={way}>
        <Sticker id="hedgehog" size={30} />
        {formatText(t.album.open)}
      </Link>
    </nav>
  );
};

export const StageQuestion: React.FC<{
  /** A child who is here for the first time hears who is talking. */
  greets: boolean;
  onClose: () => void;
}> = ({ greets, onClose }) => {
  const t = useTranslation();
  const { formatText } = useProfileText();
  return (
    <section data-testid="stage-question" data-home-asks aria-labelledby="stage-question-title">
      <div className="mb-3 flex items-center justify-between gap-3 pl-2">
        <div>
          {greets && <p className="text-[17px] font-bold leading-snug">{t.home.greeting}</p>}
          <Says id="stage-question-title" asks>
            {formatText(t.home.whichGrade)}
          </Says>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="ui-icon-btn shrink-0 bg-sunken"
          aria-label={formatText(t.common.close)}
        >
          <X size={22} strokeWidth={3} aria-hidden />
        </button>
      </div>
      <StageChoices onChosen={onClose} />
    </section>
  );
};

export interface Offered<Id extends string> {
  id: Id;
  name: string;
  picture: React.ReactNode;
  /** Its pictures in the camp, where it is as soon as it is picked: fetched while the child thinks. */
  urls: readonly string[];
  /** Has it come; false when it was not on offer any more. */
  take: () => boolean;
}

/** What a finished set brings: one of these comes to the camp, which stays in sight above. */
export const Pick = <Id extends string>({
  title,
  offer,
  picked,
  onPick,
}: {
  title: string;
  offer: readonly Offered<Id>[];
  /** Already picked: the panel stays as it is while it comes. */
  picked?: Id | undefined;
  onPick: (one: Offered<Id>) => void;
}): React.ReactElement => {
  const { formatText } = useProfileText();
  usePictures(offer.flatMap(({ urls }) => urls));
  return (
    <section data-testid="camp-pick" aria-labelledby="pick-title" className="text-center">
      <Says id="pick-title" asks>
        {formatText(title)}
      </Says>
      <div className="mt-3.5 flex justify-center gap-2.5">
        {offer.map((one) => {
          const { id, name, picture } = one;
          return (
            <button
              key={id}
              type="button"
              data-testid={`pick-${id}`}
              disabled={picked !== undefined}
              aria-pressed={id === picked}
              onClick={() => onPick(one)}
              className="home-card home-card-pick max-w-52 flex-col pb-3 pt-3.5"
            >
              <span className="grid h-24 place-items-center squat:h-16">{picture}</span>
              <span className="max-w-full [overflow-wrap:anywhere] max-[359px]:text-sm low:text-sm">
                {formatText(name)}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
};

export const CampFull: React.FC<{ to: Landing; onSail: () => void; onGo: () => void }> = ({
  to,
  onSail,
  onGo,
}) => {
  const t = useTranslation();
  const { formatText } = useProfileText();
  return (
    <section data-testid="camp-full">
      <div className="flex flex-col items-center gap-x-8 gap-y-4 text-center sm:flex-row sm:justify-center sm:text-left low:flex-col low:text-center">
        <div className="max-w-80">
          <Says>{formatText(t.camp.full)}</Says>
          <p className="mt-1 text-[17px] leading-snug">{formatText(t.camp.next[to])}</p>
        </div>
        <SignButton
          sign="play"
          main
          size={92}
          onClick={onSail}
          label={formatText(t.camp.sail)}
          className="ui-sign-calls mb-2"
        />
      </div>
      <Ways onGo={onGo} />
    </section>
  );
};

/** The set's three games by name, any open one to be played, and what they bring. */
export const NextGames: React.FC<{
  path: GamePath;
  /** The one to play next. */
  next: number | null;
  /** What the set brings, and a word before it for a child who is here for the first time. */
  line: string;
  welcome: string | null;
  /** The line is about food in the camp and not about what the set brings. */
  feeds?: boolean;
  onPlay: (slot: number, gameId: string) => void;
  /** The place whose game the child picks. */
  onChoose: (slot: number) => void;
  onGo: () => void;
}> = ({ path, next, line, welcome, feeds = false, onPlay, onChoose, onGo }) => {
  const t = useTranslation();
  const { formatText } = useProfileText();
  return (
    <section>
      <div className="flex items-center gap-2 pl-1 sm:justify-center sm:gap-3 low:justify-start">
        {!feeds && <Thing name="gift" size={64} className="-my-2 squat:size-12" />}
        <div
          className={feeds ? 'flex min-h-12 flex-1 items-center justify-center text-center' : ''}
        >
          <Says>{welcome ?? line}</Says>
          {welcome && <p className="text-[17px] font-bold leading-snug">{line}</p>}
        </div>
      </div>
      <ol
        data-testid="path-tray"
        aria-label={formatText(t.path.title)}
        className="mt-3 grid grid-cols-3 gap-2 sm:gap-3 low:grid-cols-1 low:gap-2"
      >
        {path.slots.map((slot, index) => {
          const { gameId, done } = slot;
          const free = isOpenFree(slot);
          const state = done ? 'done' : index === next ? 'next' : 'later';
          const inside = (
            <>
              <Thing
                name={free ? 'star-gold' : menuObject(gameId)}
                size={84}
                className="squat:size-16 sm:size-[72px] low:size-12"
              />
              <span className="flex min-w-0 flex-1 items-center justify-center text-center [overflow-wrap:anywhere] sm:order-last sm:min-h-6 sm:basis-full low:order-none low:basis-0 low:justify-start low:text-left">
                {breakable(t, formatText(slotTitle(t, slot)))}
              </span>
              <span className={`home-card-sign ${state === 'next' ? 'ui-sign-calls' : ''}`}>
                {done ? (
                  <Check size={24} strokeWidth={4} aria-hidden />
                ) : (
                  <Sign name="play" size={22} />
                )}
              </span>
            </>
          );
          return (
            <li key={index} data-testid={`path-slot-${index}`} data-state={state} className="flex">
              {done ? (
                <div className="home-card home-card-game">
                  {inside}
                  <span className="sr-only">{formatText(t.path.gameDone)}</span>
                </div>
              ) : (
                <button
                  type="button"
                  data-testid={`path-play-${index}`}
                  aria-label={formatText(free ? t.path.free : playLabel(t, gameId))}
                  onClick={() => (free ? onChoose(index) : onPlay(index, gameId))}
                  className="home-card home-card-game"
                >
                  {inside}
                </button>
              )}
            </li>
          );
        })}
      </ol>
      <Ways onGo={onGo} />
    </section>
  );
};
