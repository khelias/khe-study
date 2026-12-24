/**
 * The word problems of Laevade uputamine. `{a}`, `{b}`, `{c}` and `{d}` are numbers of two or more
 * (`src/games/battlelearn/questions.ts` deals them), so the counted word stands in the partitive.
 * At most 80 letters, or a small phone does not show the whole question.
 */

/** What is done with the numbers, in the order they stand in the name. */
export type StoryOp =
  | 'a+b'
  | 'a-b'
  | 'a+b+c'
  | 'a+b-c'
  | 'a-b-c'
  | 'a-b+c'
  | 'a+(a+b)'
  | 'a*b'
  | 'a/b'
  | 'a*b+c'
  | 'a*b-c'
  | 'c-a*b'
  | 'b+a*b'
  | 'a/b-c'
  | 'a*b+c*d';

/** What a story asks of the child: a kind of question each (`packs/math/battlelearn.ts`). */
export type StoryKind =
  | 'one_step'
  /** Comparing, and what was before or is missing. */
  | 'one_step_harder'
  | 'two_steps'
  | 'times'
  | 'share'
  | 'two_steps_times';

export interface ShipStoryItem {
  kind: 'story';
  id: string;
  asks: StoryKind;
  op: StoryOp;
  text: { et: string; en: string };
}

const story =
  (asks: StoryKind) =>
  (id: string, op: StoryOp, et: string, en: string): ShipStoryItem => ({
    kind: 'story',
    id,
    asks,
    op,
    text: { et, en },
  });

const oneStep = story('one_step');
const harder = story('one_step_harder');
const twoSteps = story('two_steps');
const times = story('times');
const share = story('share');
const twoStepsTimes = story('two_steps_times');

const ONE_STEP: readonly ShipStoryItem[] = [
  oneStep(
    'cones_brought',
    'a+b',
    'Siilil on {a} käbi. Orav toob {b} juurde. Mitu käbi on siilil nüüd?',
    'The hedgehog has {a} cones. The squirrel brings {b} more. How many now?',
  ),
  oneStep(
    'ships_come',
    'a+b',
    'Järvel on {a} laeva. Tuleb veel {b}. Mitu laeva on järvel?',
    'There are {a} ships on the lake. {b} more come. How many ships are there?',
  ),
  oneStep(
    'frogs_two_places',
    'a+b',
    'Kivil on {a} konna ja vees {b}. Mitu konna on kokku?',
    '{a} frogs are on a stone and {b} in the water. How many frogs in all?',
  ),
  oneStep(
    'berries_eaten',
    'a+b',
    'Jänes sõi {a} marja ja rebane {b}. Mitu marja nad kokku sõid?',
    'The rabbit ate {a} berries and the fox {b}. How many did they eat?',
  ),
  oneStep(
    'cones_lost',
    'a-b',
    'Oraval oli {a} käbi. {b} kukkus vette. Mitu käbi jäi alles?',
    'The squirrel had {a} cones. {b} fell in the water. How many are left?',
  ),
  oneStep(
    'ships_home',
    'a-b',
    'Järvel oli {a} laeva. {b} sõitis koju. Mitu laeva jäi järvele?',
    'There were {a} ships on the lake. {b} sailed home. How many stayed?',
  ),
  oneStep(
    'birds_fly',
    'a-b',
    'Mastil istus {a} lindu. {b} lendas ära. Mitu lindu jäi mastile?',
    '{a} birds sat on the mast. {b} flew away. How many stayed?',
  ),
  oneStep(
    'fish_eaten',
    'a-b',
    'Karul oli {a} kala. {b} sõi ta ära. Mitu kala jäi alles?',
    'The bear had {a} fish and ate {b} of them. How many are left?',
  ),
  harder(
    'apples_more',
    'a-b',
    'Rebasel on {a} õuna, siilil {b}. Mitu õuna on rebasel rohkem?',
    'The fox has {a} apples, the hedgehog {b}. How many more has the fox?',
  ),
  harder(
    'fish_fewer',
    'a-b',
    'Karu püüdis {a} kala, kobras {b}. Mitu kala püüdis kobras vähem?',
    'The bear caught {a} fish, the beaver {b}. How many fewer has the beaver?',
  ),
  harder(
    'seats_left',
    'a-b',
    'Laeva mahub {a} looma. {b} on juba peal. Mitu looma mahub veel?',
    'A ship takes {a} animals. {b} are on board. How many more can come?',
  ),
  harder(
    'cones_missing',
    'a-b',
    'Orav vajab {a} käbi. Tal on {b}. Mitu käbi on puudu?',
    'The squirrel needs {a} cones and has {b}. How many are missing?',
  ),
  harder(
    'berries_before',
    'a+b',
    'Harakas viis ära {a} marja, alles jäi {b}. Mitu marja enne oli?',
    'The magpie took {a} berries and {b} are left. How many were there before?',
  ),
];

const TWO_STEPS: readonly ShipStoryItem[] = [
  twoSteps(
    'boxes_three_ships',
    'a+b+c',
    'Esimeses laevas on {a} kasti, teises {b} ja kolmandas {c}. Mitu kasti on kokku?',
    'Three ships carry {a}, {b} and {c} boxes. How many boxes in all?',
  ),
  twoSteps(
    'guests_three_days',
    'a+b+c',
    'Reedel käis saarel {a} külalist, laupäeval {b}, pühapäeval {c}. Mitu kokku?',
    'The island had {a} guests on Friday, {b} on Saturday, {c} on Sunday. How many?',
  ),
  twoSteps(
    'harbour_come_go',
    'a+b-c',
    'Sadamas oli {a} laeva. {b} tuli juurde ja {c} läks ära. Mitu laeva on nüüd?',
    'The harbour had {a} ships. {b} came and {c} left. How many now?',
  ),
  twoSteps(
    'nuts_and_magpie',
    'a+b-c',
    'Orav leidis {a} pähklit ja siil {b}. Harakas viis {c}. Mitu jäi alles?',
    'The squirrel found {a} nuts, the hedgehog {b}. The magpie took {c}. How many left?',
  ),
  twoSteps(
    'ducks_and_swans',
    'a+b-c',
    'Järvel on {a} parti ja {b} luike. {c} lindu lendab ära. Mitu lindu jääb?',
    'There are {a} ducks and {b} swans. {c} birds fly away. How many birds stay?',
  ),
  twoSteps(
    'passengers_off',
    'a-b-c',
    'Laeval oli {a} reisijat. Saarel läks maha {b}, sadamas {c}. Mitu jäi peale?',
    'A ship had {a} passengers. {b} got off, then {c} more. How many stayed on?',
  ),
  twoSteps(
    'logs_missing',
    'a-b-c',
    'Kobras vajab {a} palki. Ta tõi {b} ja siis veel {c}. Mitu palki on puudu?',
    'The beaver needs {a} logs. It brought {b} and then {c}. How many are missing?',
  ),
  twoSteps(
    'fish_in_boat',
    'a-b+c',
    'Paadis oli {a} kala. {b} hüppas vette, {c} püüti juurde. Mitu kala on nüüd?',
    'A boat had {a} fish. {b} jumped out and {c} more were caught. How many now?',
  ),
  twoSteps(
    'berries_both',
    'a+(a+b)',
    'Rebasel on {a} marja, jänesel {b} marja rohkem. Mitu marja on neil kokku?',
    'The fox has {a} berries, the rabbit {b} more than that. How many together?',
  ),
];

const TIMES: readonly ShipStoryItem[] = [
  times(
    'sails',
    'a*b',
    'Igal laeval on {b} purje. Mitu purje on {a} laeval?',
    'Each ship has {b} sails. How many sails do {a} ships have?',
  ),
  times(
    'boat_seats',
    'a*b',
    'Ühte paati mahub {b} looma. Mitu looma mahub {a} paati?',
    'One boat takes {b} animals. How many animals do {a} boats take?',
  ),
  times(
    'apple_baskets',
    'a*b',
    'Siilil on {a} korvi, igas {b} õuna. Mitu õuna on kokku?',
    'The hedgehog has {a} baskets of {b} apples. How many apples in all?',
  ),
  times(
    'eggs_in_nests',
    'a*b',
    'Igas pesas on {b} muna. Mitu muna on {a} pesas?',
    'There are {b} eggs in each nest. How many eggs are in {a} nests?',
  ),
  times(
    'bear_trips',
    'a*b',
    'Karu sõidab {a} korda üle järve, iga kord {b} kastiga. Mitu kasti ta viib?',
    'The bear crosses the lake {a} times with {b} boxes each. How many boxes?',
  ),
  times(
    'tickets',
    'a*b',
    'Üks laevapilet maksab {b} eurot. Mitu eurot maksab {a} piletit?',
    'One ship ticket costs {b} euros. How many euros do {a} tickets cost?',
  ),
];

const SHARES: readonly ShipStoryItem[] = [
  share(
    'cones_shared',
    'a/b',
    '{b} oravat jagab {a} käbi võrdselt. Mitu käbi saab iga orav?',
    '{b} squirrels share {a} cones equally. How many does each get?',
  ),
  share(
    'boats_needed',
    'a/b',
    '{a} looma sõidab paatidega, igas paadis {b}. Mitu paati on vaja?',
    '{a} animals go by boat, {b} in each. How many boats do they need?',
  ),
  share(
    'baskets_needed',
    'a/b',
    'Siil paneb {a} õuna korvidesse, igasse {b}. Mitu korvi on vaja?',
    'The hedgehog puts {a} apples in baskets, {b} in each. How many baskets?',
  ),
  share(
    'sails_each',
    'a/b',
    '{b} ühesugusel laeval on kokku {a} purje. Mitu purje on ühel laeval?',
    '{b} ships of one kind have {a} sails in all. How many has each ship?',
  ),
  share(
    'rope_cut',
    'a/b',
    'Kapten lõikab {a} meetrit köit {b} võrdseks jupiks. Mitu meetrit on üks jupp?',
    'The captain cuts {a} metres of rope into {b} equal bits. How long is one?',
  ),
  share(
    'ticket_price',
    'a/b',
    '{b} piletit maksab kokku {a} eurot. Mitu eurot maksab üks pilet?',
    '{b} tickets cost {a} euros together. How many euros is one ticket?',
  ),
];

const TWO_STEPS_TIMES: readonly ShipStoryItem[] = [
  twoStepsTimes(
    'sailors_ashore',
    'a*b+c',
    'Sadamas on {a} laeva, igal {b} meremeest. Kaldal on {c}. Mitu on kokku?',
    '{a} ships have {b} sailors each and {c} are ashore. How many sailors in all?',
  ),
  twoStepsTimes(
    'nuts_eaten',
    'a*b-c',
    'Oraval on {a} korvi, igas {b} pähklit. Ta sööb ära {c}. Mitu pähklit jääb?',
    'The squirrel has {a} baskets of {b} nuts and eats {c}. How many nuts are left?',
  ),
  twoStepsTimes(
    'ticket_change',
    'c-a*b',
    'Pilet maksab {b} eurot. Siil ostab {a} ja annab {c} eurot. Mitu saab ta tagasi?',
    'A ticket is {b} euros. The hedgehog buys {a} and pays {c}. How much is the change?',
  ),
  twoStepsTimes(
    'fish_times_more',
    'b+a*b',
    'Karul on {b} kala, rebasel {a} korda rohkem. Mitu kala on neil kokku?',
    'The bear has {b} fish, the fox {a} times as many. How many together?',
  ),
  twoStepsTimes(
    'shared_and_eaten',
    'a/b-c',
    '{b} oravat jagab {a} käbi võrdselt. Üks sööb omast {c}. Mitu talle jääb?',
    '{b} squirrels share {a} cones equally. One eats {c} of its own. How many has it?',
  ),
  twoStepsTimes(
    'big_and_small_boats',
    'a*b+c*d',
    'Suures paadis on {b} kohta, väikeses {d}. Mitu kohta on {a} suures ja {c} väikeses?',
    'A big boat has {b} seats, a small one {d}. How many in {a} big and {c} small ones?',
  ),
];

export const SHIP_STORIES: readonly ShipStoryItem[] = [
  ...ONE_STEP,
  ...TWO_STEPS,
  ...TIMES,
  ...SHARES,
  ...TWO_STEPS_TIMES,
];
