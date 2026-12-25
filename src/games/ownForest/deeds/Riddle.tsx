/** Draft: an animal asks riddles; whoever is meant stands there among others, and each clue tells more. */
import React, { useContext, useMemo, useState } from 'react';
import { Lightbulb } from 'lucide-react';
import { playMoment, playSound } from '../../../engine/audio';
import { createRng } from '../../../engine/rng';
import { isAnimal, seasonOf, type ForestThing, type Season } from '../../../engine/ownForest';
import { isLarge, isLow } from '../../../components/world/fit';
import { clamp } from '../../../utils/clamp';
import { Fitted } from '../Fitted';
import { onGround } from '../layout';
import { callOut } from '../useOwnForest';
import { member } from './cast';
import { useEnd, useLater, useSaid, useStuck } from './go';
import { GainContext } from './Help';
import { nameOf } from './names';
import { YEAR } from './needs';
import { look, useLoaded } from './pictures';
import { dealRiddles, RIDDLES, STANDS, type Round } from './riddles';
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
import { layNear } from './things';

const NEXT = 2600;
const EDGE: readonly (readonly [ForestThing, number])[] = [
  ['spruce', 0.04],
  ['birches', 0.3],
  ['oldtree', 0.68],
  ['aspens', 0.97],
];
/** What they stand behind from the fourth level on. */
const BEHIND: readonly ForestThing[] = ['berries', 'stump', 'meadow', 'stones', 'hazel'];

export const Riddle: React.FC<DeedProps & { id: string; step: number; first: boolean }> = (
  props,
) => {
  const { id, level, step } = props;
  const season = seasonOf(YEAR[step]!.month);
  const [rounds] = useState(() =>
    dealRiddles(id, level, step, createRng(Math.floor(Math.random() * 2 ** 31))),
  );
  const ready = useLoaded(
    `riddle ${season} ${rounds.map(({ stand }) => stand.join(' ')).join(' ')}`,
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
    id: string;
    step: number;
    first: boolean;
    size: Size;
    season: Season;
    rounds: readonly Round[];
  }
> = ({ id, step, level, first, soundEnabled, size, season, rounds, onAgain, onQuit, onHelped }) => {
  const layout = useMemo(() => layNear(size), [size]);
  const { unit } = layout;
  const [round, setRound] = useState(0);
  const [clues, setClues] = useState(1);
  /** Who has been tapped in vain this time. */
  const [tried, setTried] = useState<readonly string[]>([]);
  const [found, setFound] = useState(false);
  const [said, setSaid] = useSaid<string>();
  const later = useLater();
  const last = round === rounds.length - 1;
  const all = last && found;
  const { stand, meant } = rounds[round]!;
  const stuck = useStuck(`${round} ${clues} ${tried.length}`, found, 14_000);
  const over = useEnd(all, onHelped, soundEnabled, 3000);
  const gain = useContext(GainContext);
  const grown = isLarge(size) ? 1.45 : 1.6;
  const text = RIDDLES[meant]!;

  const more = () => {
    setClues((now) => Math.min(text.length, now + 1));
    playSound('tap', soundEnabled);
  };
  const tap = (one: string) => {
    if (found || tried.includes(one)) return;
    if (one !== meant) {
      setTried((now) => [...now, one]);
      setSaid(one);
      setClues((now) => Math.min(text.length, now + 1));
      playMoment('wrong', soundEnabled);
      return;
    }
    setFound(true);
    setSaid(null);
    if (isAnimal(one)) callOut(one, soundEnabled);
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
        layout={layout}
        season={season}
        things={[
          ...EDGE.map(([thing, across]) => ({ thing, ...onGround(layout, [across, -0.04]) })),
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
              aria-label={member(one).name}
              className="absolute rounded-full"
              style={{ left: -wide / 2, top: -wide * 0.92, width: wide, height: wide }}
              onClick={() => tap(one)}
            />
            {isOut && !isFound && (
              <i aria-hidden className="deed-not" style={{ top: -tall * 0.5 }} />
            )}
            {stuck && one === meant && clues === text.length && (
              <i aria-hidden className="deed-call" style={{ top: -tall * 0.45 }} />
            )}
            {(isFound || isOut) && (
              <NameTag name={member(one).name} up={isFound ? tall * 1.2 + 26 : -4} />
            )}
          </Walker>
        );
      })}
      {dark && <div aria-hidden className="forest-night deed-moonlit" />}
      {first && round === 0 && clues === text.length && !found && (
        <Hand from={{ x: right.x, y: right.y - 24 * unit }} z={4000} />
      )}
      <div className="absolute inset-x-0 top-0" style={{ zIndex: 4200 }}>
        <Prompt
          say={
            found
              ? `Õige, see on ${nameOf(meant)}!`
              : said
                ? `Ei, ${nameOf(said)} see ei ole.`
                : 'Kes ma olen?'
          }
          onQuit={onQuit}
        >
          <ul className="deed-clues" data-testid="deed-clues">
            {text.slice(0, clues).map((clue) => (
              <li key={clue}>{clue}</li>
            ))}
          </ul>
        </Prompt>
      </div>
      <div className="deed-foot">
        {isLow(size) ? null : (
          <span className="deed-asks-riddle ui-card" data-who={id}>
            <Fitted drawing={look(id, season)} width={54} height={52} act="stand" />
            <span
              className="deed-dots"
              role="img"
              aria-label={`${round + (found ? 1 : 0)} / ${rounds.length}`}
            >
              {rounds.map((_, i) => (
                <i key={i} className={i < round || (i === round && found) ? 'on' : ''} />
              ))}
            </span>
          </span>
        )}
        {clues < text.length && !found && (
          <button
            type="button"
            className={`ui-btn deed-on ${stuck ? 'deed-shakes' : ''}`}
            data-testid="deed-clue"
            onClick={more}
          >
            <Lightbulb size={26} strokeWidth={2.6} aria-hidden /> Veel üks vihje
          </button>
        )}
      </div>
      {over && (
        <EndCard
          title="Mõistatused on lahendatud!"
          season={season}
          who={gain ? [] : rounds.map(({ meant: one }) => one)}
          onAgain={onAgain}
          onQuit={onQuit}
        />
      )}
    </div>
  );
};
