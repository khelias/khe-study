# ADR-0010: What is played is told one nameless line a round, on a parent's consent

- **Status:** Accepted (2026-12-30)
- **Supersedes:** none
- **Superseded by:** none
- **Related:** [ADR-0005](0005-rounds-and-progress-per-learner.md), [estate ADR-061](https://github.com/khelias/khe-architecture/blob/main/decisions/061-one-statistics-tool-counts-every-public-site-at-the-edge.md)

## Context

The server saw page opens only and could not tell games apart: it is one page,
and its worker saves every game's files. Nobody knew which games are played,
for how long, or where children give up.

A line sent by the page's script is "gaining access" to the device under Article
5(3) of the ePrivacy Directive, nameless or not (EDPB Guidelines 2/2023, points
12, 33 and 53), so it needs consent. The Estonian Electronic Communications Act
has no provision of its own for this (read in its wording in force from
2026-12-14). For a child under 13 the consent is a legal representative's
(Personal Data Protection Act § 8).

## Decision

1. The parent's page has a switch, off at first, on lallipall.ee only. Turning it
   on shows what is sent and asks the parent to say they are one; off is at once.
2. While it is on, each round is one empty `POST` to
   `/played/<game>/<level or track>/<minutes>/<end>` on our own server
   (`src/engine/played.ts`). `end` is `reached`, `lost`, `left`, `looked` or
   `resumed`. No name, age, answers, learner or device id. The level is 0 for
   an endless game and one without levels, whose stored level would tell the
   child's school stage.
3. The consent is this device's: no copied or moved save carries it, and
   deleting the results takes it away. Taken back in one tab, it is back in
   every open one.
4. The server logs those four fields alone and keeps them 30 days
   (khe-homelab `services/apps/games/nginx.conf`); a Grafana page reads them.

## Alternatives considered

- **Counting without asking:** not allowed, as above.
- **Umami or GoatCounter:** a public service, a database and a backup for four
  fields.
- **A harder gate than a button:** a button is a soft gate that a child can
  press. The app has no accounts to ask a parent through, and the line says
  nothing of who played.

## Consequences

- Few parents may turn it on; after a month the numbers are looked at, and the
  sending goes if they say nothing.
- No returning child and no answers. A tab closed in mid-round sends nothing, an
  idle open game counts as played, the two-player mode is not counted and anyone
  can post a false line. A board of Haraka mälumäng or summad counts as left
  even when only the magpie's opening show was watched. A round left while the
  switch is off and taken up once it is on sends `resumed` alone, which takes
  one off that game's rounds.
- The lines sit in the same log as the server's visit lines, which hold
  addresses, so on a quiet hour the time alone can tell whose round a line was.
