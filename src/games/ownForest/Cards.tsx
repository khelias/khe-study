/** What to pick from: animals, or the things and the animals that one of them needs. */
import React from 'react';
import { markFirst } from '../../components/markFirst';
import { AnswerBadge } from '../../components/shared/AnswerMark';
import type { Room } from '../../components/world/WorldFrame';
import { ANIMAL_ITEMS } from '../../curriculum/packs/nature/forest';
import { isAnimal, type ForestAnimal, type ForestTask, type Season } from '../../engine/ownForest';
import type { AnswerMark } from '../../hooks/useAnswerMarks';
import { getLocale } from '../../i18n';
import { Fitted } from './Fitted';
import { optionDrawing, signDrawing } from './pictures';
import { Print } from './Print';
import { optionName, sentence } from './words';

const LABEL = 24;

/** What an animal leaves, as a small picture. */
export const Trace: React.FC<{ animal: ForestAnimal; size: number; sign?: boolean }> = ({
  animal,
  size,
  sign = !ANIMAL_ITEMS[animal].track,
}) =>
  sign ? (
    <Fitted
      drawing={signDrawing(animal)}
      width={size}
      height={size}
      whole
      className={animal === 'bat' ? 'forest-dusk rounded-lg' : ''}
    />
  ) : (
    <Print animal={animal} size={size} className="forest-ink" />
  );

interface CardsProps {
  task: ForestTask;
  cards: readonly Room[];
  season: Season;
  /** Each animal is shown with what it leaves behind, to compare. */
  withTraces: boolean;
  right: string;
  first: boolean;
  locked: boolean;
  gone: readonly string[];
  markOf: (option: string) => AnswerMark | null;
  onPick: (option: string) => void;
}

export const Cards: React.FC<CardsProps> = ({
  task,
  cards,
  season,
  withTraces,
  right,
  first,
  locked,
  gone,
  markOf,
  onPick,
}) => (
  <>
    {task.options.map((option, i) => {
      const card = cards[i]!;
      const mark = markOf(option);
      const off = mark === 'wrong' || gone.includes(option);
      const large = card.width > 130;
      const room = { width: card.width - 12, height: card.height - (large ? LABEL + 16 : 40) };
      // What the wrong one leaves is seen next to what was found.
      const traced = task.kind === 'sign' && isAnimal(option) && (withTraces || mark === 'wrong');
      const trace = Math.min(room.width * 0.44, room.height * 0.6);
      const width = traced ? room.width - trace - 2 : room.width;
      return (
        <button
          key={option}
          type="button"
          data-testid="forest-card"
          data-option={option}
          data-mark={mark ?? undefined}
          data-qa-correct={import.meta.env.DEV ? option === right : undefined}
          {...markFirst(first && option === right)}
          disabled={off || locked}
          onClick={() => onPick(option)}
          className={`forest-card absolute flex flex-col items-center justify-end overflow-clip rounded-xl border-2 bg-surface text-ink ${off ? 'forest-card-off' : ''} ${mark === 'right' ? 'forest-card-right' : ''}`}
          style={card}
        >
          <span className="flex items-end justify-center">
            <Fitted drawing={optionDrawing(option, season)} width={width} height={room.height} />
            {traced && <Trace animal={option} size={trace} />}
          </span>
          <span
            className={`flex w-full items-center justify-center px-0.5 text-center font-bold leading-[1.05] ${large ? 'text-[17px]' : 'text-[13px] max-[359px]:text-[12px]'}`}
            style={{ height: large ? LABEL + 12 : 34 }}
          >
            {sentence(optionName(option, task.kind, getLocale()))}
          </span>
          <AnswerBadge mark={mark} className="right-1 top-1" />
        </button>
      );
    })}
  </>
);
