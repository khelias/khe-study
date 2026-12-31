# Architecture Decision Records

This directory holds ADRs for the platform. An ADR captures an architecturally significant decision, the context that led to it, the alternatives considered, and the consequences accepted. ADRs are append-only: a decision is never edited to say the opposite; a new ADR supersedes an old one.

## Format

Lightweight Michael Nygard style. Every ADR has:

1. **Heading and status**: the file starts with the heading and a status bullet, the date being the date of the decision:

   ```
   # ADR-0004: Title

   - **Status:** Proposed (2026-10-02)
   ```

   Status words: Proposed, Accepted, Superseded, Deprecated. `Supersedes`, `Superseded by` and `Related` follow as bullets in the same block.

2. **Context**: the forces at play, described factually.
3. **Decision**: the choice made, stated in one or two sentences plus specifics.
4. **Alternatives considered**: the options rejected, each with a reason.
5. **Consequences**: what becomes easier, what becomes harder, what becomes irreversible.
6. **References**: files, commits, previous ADRs.

## Index

| #                                               | Title                                                             | Status     |
| ----------------------------------------------- | ----------------------------------------------------------------- | ---------- |
| [0001](0001-bounded-contexts.md)                | Platform organized as five bounded contexts                       | Accepted   |
| [0002](0002-learner-profile.md)                 | Learner identity separates from difficulty tier                   | Accepted   |
| [0003](0003-codeql-insecure-randomness.md)      | CodeQL excludes js/insecure-randomness repo-wide                  | Accepted   |
| [0004](0004-dark-theme-and-light-stage.md)      | Dark theme with the shared toggle, play areas on a light stage    | Superseded |
| [0005](0005-rounds-and-progress-per-learner.md) | Play in rounds; progress, rewards and lives belong to the learner | Accepted   |
| [0006](0006-backend-in-typescript-on-node.md)   | The Phase 2 backend is TypeScript on Node                         | Accepted   |
| [0007](0007-immersive-play-area-and-webgl.md)   | An immersive play area, and WebGL in a lazy chunk                 | Accepted   |
| [0008](0008-lit-world-in-pictures.md)           | The lit world is Blender pictures the browser moves               | Accepted   |
| [0009](0009-nupukas-one-lit-shell.md)           | The app has a look of its own, light, in the lit world            | Accepted   |
| [0010](0010-what-is-played.md)                  | What is played is told one nameless line a round, on consent      | Accepted   |

## Adding a new ADR

1. Number sequentially, zero-padded to four digits.
2. Kebab-case the title: `NNNN-short-title.md`.
3. Never renumber. If an ADR turns out wrong, write a new one that supersedes it and update both statuses.
4. Update the index above in the same commit.
