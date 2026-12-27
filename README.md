# khe-study

[![CI](https://github.com/khelias/khe-study/actions/workflows/ci.yml/badge.svg)](https://github.com/khelias/khe-study/actions/workflows/ci.yml)
[![CodeQL](https://github.com/khelias/khe-study/actions/workflows/codeql.yml/badge.svg)](https://github.com/khelias/khe-study/actions/workflows/codeql.yml)
[![Deploy](https://github.com/khelias/khe-study/actions/workflows/deploy.yml/badge.svg)](https://github.com/khelias/khe-study/actions/workflows/deploy.yml)

**Lallipall**: small learning games for the Estonian curriculum, reading,
math, logic and memory, in Estonian and English, for children practising at
home. Live at [games.khe.ee/study/](https://games.khe.ee/study/).

[![Lallipall at games.khe.ee/study: a child's camp by a river with Lallipall, a laughing ball, and animals round the fire, and under it the two next games by name and a third to pick](docs/screenshot.png)](https://games.khe.ee/study/)

## How it works

The idea behind it is that one engine can serve both a 7-year-old practising
multiplication and an adult practising Estonian river names: one codebase,
one learner model, two UX registers. Today it is the children's catalogue;
a backend, the adult register and the remaining bounded-context moves are
next ([ROADMAP.md](ROADMAP.md)).

- **Difficulty adapts on two axes.** Each game mechanic has its own level,
  and each skill has its own mastery, so a learner can be on a hard level of
  a simple mechanic and still get the facts they keep missing. For closed
  sets like the multiplication table, practice leans towards the weakest
  facts and keeps revisiting the known ones.
- **Games are played in rounds** of a few tasks with lives of their own;
  a wrong answer costs a life and the next round starts full. A round that
  reaches its goal gives stars, and enough of them raise the level. **Levels are earned, never bought.** Stars buy background themes
  and hints. Achievements are cosmetic.
- **Three games at a time** wait on the home page, picked from what a learner
  finds hardest or from what a parent chose, and from the second time on the
  third is the child's own pick. When they are done the child picks
  a thing for its camp, animals move in, and a full camp sends the raft down
  the river to the next place.
- **Several learners share one device**, each with their own progress,
  stars, themes and achievements.
- **It looks like one place.** The scenes and things are drawn in Blender and
  moved by the browser; a 3D engine is loaded only for the star game's sky and for Lallipall, which is played in live 3D
  ([ADR 0008](docs/decisions/0008-lit-world-in-pictures.md),
  [ADR 0009](docs/decisions/0009-nupukas-one-lit-shell.md)).
- Everything is stored in the browser. Nothing syncs across devices yet.

The numbers behind these rules live in `src/engine/` (`progression.ts`,
`factDrill.ts`); the games themselves are registered
in `src/games/registrations.ts`.

## Run it

Needs Node.js (the version in `.nvmrc`) and npm.

```bash
git clone https://github.com/khelias/khe-study.git
cd khe-study
npm install
npm run dev       # http://localhost:5173/study/
npm run test:run
```

Every other command and the quality gate CI enforces are in
[AGENTS.md](AGENTS.md).

## Where it runs

Every push to `main` builds the static site on GitHub and commits it to the
branch `site`, which the homelab fetches every two minutes and
[khe-homelab](https://github.com/khelias/khe-homelab)'s nginx serves. There is
no server component yet.

## More

- [ARCHITECTURE.md](ARCHITECTURE.md) - current code structure
- [docs/decisions/](docs/decisions/) - architecture decisions: bounded
  contexts, the learner profile, rounds, the lit world
- [ROADMAP.md](ROADMAP.md) - phases, non-goals, open decisions
- [docs/shared-components.md](docs/shared-components.md) - the classes the
  app's own screens are built from
- [src/i18n/README.md](src/i18n/README.md) - the translation system
- [AGENTS.md](AGENTS.md) - commands, layout and rules for working on the code

## Licence

All rights reserved since 27 December 2026: the source is here to be read, not
to be copied or sold ([LICENSE](LICENSE)). Earlier versions stay under MIT, but
for Lallipall's voice and the likeness of him and his friends. The small pictures are Microsoft's Fluent
Emoji (MIT), the fonts Andika and Lilita One (OFL); their texts and the animal
voices' licences are in [public/licenses/](public/licenses/).
