/** Draft: following an animal by what it left on the ground, through three clearings to where it is. */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { playMoment, playSound } from '../../../engine/audio';
import { createRng } from '../../../engine/rng';
import { isAnimal, seasonOf, type ForestThing, type Season } from '../../../engine/ownForest';
import { clamp } from '../../../utils/clamp';
import { isLow } from '../../../components/world/fit';
import { onGround, type ForestLayout } from '../layout';
import { Print } from '../Print';
import { callOut } from '../useOwnForest';
import { member } from './cast';
import { nameOf, whose } from './names';
import { YEAR } from './needs';
import { pageOf } from './pages';
import { Trace } from './Page';
import { look, useLoaded } from './pictures';
import { GAITS, tintOf, trackOf } from './prints';
import { Ground, Hand, NameTag, Prompt, Stage, Walker, type DeedProps, type Size } from './Stage';
import { EndCard } from './Stage';
import { layWide } from './things';
import { CLEARINGS, layTrails, stepsOn, type Clearing, type Side, type Step } from './trails';

/** Milliseconds without a step until the next one glows, and for which something is said. */
const STUCK = 8000;
const SAID = 3400;

/** `go` is to be followed; `back` is where it came from; `dead` is where a hare turned round. */
type Role = 'go' | 'back' | 'dead' | 'other';
interface Mark extends Step {
  who: string;
  role: Role;
  /** Its place among those to follow, or its trail among the others. */
  n: number;
  covered: boolean;
}

/** What stands at the far edge of each clearing, so that the child sees it has come farther. */
const EDGES: readonly (readonly [ForestThing, number])[][] = [
  [
    ['spruce', 0.12],
    ['birches', 0.46],
    ['aspens', 0.84],
  ],
  [
    ['oldtree', 0.2],
    ['spruce', 0.62],
    ['hazel', 0.9],
  ],
  [
    ['birches', 0.14],
    ['oldtree', 0.86],
    ['spruce', 0.5],
  ],
];
const HIDDEN_BY = { tree: 'hazel', water: 'meadow', ground: 'windthrow' } as const;

const ASKS: Readonly<Record<string, string>> = {
  woodpecker: 'Neid käbisid nokkis rähn.',
  owl: 'Need tombud jättis kakk.',
  'flying-squirrel': 'Need pabulad jättis lendorav.',
  snail: 'Siit roomas tigu.',
};

export const Trail: React.FC<DeedProps & { id: string; step: number; first: boolean }> = (
  props,
) => {
  const { id, level, step } = props;
  const season = seasonOf(YEAR[step]!.month);
  const [clearings] = useState(() =>
    layTrails(id, level, step, createRng(Math.floor(Math.random() * 2 ** 31))),
  );
  const [k, setK] = useState(0);
  const [over, setOver] = useState(false);
  const ready = useLoaded(
    `trail ${season} ${id}`,
    () => [look(id, season), look(id, season, 'left'), look(id, season, 'right')],
    [season],
  );
  return (
    <>
      <Stage className="touch-none">
        {(size) =>
          ready && (
            <Follow
              key={k}
              {...props}
              size={size}
              season={season}
              clearing={clearings[k]!}
              k={k}
              onThrough={() => (k < CLEARINGS - 1 ? setK(k + 1) : setOver(true))}
            />
          )
        }
      </Stage>
      {over && (
        <EndCard
          title={`Leidsid ${whose(id)} üles!`}
          season={season}
          who={[]}
          onAgain={props.onAgain}
          onQuit={props.onQuit}
        />
      )}
    </>
  );
};

const FROM: Readonly<Record<Side, string>> = {
  left: 'deed-from-left',
  right: 'deed-from-right',
  near: 'deed-from-near',
  far: 'deed-from-far',
};

function marksOf({ main, others, startsAt, covers }: Clearing, layout: ForestLayout, px: number) {
  const size = (who: string) => (GAITS[who]?.group || who === 'snail' ? px * 0.74 : px);
  const on = (way: Clearing['main']['way'], who: string) =>
    stepsOn(way, who, layout.ground, size(who));
  const way = on(main.way, main.id);
  // At least five are left to follow.
  const start = Math.max(0, Math.min(Math.round(way.length * startsAt), way.length - 5));
  const go = [...way.slice(start), ...(main.leap ? on(main.leap, main.id) : [])];
  const marks: Mark[] = [
    ...others.flatMap(({ id, way: line }, n) =>
      on(line, id).map((one) => ({ ...one, who: id, role: 'other' as const, n, covered: false })),
    ),
    ...way
      .slice(0, start)
      .map((one, n) => ({ ...one, who: main.id, role: 'back' as const, n, covered: false })),
    ...(main.dead ? on(main.dead, main.id) : []).map((one, n) => ({
      ...one,
      who: main.id,
      role: 'dead' as const,
      n,
      covered: false,
    })),
    ...go.map((one, n) => ({
      ...one,
      who: main.id,
      role: 'go' as const,
      n,
      covered: covers > 0 && n > 0 && n % covers === covers - 1,
    })),
  ];
  // As shares of the ground, so that a screen that turns moves the tracks and keeps their number.
  const { left, top, width, height } = layout.ground;
  const shares = marks.map((one) => ({
    ...one,
    x: (one.x - left) / width,
    y: (one.y - top) / height,
    size: one.size / px,
  }));
  return { shares, all: go.length, turnsAt: way.length - start };
}

/** Whether a step goes on from those that are lit; one may be missed on the way. */
const isNext = (n: number, lit: ReadonlySet<number>): boolean =>
  [n - 2, n - 1, n + 1, n + 2].some((one) => lit.has(one));

const Follow: React.FC<
  DeedProps & {
    id: string;
    step: number;
    first: boolean;
    size: Size;
    season: Season;
    clearing: Clearing;
    k: number;
    onThrough: () => void;
  }
> = ({
  id,
  step,
  level,
  first,
  soundEnabled,
  size,
  season,
  clearing,
  k,
  onQuit,
  onHelped,
  onThrough,
}) => {
  const layout = useMemo(() => layWide(size), [size]);
  const px = clamp(Math.min(size.width, size.height) * 0.105, isLow(size) ? 34 : 40, 64);
  const [{ shares, all, turnsAt }] = useState(() =>
    // On a narrow screen a third one's would leave no ground to see.
    marksOf(
      { ...clearing, others: clearing.others.slice(0, size.width < 600 ? 2 : 3) },
      layout,
      px,
    ),
  );
  const { marks, go } = useMemo(() => {
    const { left, top, width, height } = layout.ground;
    const placed = shares.map((one) => ({
      ...one,
      x: left + one.x * width,
      y: top + one.y * height,
      size: one.size * px,
    }));
    return { marks: placed, go: placed.filter(({ role }) => role === 'go') };
  }, [shares, layout, px]);
  const [lit, setLit] = useState<ReadonlySet<number>>(new Set());
  const [lens, setLens] = useState<{ x: number; y: number; mark: Mark | null } | null>(null);
  const [said, setSaid] = useState<{ role: Role; who: string; n: number } | null>(null);
  const [stuck, setStuck] = useState(false);
  const last = clearing.to === null;
  const through = lit.size >= all;

  useEffect(() => {
    if (through) return;
    const timer = setTimeout(() => setStuck(true), STUCK);
    return () => clearTimeout(timer);
  }, [lit.size, through]);
  useEffect(() => {
    if (!said) return;
    const timer = setTimeout(() => setSaid(null), SAID);
    return () => clearTimeout(timer);
  }, [said]);
  const thereRef = useRef(onThrough);
  useEffect(() => {
    thereRef.current = onThrough;
  });
  useEffect(() => {
    if (!through) return;
    if (last) {
      onHelped();
      if (isAnimal(id)) callOut(id, soundEnabled);
      playMoment('roundEnd', soundEnabled, 0.5);
    } else playMoment('right', soundEnabled);
    const timer = setTimeout(() => thereRef.current(), last ? 3000 : 700);
    return () => clearTimeout(timer);
    // Once, when all of it is followed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [through]);

  /** What the finger went over: the last place, and whose tracks it has touched since the last right one. */
  const finger = useRef<{ at: number; x: number; y: number; strange: Map<string, Set<Mark>> }>(
    null,
  );
  const now = useRef(lit);
  useEffect(() => {
    now.current = lit;
  }, [lit]);
  const tell = (mark: Mark) => {
    setSaid({ role: mark.role, who: mark.who, n: mark.n });
    playSound('tap', soundEnabled);
  };
  const touch = (x: number, y: number, taps: boolean): Mark | null => {
    let near: Mark | null = null;
    let far = px * 0.85;
    for (const mark of marks) {
      const d = Math.hypot(mark.x - x, mark.y - y) * (mark.role === 'go' ? 0.8 : 1);
      if (d < far) [near, far] = [mark, d];
    }
    if (!near) return null;
    const done = now.current;
    if (near.role !== 'go') {
      const key = `${near.role}${near.n}`;
      const group = near.role === 'other' ? key : near.role;
      const strange = finger.current!.strange;
      const seen = strange.get(group) ?? new Set();
      const before = seen.size;
      strange.set(group, seen.add(near));
      // To cross another's trail is no mistake, but to go along it is.
      if (taps || (seen.size === 2 && before === 1)) tell(near);
      return near;
    }
    const { n } = near;
    if (done.has(n)) return near;
    // Followed from step to step: from any place on it at first, and where the hare leapt from its first one.
    const joined = done.size === 0 || isNext(n, done) || (n >= turnsAt && done.size >= turnsAt - 1);
    if (!joined) return near;
    const next = new Set(done).add(n);
    for (const side of [-1, 1]) if (next.has(n + 2 * side)) next.add(n + side);
    if (n === 1) next.add(0);
    if (n === go.length - 2 && n > turnsAt - 2) next.add(n + 1);
    now.current = next;
    finger.current!.strange.clear();
    setLit(next);
    setSaid(null);
    setStuck(false);
    playSound('hop', soundEnabled);
    return near;
  };
  const move = (event: React.PointerEvent<HTMLElement>) => {
    // A palm that was put down and lifted leaves the finger that still draws.
    const down = event.type === 'pointerdown' || (!finger.current && event.buttons > 0);
    if (through || (!down && finger.current?.at !== event.pointerId)) return;
    const box = event.currentTarget.getBoundingClientRect();
    const to = { x: event.clientX - box.left, y: event.clientY - box.top };
    const from = down ? to : finger.current!;
    if (down) finger.current = { at: event.pointerId, ...to, strange: new Map() };
    // A quick finger is told of only here and there, so what lies between is looked at too.
    const long = Math.hypot(to.x - from.x, to.y - from.y);
    const parts = Math.max(1, Math.ceil(long / 12));
    let mark: Mark | null = null;
    for (let i = 1; i <= parts; i += 1)
      mark = touch(
        from.x + ((to.x - from.x) * i) / parts,
        from.y + ((to.y - from.y) * i) / parts,
        down,
      );
    Object.assign(finger.current!, to);
    setLens({ ...to, mark });
  };
  const leave = (event: React.PointerEvent) => {
    if (finger.current?.at !== event.pointerId) return;
    finger.current = null;
    setLens(null);
  };

  const turned = clearing.main.dead && lit.size >= turnsAt - 1 && !through;
  // The one that goes on from those lit; before the first, or where the hare leapt, the first of what is left.
  const rest = go.map((_, n) => n).filter((n) => !lit.has(n));
  const nextStep = stuck ? (rest.find((n) => isNext(n, lit)) ?? rest[0] ?? -1) : -1;
  const page = pageOf(id);
  const isSign = GAITS[id]?.foot === 'sign';
  const asks =
    ASKS[id] ?? (level < 4 ? `Need on ${whose(id)} jäljed.` : `Otsi üles ${whose(id)} jäljed.`);
  const say = through
    ? last
      ? `Siin ta ongi!`
      : `${isSign ? 'Märgid' : 'Jäljed'} lähevad edasi!`
    : said?.role === 'other'
      ? said.who === 'snail'
        ? 'See on teo jälg.'
        : `Need on ${whose(said.who)} jäljed.`
      : said?.role === 'back'
        ? 'Siit ta tuli. Mine teisele poole!'
        : said?.role === 'dead' || turned
          ? 'Siin jänes hüppas kõrvale!'
          : k === 0
            ? `${asks} Kuhu ta läks?`
            : k === 1
              ? (page.moves ??
                `Mine ${isSign ? 'märke' : id === 'snail' ? 'jälge' : 'jälgi'} mööda edasi!`)
              : 'Ta on juba lähedal!';
  const more =
    !through && !said
      ? turned
        ? 'Otsi, kust jäljed edasi lähevad.'
        : k === 0 && first
          ? 'Libista sõrmega mööda jälgi.'
          : undefined
      : undefined;

  const end = clearing.main.leap ?? clearing.main.way;
  const hideout = last ? onGround(layout, end[end.length - 1]!) : null;
  const who = member(id);
  const cover = HIDDEN_BY[who.haunt];
  const things = [
    ...EDGES[k]!.map(([thing, across]) => ({ thing, ...onGround(layout, [across, 0]) })),
    ...(hideout
      ? [{ thing: cover, x: hideout.x, y: hideout.y + 6, scale: hideout.scale * 0.85 }]
      : []),
  ];
  const start = go[0]!;
  const print = `forest-print-${season} deed-print absolute`;
  const { dark } = YEAR[step]!;
  const lensAt = lens && {
    x: clamp(lens.x, 58, size.width - 58),
    y: lens.y > 190 ? lens.y - 96 : lens.y + 96,
  };
  return (
    <div
      data-testid="deed-trail"
      data-clearing={k}
      data-left={go.length - lit.size}
      className="absolute inset-0 isolate touch-none"
      onPointerDown={move}
      onPointerMove={move}
      onPointerUp={leave}
      onPointerCancel={leave}
    >
      <div className={`absolute inset-0 ${k > 0 ? FROM[clearing.from] : ''}`}>
        <Ground layout={layout} season={season} things={things} />
        {marks.map((mark, i) => {
          const own = mark.role === 'go';
          const isLit = own && lit.has(mark.n);
          const flashes =
            said !== null &&
            said.role === mark.role &&
            (mark.role !== 'other' || said.n === mark.n);
          return (
            <span
              key={i}
              data-testid={own ? 'deed-step' : 'deed-strange'}
              data-n={mark.n}
              data-lit={isLit}
              className={`deed-mark ${tintOf(mark.who)} ${isLit ? 'deed-mark-lit' : ''} ${flashes ? 'deed-mark-flash' : ''} ${own && mark.n === nextStep ? 'deed-mark-next' : ''}`}
              style={{ left: mark.x, top: mark.y, width: mark.size, height: mark.size }}
            >
              <Foot mark={mark} className={print} />
            </span>
          );
        })}
        {clearing.startsAt > 0 && lit.size === 0 && (
          <span
            aria-hidden
            className="deed-call"
            style={{ left: start.x, top: start.y, zIndex: 3 }}
          />
        )}
        {last && through && hideout && (
          <Found id={id} season={season} layout={layout} from={hideout} right={size.width} />
        )}
        {dark && <div aria-hidden className="forest-night deed-moonlit" />}
      </div>
      {first && k === 0 && lit.size === 0 && !lens && (
        <Hand from={go[Math.min(1, go.length - 1)]!} to={go[Math.min(4, go.length - 1)]} z={4000} />
      )}
      {lens && lensAt && (
        <span
          aria-hidden
          className="deed-lens"
          style={{ left: lensAt.x, top: lensAt.y, zIndex: 4100 }}
        >
          {lens.mark && (
            <Trace id={lens.mark.who} size={72} className={`forest-print-${season} deed-print`} />
          )}
        </span>
      )}
      <div className="absolute inset-x-0 top-0" style={{ zIndex: 4200 }}>
        <Prompt
          say={say}
          more={more}
          onQuit={onQuit}
          sign={
            said?.role === 'other' ? (
              <Trace id={said.who} size={46} className={`forest-print-${season} deed-print`} />
            ) : level < 4 || k > 0 || lit.size > 1 ? (
              <Trace id={id} size={46} className={`forest-print-${season} deed-print`} />
            ) : undefined
          }
        />
      </div>
      <p className="sr-only">{nameOf(id)}</p>
    </div>
  );
};

/** One foot on the ground, or the feet that land together, turned the way it goes; half of it may be covered. */
const Foot: React.FC<{ mark: Mark; className: string }> = ({ mark, className }) => {
  const { who, size, turn, covered } = mark;
  const track = trackOf(who);
  const group = GAITS[who]?.group ?? [[0, 0] as const];
  if (!track) return null;
  return (
    <span
      className="deed-pad"
      style={{
        transform: `scaleY(0.78) rotate(${turn}deg)`,
        ...(covered && { clipPath: 'inset(-80% -80% 48% -80%)', opacity: 0.8 }),
      }}
    >
      {group.map(([across, along], i) => (
        <Print
          key={i}
          animal={who}
          track={track}
          size={size}
          className={className}
          style={{ left: across * size, top: -along * size }}
        />
      ))}
    </span>
  );
};

/** It comes out from where it hid. */
const Found: React.FC<{
  id: string;
  season: Season;
  layout: ForestLayout;
  from: { x: number; y: number; scale: number };
  right: number;
}> = ({ id, season, layout, from, right }) => {
  const who = member(id);
  const size = layout.unit * from.scale * who.size * 1.4;
  const way = from.x < right / 2 ? 1 : -1;
  const [out, setOut] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setOut(true), 60);
    return () => clearTimeout(timer);
  }, []);
  return (
    <Walker
      id={id}
      season={season}
      x={from.x + (out ? way * 96 * layout.unit : 0)}
      y={from.y + (out ? 16 : 0)}
      size={size}
      z={Math.round(from.y) + (out ? 8 : 4)}
      act={out ? 'sing' : 'idle'}
      className="deed-found"
    >
      <NameTag name={who.name} up={130 * size + 14} />
    </Walker>
  );
};
