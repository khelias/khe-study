# Sõnakosk (`word_cascade`)

## Idea

Letters fall on leaves from the oak, and the child runs a squirrel under them to catch a word in its order.

## The move

The finger (or mouse, or arrow keys) leads the squirrel. Spelling is in the move: which way to run depends on knowing the next letter, and dodging the rest is the skill. A round is five words. The long-words card (`word_cascade_long`, Pikad sõnad) is the same game with words of 8 to 11 letters, some already in place, fewer as the level rises.

## Keep

- Only a wrong letter costs a life. A missed right leaf comes again, and waiting is free.
- After a wrong catch the whole word shows, so the mistake teaches.
- Nothing is caught before the child has moved the squirrel, so a round never wins or loses by itself.
- A letter still to be caught must look empty.
- An arrow key held while another window is taken leads no further: the round waits.

## Ladder

| Level                     | New                                                         | Kind         |
| ------------------------- | ----------------------------------------------------------- | ------------ |
| 1                         | three letters (the last two words have four), word in sight | teach        |
| 2                         | four letters                                                | harder       |
| 3                         | wind                                                        | twist        |
| 4                         | word seen only at the start                                 | new thinking |
| 5                         | look-alike letters, five letters                            | harder       |
| 7                         | picture only                                                | new thinking |
| 8, 9                      | prickly chestnuts, then a magpie that steals leaves         | twist        |
| 11                        | every other word from its end                               | new thinking |
| 13                        | number of letters hidden                                    | new thinking |
| 15, 17                    | storm, spinning leaves                                      | twist        |
| 19                        | more chestnuts and magpie                                   | harder       |
| 6, 10, 12, 14, 16, 18, 20 | nothing new, at most a longer word                          | flat         |

Played without an end, one word follows another at the level the child's catches have brought it to.

## Measured against

- ZType: it has speed, score and a boss. Ours suits small hands and is in Estonian.

## Seen

- 2026-12-25, the operator: the first letter looked already caught, so it was not clear it had to be caught. Mended.
- 2026-12-26, script: the one game of skill among the word games (run, dodge, wait). A player without faults needs about 100 seconds for five words at level 8, mostly waiting for the right leaf.
- 2026-12-26, script: on a phone the first prompt takes four lines and lay over the word's empty letters. Mended: the word starts lower there.
- Not seen yet: whether a child waits and dodges, or runs under every leaf.

## Tried

- Until 2026-12-24 columns of letters tapped as they went by. Replaced by the catching squirrel.
- 2026-12-27, the operator called the animals' movement simple and clumsy: the squirrel with the basket slid on a two-step run. Its feet now follow the finger's way.
- 2026-12-27: played without an end (`?endless`, from the menu or a round's end), each task as hard as the answers so far make it. The operator tried the draft and had it put live. Worked, if a child starts a second one by itself.
- 2026-12-27, script: without an end a word takes about 18 seconds, so eight right take over two minutes; step 1 under Next would shorten it.

## Next

1. After a right catch with no fault in the word, send the next needed leaf sooner. Why: a quick child waits as long as a slow one, up to two wrong leaves each time. Worked, if a child leans after the next leaf straight away instead of standing under the crown.
2. Count clean words in a row where the child can see it, and keep the best. Why: there is nothing to beat in a second round. Worked, if a child says the number or starts again to pass it.
