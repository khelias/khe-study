# Haraka mälumäng (`picture_pairs`)

## Idea

Pairs hide under heaps of leaves, and a magpie that remembers what it saw is after the same pairs.

## The move

A tap uncovers a heap, a second tap another; a pair goes to whoever found it, who goes again. The magpie takes its turns in sight and sometimes swaps two heaps. The round is one board, won with at least as many pairs as the magpie. The learning is in the move: remembering where things are, and with the word variant reading the word to know which picture it goes with. The view and the duel rules are shared with Haraka summad (`memory_math`), so a change there changes both.

## Keep

- What the magpie turns over, the child sees: its turn is something to watch, not to wait out.
- A mismatch costs nothing and a tie counts as won.
- The first round needs no words: the magpie shows one pair, and a child who does not read can play pictures only.

## Ladder

| Level                      | New                                                                       | Kind   |
| -------------------------- | ------------------------------------------------------------------------- | ------ |
| 1                          | twelve heaps, a forgetful magpie that swaps two every fourth turn         | teach  |
| 4                          | swaps every third turn                                                    | harder |
| 5                          | sixteen heaps                                                             | harder |
| 7                          | swaps every second turn (the news does not say so)                        | harder |
| 12                         | twenty heaps                                                              | harder |
| 13                         | swaps after every turn                                                    | harder |
| 16                         | word variant in Estonian only: the word and the same word in English      | twist  |
| 2-3, 6, 8-11, 14-15, 17-20 | nothing told; the magpie's memory grows up to level 12, words grow longer | flat   |

## Measured against

- Ravensburger's Memory: it has a second person on the sofa. Ours gives a child alone a rival that errs, remembers and swaps.

## Seen

- Not seen yet with a child. Watch whether it looks at the magpie's turns, and whether it follows the two heaps when they are swapped.
- 2026-12-26, script: every board is the same green field with the same heaps, and a second round brings only other pictures.
- 2026-12-26, script: each turn of the magpie is about five seconds of watching.
- 2026-12-26, the operator: agreed with a script review's verdict to keep the game.

## Tried

- Until 2026-12-24 plain memory cards, turned over alone. Dropped: nobody to win against and no reason to watch.
- 2026-12-27, the operator called the animals' movement simple and clumsy: the magpie glided stiffly. It now beats its wings on the way. Real recordings for the turned pictures' calls were tried and dropped the same day: harsh, with noise behind them.

## Next

1. Two children take turns against each other on one screen, the magpie staying out or joining as a third. Why: the one thing the boxed game does better. Worked, if two children sit down to it together and ask for another board.
2. A new place every few levels (night, snow, water), with something of its own under the heaps. Why: from level 8 to 11 nothing is told to be new, and every board looks alike. Worked, if a child remarks on the place or plays on to see the next.
3. The round's end tells a pictures-only player only the news of pictures, also when that variant was dealt and not chosen. Why: `GameResultScreen.tsx` looks at the chosen variant, so a non-reader can be promised English words. Worked, if the end screen at level 15 names no words.
