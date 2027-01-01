/** The card that tells what one who asks needs, how to help and what the book gets for it. */
import React from 'react';
import { BookOpen, CloudLightning, Flashlight, Utensils, Volume2, X } from 'lucide-react';
import { markNudge } from '../../components/markFirst';
import type { Forest, Need, Season } from '../../engine/ownForest';
import { useTranslation } from '../../i18n/useTranslation';
import { fill } from '../../utils/fill';
import { Fitted } from './Fitted';
import { brings } from './needs';
import { look, lookYoung, piece } from './pictures';
import { Print } from './Print';
import { partName, taskText, taskTitle } from './words';
import { SignButton } from '../../components/shared/Sign';
import { FocusTrap } from '../../components/AccessibilityHelpers';
import { useCloseRequest } from '../../hooks/useCloseRequest';

/** The helps whose bubble shows a piece of the forest's own. */
// eslint-disable-next-line react-refresh/only-export-components
export const WISHED = {
  dam: 'dam-2',
  acorns: 'acorn',
  glide: 'glider',
  dig: 'food-worm',
  honey: 'food-honey',
} as const;
/** What the help is about, as a picture. */
export const Wish: React.FC<{ need: Need; season: Season; size: number }> = ({
  need: { id, kind },
  season,
  size,
}) => {
  if (kind === 'tracks') return <Print animal={id} season={season} size={size * 0.9} />;
  if (kind === 'young')
    return (
      <span className="deed-shade">
        <Fitted drawing={lookYoung(id)} width={size} height={size} act="stand" />
      </span>
    );
  if (kind === 'storm')
    return (
      <CloudLightning size={size * 0.8} strokeWidth={2.2} aria-hidden className="deed-torch" />
    );
  if (kind === 'hungry')
    return <Utensils size={size * 0.68} strokeWidth={2.4} aria-hidden className="deed-torch" />;
  if (kind === 'riddle')
    return (
      <b className="deed-question" style={{ fontSize: size * 0.8 }}>
        ?
      </b>
    );
  if (kind === 'voice')
    return <Volume2 size={size * 0.74} strokeWidth={2.4} aria-hidden className="deed-torch" />;
  if (kind === 'night')
    return <Flashlight size={size * 0.72} strokeWidth={2.2} aria-hidden className="deed-torch" />;
  if (kind === 'hunt')
    return <Fitted drawing={look('mouse', season)} width={size} height={size} act="stand" />;
  return <Fitted drawing={piece(WISHED[kind])} width={size} height={size} whole />;
};

export const TaskCard: React.FC<{
  need: Need;
  forest: Forest;
  season: Season;
  onClose: () => void;
  onBegin: () => void;
}> = ({ need, forest, season, onClose, onBegin }) => {
  const text = useTranslation().games.own_forest;
  useCloseRequest(onClose);
  const title = taskTitle(need);
  const part = brings(forest, need);
  return (
    <div
      className="deed-end"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      data-testid="deed-task"
    >
      <FocusTrap className="ui-card deed-end-card deed-task">
        <div className="deed-task-who flex items-end justify-center gap-4">
          <Fitted drawing={look(need.id, season)} width={132} height={124} act="stand" />
          <Wish need={need} season={season} size={78} />
        </div>
        <h2 className="ui-title">{title}</h2>
        <p className="deed-fact">{taskText(need)}</p>
        <p className="deed-promise">
          <BookOpen size={22} strokeWidth={2.4} aria-hidden className="shrink-0" />
          {part
            ? fill(text.promise.part, { part: partName(part, need.id) })
            : need.kind === 'night'
              ? text.promise.night
              : text.promise.nothing}
        </p>
        <div className="flex items-center justify-center gap-5">
          <button
            type="button"
            className="ui-sign"
            style={{ width: 60, height: 60 }}
            aria-label={text.back}
            onClick={onClose}
          >
            <X size={28} strokeWidth={3} aria-hidden />
          </button>
          <SignButton
            sign="play"
            main
            size={84}
            label={text.play}
            data-testid="deed-play"
            data-first-focus
            {...markNudge(true)}
            onClick={onBegin}
          />
        </div>
      </FocusTrap>
    </div>
  );
};
