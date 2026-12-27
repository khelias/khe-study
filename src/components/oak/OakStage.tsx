/**
 * The squirrel's oak in the lit world (ADR 0008), where the word games lay blocks on a log: what is
 * asked stands on a stump, and the squirrel climbs a bough towards its nest for each right answer.
 * It stays mounted through a round.
 */
import React from 'react';
import { Squirrel } from '../animals/Squirrel';
import { markAsked, markFirst, useFirstMove } from '../markFirst';
import { playSound } from '../../engine/audio';
import { extraBlocks, isLaid, wrongBlocks, type Block } from '../../engine/laying';
import type { GameViewProps } from '../../games/registry';
import { useEliminateWrongOption } from '../../hooks/useEliminateWrongOption';
import { useProfileText } from '../../hooks/useProfileText';
import { useTranslation } from '../../i18n/useTranslation';
import { usePlaySessionStore } from '../../stores/playSessionStore';
import type { PaidHint } from '../../types/game';
import { Picture } from '../pictures/Picture';
import { PaidHintButtons } from '../shared';
import { WorldFrame } from '../world/WorldFrame';
import { at, BLOCK, BLOCK_WIDTH, layOak, STUMP, type BlockKind, type OakLayout } from './layout';
import { Clearing } from './Clearing';
import { BlockText, OakBlock } from './OakBlock';
import { Piece } from './Piece';
import { OAK, type PieceName } from './pictures';
import { useLaying, type LayingTask } from './useLaying';

/** Boughs to climb when no round is running, as in a view's own test. */
const CLIMB = 6;
/** The letter on the stump is a block this much larger. */
const ASKED = 1.75;

export interface OakGameProps<P> extends Omit<GameViewProps, 'problem'> {
  problem: P;
  stars?: number;
  spendStars?: (count: number) => boolean;
}

interface OakStageProps extends Omit<GameViewProps, 'problem'> {
  task: LayingTask;
  kind: BlockKind;
  prompt: string;
  /** The word's picture, or the letter whose pair is looked for. */
  asked: { picture: string } | { letter: string };
  askedTestId: string;
  blockTestId?: string;
  paidHints?: PaidHint[];
  stars?: number;
  spendStars?: (count: number) => boolean;
}

/** The shadow falls on the bough and not on the air beside it: the tail of its picture, 62 units wide, is the shadow alone. */
const ON_BOUGH = { clipPath: 'inset(0 62px 0 0)' };

export const OakStage: React.FC<OakStageProps> = ({
  task,
  kind,
  prompt,
  asked,
  askedTestId,
  blockTestId = 'oak-block',
  paidHints = [],
  stars = 0,
  spendStars,
  onAnswer,
  soundEnabled,
}) => {
  const t = useTranslation();
  const shows = useFirstMove();
  const { formatText } = useProfileText();
  const text = t.gameScreen.oak;
  /** One block is looked for, so a tried one is out. */
  const single = task.parts.length - (task.given?.length ?? 0) === 1;
  const ready = OAK.useReady();
  const round = usePlaySessionStore((state) => state.round);
  const climb = round?.spec.size ?? CLIMB;
  const climbed = Math.min(round?.progress ?? 0, climb);

  const { laying, stage, tried, open, loose, ...play } = useLaying(task, onAnswer, soundEnabled);
  const wrong = stage === 'wrong' ? wrongBlocks(laying) : [];
  /** The log reads right: the child laid it, or a lost round shows it. */
  const isRight = stage === 'right' || stage === 'shown';
  const closed = single ? tried : [];
  // One the child has tried is out already.
  const extra = extraBlocks(laying).filter((id) => !closed.includes(id));
  const { eliminated, eliminate } = useEliminateWrongOption(extra, [task.uid], spendStars);

  const markOf = (id: string) => {
    if (wrong.includes(id) || closed.includes(id)) return 'wrong';
    return (isRight || stage === 'wrong') && isLaid(laying, id) ? 'right' : null;
  };
  const textOf = (ids: readonly string[]) =>
    laying.blocks.filter((block) => ids.includes(block.id)).map((block) => block.text);

  const hints = paidHints.filter(
    (hint) => hint.id !== 'eliminate' || laying.blocks.length > laying.parts.length,
  );
  const revealed = play.hinted(eliminated);
  const canEliminate = open && extra.some((id) => !eliminated.includes(id));
  const buyHint = (id: string) => {
    if (id === 'eliminate') {
      if (canEliminate && eliminate()) playSound('take', soundEnabled);
      return;
    }
    const cost = paidHints.find((hint) => hint.id === id)?.cost;
    if (revealed && cost && spendStars?.(cost)) play.takeHint(revealed);
  };

  // The first move lays the block that the first free place wants.
  const free = shows ? laying.places.indexOf(null) : -1;
  const wanted = loose.find(
    (block) =>
      !isLaid(laying, block.id) && block.text.toLowerCase() === laying.parts[free]?.toLowerCase(),
  )?.id;

  const renderBlock = (block: Block, layout: OakLayout) => {
    if (eliminated.includes(block.id)) return null;
    const place = laying.places.indexOf(block.id);
    const home = loose.indexOf(block);
    const rest = layout.places[place] ?? layout.loose[home];
    if (!rest) return null;
    const isOut = closed.includes(block.id);
    return (
      <OakBlock
        key={`${task.uid} ${block.id}`}
        text={block.text}
        kind={kind}
        // A colour would name the pair of a vowel on the stump.
        coloured={'picture' in asked}
        rest={rest}
        place={place === -1 ? null : place}
        places={layout.places}
        order={place === -1 ? laying.places.length + home : place}
        first={block.id === wanted}
        goesOn={laying.places.filter((one) => one === null).length > 1}
        testId={home === -1 ? undefined : `${blockTestId}-${home}`}
        mark={markOf(block.id)}
        closed={isOut}
        movable={open && !isOut && !laying.fixed.includes(block.id)}
        hops={stage === 'right' && place !== -1}
        onTap={() => play.tap(block.id)}
        onDrop={(on) => play.drop(block.id, on)}
      />
    );
  };

  return (
    <div className="absolute inset-0 isolate">
      <WorldFrame
        taskKey={task.uid}
        ready={ready}
        status={
          isRight
            ? text.right.replace('{word}', laying.parts.join(''))
            : wrong.length > 0
              ? text.wrong.replace('{texts}', textOf(wrong).join(', '))
              : ''
        }
        prompt={<p className="text-balance">{formatText(prompt)}</p>}
        hint={
          hints.length > 0 && (
            <PaidHintButtons
              hints={hints}
              stars={stars}
              isOff={(id) => (id === 'eliminate' ? !canEliminate : revealed === null)}
              onHintClick={buyHint}
              placement="inline"
            />
          )
        }
      >
        {(screen, safe) => {
          const layout = layOak(screen, safe, {
            kind,
            places: laying.parts.length,
            loose: loose.length,
            climb,
          });
          const { clearing, trunk, nest, stump } = layout;
          const squirrel = layout.steps[climbed] ?? nest;
          const isHome = climbed === climb;
          return (
            <>
              <Clearing {...clearing} />
              <div className="absolute left-0 top-0" style={at(stump)}>
                {'picture' in asked ? (
                  <>
                    <Piece name="stump-disc" x={0} y={0} />
                    <span
                      data-testid={askedTestId}
                      {...markAsked}
                      className="absolute flex -translate-x-1/2 -translate-y-1/2"
                      style={{ top: -STUMP.disc }}
                    >
                      <Picture of={asked.picture} size={104} />
                    </span>
                  </>
                ) : (
                  <>
                    <Piece name="stump" x={0} y={0} />
                    <div
                      data-testid={askedTestId}
                      {...markAsked}
                      className="absolute"
                      style={{
                        width: BLOCK_WIDTH.letter,
                        height: BLOCK.up,
                        marginLeft: -BLOCK_WIDTH.letter / 2,
                        marginTop: -BLOCK.up,
                        transformOrigin: 'bottom',
                        transform: `translateY(${-STUMP.top + 6}px) scale(${ASKED})`,
                      }}
                    >
                      <Piece name="block-letter" x={BLOCK_WIDTH.letter / 2} y={BLOCK.up} />
                      <BlockText text={asked.letter} kind="letter" coloured={false} />
                    </div>
                  </>
                )}
              </div>
              <Piece name="trunk" x={trunk.x} y={trunk.y} size={trunk.scale} />
              <Piece name="nest" x={trunk.x} y={nest.y} size={trunk.scale} />
              {layout.steps.slice(1, -1).map(({ y }) => (
                <Piece key={y} name="bough" x={trunk.x} y={y} size={trunk.scale} />
              ))}
              <div
                data-testid="oak-squirrel"
                data-step={climbed}
                className="oak-climb absolute left-0 top-0"
                style={at({ ...squirrel, scale: trunk.scale * (isHome ? 0.85 : 1) })}
              >
                <Squirrel
                  key={climbed}
                  wrong={stage === 'wrong'}
                  cheers={stage === 'right'}
                  x={0}
                  y={0}
                  style={ON_BOUGH}
                />
              </div>
              <Piece
                name={`log-${kind}-${laying.parts.length}` as PieceName}
                x={layout.log.x}
                y={layout.log.y}
                size={layout.log.scale}
              />
              <div
                data-testid="oak-log"
                data-qa-answer={import.meta.env.DEV ? laying.parts.join('|') : undefined}
                className="absolute inset-0"
              >
                {laying.blocks.map((block) => renderBlock(block, layout))}
                {wanted && layout.places[free] && (
                  <span
                    {...markFirst(true, 'to')}
                    className="absolute left-0 top-0"
                    style={at(layout.places[free])}
                  />
                )}
              </div>
              <Piece
                name="leaves"
                x={layout.leaves.x}
                y={layout.leaves.y}
                size={layout.leaves.scale}
              />
            </>
          );
        }}
      </WorldFrame>
    </div>
  );
};
