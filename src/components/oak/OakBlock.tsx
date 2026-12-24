/** A block of the oak's games: tapped or dragged between the grass and its place on the log. */
import React from 'react';
import { markFirst } from '../markFirst';
import { useTranslation } from '../../i18n/useTranslation';
import { AnswerBadge } from '../shared/AnswerMark';
import { at, BLOCK, BLOCK_WIDTH, type BlockKind, type Stand } from './layout';
import { Piece } from './Piece';
import { useDrag } from './useDrag';

const VOWELS = /[aeiouõäöü]/i;
/** Over every block at rest. */
const DRAGGED = 99;

const textSize = (text: string, kind: BlockKind) => {
  if (kind === 'letter') return text.length === 1 ? 41 : /[mw]/i.test(text) ? 26 : 31;
  return text.length <= 3 ? 36 : text.length === 4 ? 32 : 23;
};

/** What stands on a block's front, a letter at a time where vowels and consonants differ. */
export const BlockText: React.FC<{ text: string; kind: BlockKind; coloured: boolean }> = ({
  text,
  kind,
  coloured,
}) => (
  <span
    className="oak-letter pointer-events-none absolute inset-x-0 text-center font-bold leading-none"
    style={{ top: BLOCK.up - 28, fontSize: textSize(text, kind), transform: 'translateY(-50%)' }}
  >
    {coloured
      ? Array.from(text, (letter, i) => (
          <span key={i} className={VOWELS.test(letter) ? 'oak-vowel' : 'oak-consonant'}>
            {letter}
          </span>
        ))
      : text}
  </span>
);

interface OakBlockProps {
  text: string;
  kind: BlockKind;
  coloured: boolean;
  /** Where it stands when nobody drags it, and its place on the log, if it lies there. */
  rest: Stand;
  place: number | null;
  /** The log's places on the screen. */
  places: readonly Stand[];
  /** The later one covers the shadow of the one before it. */
  order: number;
  /** The hand of the first move takes it. */
  first: boolean;
  /** Another block is to be laid after it. */
  goesOn: boolean;
  testId?: string;
  mark: 'right' | 'wrong' | null;
  /** Tried in vain, and out. */
  closed: boolean;
  movable: boolean;
  hops: boolean;
  onTap: () => void;
  onDrop: (place: number | null) => void;
}

export const OakBlock: React.FC<OakBlockProps> = ({
  text,
  kind,
  coloured,
  rest,
  place,
  places,
  order,
  first,
  goesOn,
  testId,
  mark,
  closed,
  movable,
  hops,
  onTap,
  onDrop,
}) => {
  const names = useTranslation().gameScreen.oak;
  const width = BLOCK_WIDTH[kind];
  const { drag, handlers, wasDrag } = useDrag(movable, (dx, dy) => {
    // A small child's tap slides: let go where it was taken, the block was tapped.
    if (Math.hypot(dx, dy) < (width / 3) * rest.scale) {
      onTap();
      return;
    }
    const over = places.findIndex(
      (one) =>
        Math.abs(one.x - rest.x - dx) <= (width / 2 + 4) * one.scale &&
        Math.abs(one.y - rest.y - dy) <= 70 * one.scale,
    );
    onDrop(over === -1 ? null : over);
  });
  return (
    <button
      type="button"
      data-testid={testId}
      {...markFirst(first, 'from', goesOn)}
      data-laid={place ?? undefined}
      data-mark={mark ?? undefined}
      // Not `disabled`, which would take the keyboard's focus away with it.
      aria-disabled={!movable || undefined}
      aria-label={(place === null ? names.block : names.laid)
        .replace('{text}', text)
        .replace('{place}', String((place ?? 0) + 1))}
      onClick={() => {
        if (!wasDrag() && movable) onTap();
      }}
      {...handlers}
      className={`oak-block absolute left-0 top-0 min-h-0 min-w-0 ${drag ? 'oak-dragged' : ''} ${closed && place === null ? 'opacity-50' : ''}`}
      style={{
        width,
        height: BLOCK.up + BLOCK.down,
        marginLeft: -width / 2,
        marginTop: -BLOCK.up,
        transformOrigin: `${width / 2}px ${BLOCK.up}px`,
        zIndex: drag ? DRAGGED : order,
        ...at(drag ? { ...rest, x: rest.x + drag.dx, y: rest.y + drag.dy } : rest),
      }}
    >
      <span className={`absolute inset-0 block ${hops ? 'world-hop' : ''}`}>
        <Piece name={`block-${kind}`} x={width / 2} y={BLOCK.up} />
        <BlockText text={text} kind={kind} coloured={coloured} />
        <AnswerBadge mark={mark} className="-right-1 -top-1" />
      </span>
    </button>
  );
};
