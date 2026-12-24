# ADR-0005: Play in rounds; progress, rewards and lives belong to the learner

- **Status:** Accepted (2026-10-24), amended 2026-11-28, 2026-12-23 and 2026-12-24
- **Supersedes:** none
- **Superseded by:** none
- **Related:** [ADR-0001](0001-bounded-contexts.md), [ADR-0002](0002-learner-profile.md), [estate ADR-004](https://github.com/khelias/khe-architecture/blob/main/decisions/004-app-backend-and-identity.md), [estate ADR-035](https://github.com/khelias/khe-architecture/blob/main/decisions/035-family-shell-and-design-check-with-its-exceptions.md)

## Context

The product audit of 2026-10-23 (`docs/qa/2026-10-23-product-audit.md`) found that no game has a goal per play: a standard game runs until the device's hearts reach 0. Hearts belong to the device, so siblings share them, they never refill, and the shop's free +50 stars make hearts and stars cost nothing. A level needs 5, 7, 10, 12 or 15 right answers in one play at 80% accuracy; leaving the game loses the count, and the level selector lets a child jump to any of 20 levels. Stars, achievements, high scores, stats and owned themes are device state in `gameStore`; only levels, skill mastery and preferences are per learner (ADR-0002). Achievements give nothing. Nothing connects one game to another or one day to the next.

The household plays in short moments, in homework practice a parent sets, and in free time, with children from 5 to 11 or older on one device. Run 2 of Phase 1.7 drew the directions on two Design canvases and the operator chose from them on 2026-10-23 and 2026-10-24.

## Decision

1. **A game is played in rounds.** A round has a visible goal: about eight tasks, or one board, run or puzzle, as each entry's round is set in Phase 1.7's growth table. A round has three lives of its own that refill when the next round starts. A wrong answer costs a life; the round ends when its goal is reached or its lives run out. In Haraka mälumäng and Haraka summad (`picture_pairs`, `memory_math`) two that are no pair cost nothing; the round is one board won with at least as many pairs as the magpie, and a lost board costs a life and lays the next (2026-12-24). In Shape Dash and BattleLearn only a wrong answer costs a life (2026-12-23): a run is one round of five gates, each gate one answer, a fall sends the runner a few steps back and never to the gate, and a shot that misses a ship uses up a cone. In BattleLearn the first three cones are free, and a right answer brings three more (2026-12-24). There a wrong answer closes itself and the child picks again. In Roborada (`robo_path`) a bump and a wrong slab cost a life, a row of cards that is too short does not, and the cards stay to be mended; the round is five boards (2026-12-24). In Peitus (`sentence_logic`) a wrong heap and a squirrel hidden where the fox looks cost a life; the round is five finds and three hidings. In Kiirem kui harakas (`compare_sizes`) a wrong grab costs a life and a late one does not: the magpie has the heap, and another pair takes its place (2026-12-23). In Päev kellaga (`time_match`) hands left at a wrong time cost nothing, since the child can look and turn on, but after the second one the task is no longer a first try. A running clock stopped at a wrong time costs a life. The round is five hands and three stops (2026-12-23). In Sild (`unit_conversion`) a log too long, a trip too heavy, a trough run over and somebody left behind after the second trip cost a life; a log or a jug taken back costs nothing. The round is five gaps and three loads (2026-12-23). In Laulurong (`pattern`) a train sent off with a wrong singer, and a singer tapped who is in the right car, cost a life; the round is four trains to fill and three with a singer swapped, and the child's own song between them is not judged (2026-12-24). In Numbrimadu (`math_snake`) only a wrong apple costs a life (2026-12-24): the snake crawls over itself, slides along stones and edges, and a hedgehog's prick takes a bit of its tail; the round is six tasks, each of which begins with berries and a big apple that brings the sum. In Kaalud (`balance_scale`) a load that is too heavy costs a life, once until it is taken off, and one that is still too light costs nothing (2026-12-24). In Sõnakosk (`word_cascade`) only a wrong letter in the basket costs a life, not a leaf let by or a chestnut, and the caught letters stay; the round is five words (2026-12-24). In Kujundaja (`shape_shift`) nothing costs a life, since a block can always be moved; the round is four figures (2026-12-24). In Tähistaevas (`star_mapper`) nothing costs a life either: the sky can always be turned on, and a wrong figure tapped only says its name; the round is three figures (2026-12-24). The 60-second drill is its own round with no lives. A round the child leaves halfway goes on, with the lives it had, when the same learner opens the game again before the app is closed; the drill starts anew (2026-12-23).
2. **No hearts outside a round.** The device's hearts, their purchase with stars and the shop's heart offer go.
3. **A level rises after three rounds that reach their goal** in that mechanic, at its current level, or at once after one without a lost life (2026-12-24), shown on the round's end screen together with what the new level brings, or at which level something new comes. A round is dealt at the level it shows; nothing shifts it unseen (2026-12-24). One exception, chosen by the operator from a draft both ways (2026-12-24): from level 6 on in Tähistaevas a finding task shows more or fewer of the figures' lines and stars by how the child found the last one, while the app is open (`src/games/starMapper/rungs.ts`); the level itself stays. The school games share one ladder in the order of the national curriculum (2026-12-24): levels 1 to 4 for the kindergarten, 5 to 8 for grade 1, 9 to 12 for grade 2, and 13 on for grade 3 and past it; games no school subject orders keep steps of their own. A game begins where the learner's school stage does, asked once and changed on the parent's page (`src/games/startLevels.ts`): kindergarten, kindergarten and reads, grade 1, 2 or 3. An age given before that question stands for its stage. A stage that is changed moves each game not yet risen in to its new start, up or down, and leaves an earned level alone; a start raised later lifts a learner who is below it, once. After a lost round the end screen offers the level below. A badge for a level therefore no longer says that every level under it was played; that is accepted. Tehtesprint has no levels: its round is a race against an animal that needs 60 seconds, won by answering faster, and a won race brings a faster animal, kept per learner in each of its games; the answer is one of three stones, and a wrong one costs time and a leap back, so that tapping blindly never wins (2026-12-24). A round won without one answered task, as a board of ships sunk with the free cones can be, gives its stars but moves no level (2026-12-24). Progress toward the next level is stored and survives leaving the game. The level selector offers only levels the learner has reached.
4. **Progress and rewards belong to the learner.** Stars, achievements, high scores, stats and owned themes move from the device into the learner's profile; on migration the device's values go to the learner active at that moment. A round's end gives stars. Every round on today's path gives a sticker for the learner's album; an achievement gives a special sticker. The nuts of Shape Dash are the learner's too (2026-12-23): every round, also one that is lost or left, carries its nuts to a nest that keeps them, and they bring new squirrels to it at 60, 200, 400, 700 and 1100. Nuts buy nothing. In BattleLearn a star cell gives a star and a heart cell gives back a round life. Stars buy themes and hints.
5. **The shop's free stars stay only behind a demo switch,** off by default, for showing the app without playing.
6. **Today's path.** Each learner has a path of three rounds a day, picked from a focus a parent sets, then a game for the learner's weakest skill that has rested three days, and then the games whose mechanic was longest away, from different subjects, so that the path goes round every game (2026-12-24). A day begins with a game without sums and holds one with sums at most, unless the parent's focus asks for more; the rest of them are a choice of the child's own (2026-12-24). Games that have nothing new for a child at that school stage, or that ask what the national curriculum teaches later, come only when the focus asks for them (2026-12-24). It comes with a streak of days with a finished path. The parent's focus sits behind a four-digit PIN kept on the device. The PIN keeps a child out of a setting; it is not security, and it gives way to the edge login of estate ADR-004 when Phase 2 arrives.
7. **Where the shell ends.** Nowhere that shows: since [ADR-0009](0009-nupukas-one-lit-shell.md) the shell and the play areas share one look. The path is the home scene, a round ends in the arrival scene, and the album holds the stickers and the achievements.

## Alternatives considered

**Rounds without lives.** Rejected as the default: the games that held children in the audit (snake, Robo Path, Word Cascade, Shape Dash) all carry a little risk. A switch to turn lives off for the youngest stays possible without changing this decision.

**Keep hearts, per learner.** Rejected: a shared pool across games still needs refill rules and a shop link, and a child who runs out cannot play anything.

**Keep answer targets for levels.** Rejected: fifteen answers in one play is out of reach on the snake's board and lost on leaving; rounds give the level a unit the child sees.

**A story world, or a map per subject, as the journey.** Rejected for Phase 1.7: the story world needs chapters, story copy and voice, and the browsers that children use offer no dependable Estonian speech. Today's path covers the daily streak and the parent's homework, and the album covers collecting; a world can wrap them later.

**Remove the free stars outright.** Rejected by the operator: the portfolio needs a way to show the shop without hours of play.

## Consequences

**Positive.**

- Every play has a beginning, a goal and an end screen that shows what was earned and what comes next.
- Siblings on one device keep their own stars, stickers, records and themes.
- A level is a thing the child sees grow, round by round, and keeps.
- The meta-progression context (ADR-0001) gets its first real state: wallet, inventory, album and path per learner.

**Negative.**

- A persisted-store migration moves device state to one learner; other learners on the device start without stars or themes.
- Every game view changes how it reports failure, since a failure now costs a round life instead of a device heart.
- The PIN is a soft gate. A forgotten PIN is reset from the PIN screen, which clears the PIN and every learner's focus and never a learner's progress (operator, 2026-11-28).

**Irreversible once shipped.** Learners' stores carry the per-learner wallet and album; going back to device state would need another migration.

## References

- `docs/qa/2026-10-23-product-audit.md`: the audit.
- Phase 1.7 in `ROADMAP.md`.
- `src/stores/gameStore.ts`: device state today (hearts, stars, achievements, stats, owned themes).
- `src/engine/progression.ts`: today's answer targets.
- `src/learner/types.ts`: the learner profile this decision extends.
