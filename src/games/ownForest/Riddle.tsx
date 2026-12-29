/** An animal asks riddles; whoever is meant stands there among others, and each clue tells more. */
import React, { useContext, useMemo, useState } from 'react';
import { Lightbulb } from 'lucide-react';
import { isLow } from '../../components/world/fit';
import { playMoment, playSound } from '../../engine/audio';
import { seasonOf, YEAR, type ForestAnimal, type Season } from '../../engine/ownForest';
import { useTranslation } from '../../i18n/useTranslation';
import { clamp } from '../../utils/clamp';
import { callOut } from './calls';
import { member } from './cast';
import { Fitted } from './Fitted';
import { AFTER_CALL, useEnd, useLater, useSaid, useStuck } from './go';
import { GainContext, useDealt, useGoesWrong } from './Help';
import { onGround } from './layout';
import { look, useLoaded } from './pictures';
import { dealRiddles, STANDS, type Round } from './riddles';
import {
  EndCard,
  Ground,
  Hand,
  NameTag,
  Prompt,
  Stage,
  Walker,
  type DeedProps,
  type Size,
} from './Stage';
import { layNear, alongEdge, BEHIND, grownOn, type Edge } from './things';
import { about, cluesOf, nameOf } from './words';
import { Dots } from './Page';

const NEXT = 2600;
const EDGE: Edge = [
  ['spruce', 0.04],
  ['birches', 0.3],
  ['oldtree', 0.68],
  ['aspens', 0.97],
];
/** What they stand behind from the fourth level on. */

export const Riddle: React.FC<DeedProps & { id: ForestAnimal; step: number; first: boolean }> = (
  props,
) => {
  const { id, level, step } = props;
  const season = seasonOf(YEAR[step]!.month);
  const rounds = useDealt(
    'riddle',
    (rested, rng) => dealRiddles(id, level, step, rested, rng),
    (all) => all.map(({ meant }) => meant),
  );
  const ready = useLoaded(
    () => rounds.flatMap(({ stand }) => stand.map((one) => look(one, season))),
    [season],
  );
  return (
    <Stage>
      {(size) => ready && <Who {...props} size={size} season={season} rounds={rounds} />}
    </Stage>
  );
};

const Who: React.FC<
  DeedProps & {
    id: ForestAnimal;
    step: number;
    first: boolean;
    size: Size;
    season: Season;
    rounds: readonly Round[];
  }
> = ({ id, step, level, first, soundEnabled, size, season, rounds, onAgain, onQuit, onHelped }) => {
  const goWrong = useGoesWrong(soundEnabled);
  const layout = useMemo(() => layNear(size), [size]);
  const { unit } = layout;
  const [round, setRound] = useState(0);
  const [clues, setClues] = useState(1);
  /** Who has been tapped in vain this time. */
  const [tried, setTried] = useState<readonly ForestAnimal[]>([]);
  const [found, setFound] = useState(false);
  const [said, setSaid] = useSaid<ForestAnimal>();
  const later = useLater();
  const last = round === rounds.length - 1;
  const all = last && found;
  const { stand, meant } = rounds[round]!;
  const stuck = useStuck(`${round} ${clues} ${tried.length}`, found, 14_000);
  const over = useEnd(all, onHelped, soundEnabled, 3000, AFTER_CALL);
  const gain = useContext(GainContext);
  const grown = grownOn(size);
  const text = useTranslation().games.own_forest.riddles;
  const told = cluesOf(meant);

  const more = () => {
    setClues((now) => Math.min(told.length, now + 1));
    playSound('tap', soundEnabled);
  };
  const tap = (one: ForestAnimal) => {
    if (found || tried.includes(one)) return;
    if (one !== meant) {
      setTried((now) => [...now, one]);
      setSaid(one);
      setClues((now) => Math.min(told.length, now + 1));
      goWrong();
      return;
    }
    setFound(true);
    setSaid(null);
    callOut(one, soundEnabled);
    playMoment('right', soundEnabled, 0.2);
    if (last) return;
    later(() => {
      setRound((now) => now + 1);
      setClues(1);
      setTried([]);
      setFound(false);
    }, NEXT);
  };

  const { dark } = YEAR[step]!;
  const spots = stand.map((one, i) => {
    const spot = onGround(layout, STANDS[i]!);
    const own = clamp(member(one).size, 0.72, 0.92) * grown;
    return { one, ...spot, own, tall: 100 * own * unit };
  });
  const right = spots.find(({ one }) => one === meant)!;
  return (
    <div
      data-testid="deed-riddle"
      data-round={round}
      data-meant={found ? undefined : meant}
      className="absolute inset-0 isolate"
    >
      <Ground
        dark={dark}
        layout={layout}
        season={season}
        things={[
          ...alongEdge(layout, EDGE),
          ...(level > 3
            ? spots.slice(0, BEHIND.length).map(({ x, y, scale }, i) => ({
                thing: BEHIND[i]!,
                x: x + 24 * unit,
                y: y + 7 * unit,
                scale: scale * 0.66,
              }))
            : []),
        ]}
      />
      {spots.map(({ one, x, y, scale, own, tall }) => {
        const isFound = found && one === meant;
        const isOut = tried.includes(one);
        const wide = Math.max(56, tall * 0.95);
        return (
          <Walker
            key={one}
            id={one}
            season={season}
            x={x}
            y={y}
            size={unit * scale * own * (isFound ? 1.2 : 1)}
            z={isFound ? 3400 : Math.round(y)}
            act={isFound ? 'sing' : 'idle'}
            className={isFound ? 'deed-found' : ''}
          >
            <button
              type="button"
              data-testid="deed-who"
              data-who={one}
              aria-label={nameOf(one)}
              className="absolute rounded-full"
              style={{ left: -wide / 2, top: -wide * 0.92, width: wide, height: wide }}
              onClick={() => tap(one)}
            />
            {isOut && !isFound && (
              <i aria-hidden className="deed-not" style={{ top: -tall * 0.5 }} />
            )}
            {stuck && one === meant && clues === told.length && (
              <i aria-hidden className="deed-call" style={{ top: -tall * 0.45 }} />
            )}
            {(isFound || isOut) && (
              <NameTag name={nameOf(one)} up={isFound ? tall * 1.2 + 26 : -4} />
            )}
          </Walker>
        );
      })}
      {first && round === 0 && clues === told.length && !found && (
        <Hand from={{ x: right.x, y: right.y - 24 * unit }} z={4000} />
      )}
      <Prompt
        say={found ? about(text.right, meant) : said ? about(text.no, said) : text.whoAmI}
        onQuit={onQuit}
      >
        <ul className="deed-clues" data-testid="deed-clues">
          {told.slice(0, clues).map((clue) => (
            <li key={clue}>{clue}</li>
          ))}
        </ul>
      </Prompt>
      <div className="deed-foot">
        {isLow(size) ? null : (
          <span className="deed-asks-riddle ui-card" data-who={id}>
            <Fitted drawing={look(id, season)} width={54} height={52} act="stand" />
            <Dots all={rounds.length} won={round + (found ? 1 : 0)} />
          </span>
        )}
        {clues < told.length && !found && (
          <button
            type="button"
            className={`ui-btn deed-on ${stuck ? 'deed-shakes' : ''}`}
            data-testid="deed-clue"
            onClick={more}
          >
            <Lightbulb size={26} strokeWidth={2.6} aria-hidden /> {text.more}
          </button>
        )}
      </div>
      {over && (
        <EndCard
          title={text.done}
          season={season}
          who={gain ? [] : rounds.map(({ meant: one }) => one)}
          onAgain={onAgain}
          onQuit={onQuit}
        />
      )}
    </div>
  );
};
