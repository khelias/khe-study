# Haraka summad (`memory_math`)

## Idea

Sums and their answers lie under leaf heaps, and a magpie is after the same pairs.

## The move

The child turns over two heaps. A sum and its answer make a pair and the child goes again; otherwise it is the magpie's turn, and what the magpie turns over the child sees too. Finding at least as many pairs as the magpie wins. The arithmetic is in the move: one has to work out 8 + 6 to know which heap to look for, and it pays to do it on the magpie's turn as well. A lost board costs a life and a new one is laid.

It shares its code, picker card and look with Haraka mälumäng (`src/games/magpieMemory/`); the levels are separate. A change there changes both.

## Keep

- The magpie is a real opponent: it remembers, errs, and swaps two heaps where the child can see.
- No two heaps fit the same way: every answer is on a board only once.
- A wrong pair costs nothing; only losing the board does.
- The magpie shows one pair before the first move, so the rule needs no reading.

## Ladder

| Level                         | New                                              | Kind         |
| ----------------------------- | ------------------------------------------------ | ------------ |
| 1                             | twelve heaps, answers to 7; swaps every 4th turn | teach        |
| 3                             | answers to 10                                    | harder       |
| 4                             | magpie swaps every third turn                    | harder       |
| 5                             | sixteen heaps, answers to 20                     | harder       |
| 7                             | swaps every other turn (no news shown)           | harder       |
| 9                             | over ten, and whole tens                         | harder       |
| 12                            | twenty heaps                                     | harder       |
| 13                            | times tables, swaps every turn                   | new thinking |
| 17                            | two sums with the same answer (3 × 4 and 2 × 6)  | new thinking |
| 2, 6, 8, 10, 11, 14-16, 18-20 | nothing new to see                               | flat         |

The magpie's memory also grows a little each level up to level 12.

## Measured against

- Todo Math's pairs: it rewards more. Ours has a rival, which gives a reason to watch.

## Seen

- 2026-12-26, script: to a child it looks like the same game as Haraka mälumäng, with signs where the animals were. A board has 6 to 10 sums and takes a minute or two. A simulated player who keeps two thirds of what it sees wins about four boards in ten at level 13.
- Not seen yet: watch whether the child works out a sum when the magpie turns it over, or only when it is their own turn.

## Tried

- Until 2026-12-24: a memory game of cards with nobody to play against. Dropped: there was nothing to win against and no reason to watch.
- 2026-12-24: when both of a pair are sums, the found pair is kept as its answer.
- 2026-12-27, the operator called the animals' movement simple and clumsy: the magpie glided stiffly and rattled. It now beats its wings on the way and has a real magpie's call.

## Next

1. Let something alive come out from under the heaps of a found pair, an animal with its own call, and go to whoever found it along with the answer. Why: picture pairs have living, singing animals, sums have only signs, so the same game feels like schoolwork. Worked, if a child looks at or names what came out and starts another board.
