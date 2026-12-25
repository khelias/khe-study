/**
 * Draft: what the forest book tells of each of the forty. Where an animal lives and what it eats comes from the
 * pack for its sixteen and stands here for the others; the names of the family and how it moves are here for all.
 * Every statement rests on a page of `sources`, or on the member's own source in `cast.ts`.
 */
import { ANIMAL_ITEMS } from '../../../curriculum/packs/nature/forest';
import { isAnimal, type ForestHome } from '../../../engine/ownForest';
import { drawnYoung } from './pictures';
import { hasVoice } from './calls';
import { member } from './cast';
import { trackOf } from './prints';

export interface Family {
  male?: string;
  female?: string;
  young: string;
  /** The word of its own for the young, as a child learns it. */
  word: string;
}

/** What one eats: something that grows or lives by a thing, or another animal. */
export type Food = string;

export interface Page {
  family?: Family;
  home: { says: string; at: readonly ForestHome[] };
  food: {
    says: string;
    cold?: string;
    spring?: string;
    eats: readonly Food[];
    coldEats?: readonly Food[];
  };
  /** How it goes, for one with tracks to follow. */
  moves?: string;
  fact: string;
  /** What it leaves behind besides its tracks. */
  sign?: string;
  riddle?: string;
  sources: readonly string[];
}

/** Male, female, young, and the word of its own for the young. */
type Names = readonly [male: string | null, female: string | null, young: string, word: string];
const FAMILIES: Readonly<Record<string, Names>> = {
  mouse: [null, null, 'hiirepoeg', 'poeg'],
  squirrel: [null, null, 'oravapoeg', 'poeg'],
  rabbit: [null, 'emajänes', 'jänesepoeg', 'poeg'],
  woodpecker: [null, null, 'rähnipoeg', 'poeg'],
  fox: ['isarebane', 'emarebane', 'rebasekutsikas', 'kutsikas'],
  beaver: [null, null, 'koprapoeg', 'poeg'],
  moose: ['põdrapull', 'põdralehm', 'põdravasikas', 'vasikas'],
  owl: [null, null, 'kakupoeg', 'poeg'],
  'flying-squirrel': [null, null, 'lendoravapoeg', 'poeg'],
  lynx: ['isailves', 'emailves', 'ilvesepoeg', 'poeg'],
  frog: [null, null, 'kulles', 'kulles'],
  hedgehog: [null, null, 'siilipoeg', 'poeg'],
  duck: ['isapart', 'emapart', 'pardipoeg', 'poeg'],
  bat: [null, null, 'nahkhiirepoeg', 'poeg'],
  bear: ['isakaru', 'emakaru', 'karupoeg', 'poeg'],
  wolf: ['isahunt', 'emahunt', 'hundikutsikas', 'kutsikas'],
  boar: ['kult', 'emis', 'põrsas', 'põrsas'],
  'roe-deer': ['sokk', 'kits', 'kitsetall', 'tall'],
  marten: [null, null, 'nugisepoeg', 'poeg'],
  tit: [null, null, 'tihasepoeg', 'poeg'],
  bullfinch: [null, null, 'leevikesepoeg', 'poeg'],
  badger: [null, null, 'mägrapoeg', 'poeg'],
  'raccoon-dog': [null, null, 'kährikukutsikas', 'kutsikas'],
  otter: [null, null, 'saarmapoeg', 'poeg'],
  stoat: [null, null, 'kärbipoeg', 'poeg'],
  mole: [null, null, 'mutipoeg', 'poeg'],
  'red-deer': ['hirvepull', 'hirvelehm', 'hirvevasikas', 'vasikas'],
  capercaillie: ['metsisekukk', 'metsisekana', 'metsisetibu', 'tibu'],
  raven: [null, null, 'rongapoeg', 'poeg'],
  jay: [null, null, 'pasknääripoeg', 'poeg'],
  crane: [null, null, 'kurepoeg', 'poeg'],
  cuckoo: ['isakägu', 'emakägu', 'käopoeg', 'poeg'],
  crossbill: [null, null, 'käbilinnupoeg', 'poeg'],
  hawk: [null, null, 'kullipoeg', 'poeg'],
  adder: ['isarästik', 'emarästik', 'rästikupoeg', 'poeg'],
  lizard: [null, null, 'sisalikupoeg', 'poeg'],
  ant: [null, 'emasipelgas', 'vastne', 'vastne'],
  ladybird: [null, null, 'vastne', 'vastne'],
  butterfly: [null, null, 'röövik', 'röövik'],
};

/** Pages for the family's names that no other source here has. */
const FAMILY_SOURCES: Readonly<Record<string, string>> = {
  mouse: 'https://bio.edu.ee/loomad/Imetajad/APOFLA2.htm',
  squirrel: 'https://bio.edu.ee/loomad/Imetajad/SCIVUL2.htm',
  rabbit: 'https://et.wikipedia.org/wiki/Valgejänes',
  woodpecker: 'https://bio.edu.ee/loomad/Linnud/DENMAJ2.htm',
  fox: 'https://et.wikipedia.org/wiki/Rebane',
  beaver:
    'https://arhiiv.ejs.ee/wp-content/uploads/2020/01/Abimaterjal-METSLOOMADE-AASTARING-teema-ja-töölehtede-kasutamiseks.pdf',
  moose: 'https://et.wikipedia.org/wiki/Põder',
  owl: 'https://bio.edu.ee/loomad/Linnud/STRALU2.htm',
  'flying-squirrel': 'https://bio.edu.ee/loomad/Imetajad/PTEVOL2.htm',
  lynx: 'https://et.wikipedia.org/wiki/Ilves',
  frog: 'https://et.wikipedia.org/wiki/Rohukonn',
  hedgehog: 'https://bio.edu.ee/loomad/Imetajad/ERIEUR2.htm',
  duck: 'https://arhiiv.ejs.ee/wp-content/uploads/2020/01/Abimaterjal-METSLOOMADE-AASTARING-teema-ja-töölehtede-kasutamiseks.pdf',
  bat: 'https://bio.edu.ee/loomad/Imetajad/NYCNOC2.htm',
  bear: 'https://arhiiv.ejs.ee/wp-content/uploads/2020/01/Abimaterjal-METSLOOMADE-AASTARING-teema-ja-töölehtede-kasutamiseks.pdf',
  wolf: 'https://et.wikipedia.org/wiki/Hunt',
  boar: 'https://et.wikipedia.org/wiki/Metssiga',
  'roe-deer':
    'https://arhiiv.ejs.ee/wp-content/uploads/2020/01/Abimaterjal-METSLOOMADE-AASTARING-teema-ja-töölehtede-kasutamiseks.pdf',
  marten: 'https://et.wikipedia.org/wiki/Metsnugis',
  tit: 'https://bio.edu.ee/loomad/Linnud/PARMAJ2.htm',
  bullfinch: 'https://bio.edu.ee/loomad/Linnud/PYRPYR2.htm',
  badger: 'https://bio.edu.ee/loomad/Imetajad/MELMEL2.htm',
  'raccoon-dog': 'https://et.wikipedia.org/wiki/Kährikkoer',
  otter: 'https://et.wikipedia.org/wiki/Saarmas',
  stoat: 'https://bio.edu.ee/loomad/Imetajad/MUSERM2.htm',
  mole: 'https://bio.edu.ee/loomad/Imetajad/TALEUR2.htm',
  'red-deer': 'https://bio.edu.ee/loomad/Imetajad/punahirv2.htm',
  capercaillie:
    'https://arhiiv.ejs.ee/wp-content/uploads/2020/01/Abimaterjal-METSLOOMADE-AASTARING-teema-ja-töölehtede-kasutamiseks.pdf',
  raven: 'https://et.wikipedia.org/wiki/Ronk',
  jay: 'https://bio.edu.ee/loomad/Linnud/GARGLA2.htm',
  crane: 'https://et.wikipedia.org/wiki/Sookurg',
  cuckoo: 'https://et.wikipedia.org/wiki/Kägu',
  crossbill: 'https://bio.edu.ee/loomad/Linnud/LOXCUR2.htm',
  hawk: 'https://bio.edu.ee/loomad/Linnud/ACCGEN2.htm',
  adder: 'https://et.wikipedia.org/wiki/Rästik',
  lizard: 'https://et.wikipedia.org/wiki/Arusisalik',
  ant: 'https://et.wikipedia.org/wiki/Sipelglased',
  ladybird: 'https://et.wikipedia.org/wiki/Seitsetäpp-lepatriinu',
  butterfly: 'https://et.wikipedia.org/wiki/Päevapaabusilm',
};

const MOVES: Readonly<Record<string, string>> = {
  wolf: 'Hundid astuvad sageli üksteise jälgedesse.',
  boar: 'Metssead liiguvad enamasti karjas.',
  'roe-deer': 'Talvel võivad metskitsed liikuda mitmekesi koos.',
  marten: 'Metsnugis hüppab ja jätab jäljed paarikaupa.',
  badger: 'Mägra jäljes on näha viis varvast.',
  'raccoon-dog': 'Kähriku jäljerida on korrapäratu.',
  otter: 'Sügavasse lumme jätab saarmas kehaga vao.',
  stoat: 'Kärp hüppab ja jätab jäljed paarikaupa.',
  'red-deer': 'Punahirved liiguvad sageli mitmekesi.',
  capercaillie: 'Metsise jälg on umbes kümme sentimeetrit pikk.',
  squirrel: 'Orav liigub maas ainult hüpates.',
  beaver: 'Kopra saba jätab lumele lohisemisjälje.',
  rabbit: 'Lumel ajab valgejänes tagakäpa varbad laiali.',
  fox: 'Rebase jäljerida on sirge.',
  bear: 'Karu astub maha kogu tallaga.',
  lynx: 'Ilvesepere astub sageli üksteise jälgedesse.',
  moose: 'Talvel võivad põdrad liikuda väikese rühmana.',
  hedgehog: 'Siili jäljel on pikkade küüniste märgid.',
  mouse: 'Hiire saba jätab jälgede vahele triibu.',
  duck: 'Pardi varvaste vahel on ujunahk.',
};

interface Living {
  home: string;
  at: readonly ForestHome[];
  food: string;
  cold?: string;
  eats: readonly Food[];
  coldEats?: readonly Food[];
  sources: readonly string[];
}
const OTHERS: Readonly<Record<string, Living>> = {
  wolf: {
    home: 'Hundi pojad sünnivad urus või tuulemurrus.',
    at: ['windthrow', 'mound', 'oldtree'],
    food: 'Hunt sööb metskitsi, metssigu ja põtru.',
    cold: 'Talvel sööb hunt metskitsi ja jäneseid.',
    eats: ['roe-deer', 'boar', 'moose', 'red-deer', 'rabbit', 'mouse', 'berries'],
    coldEats: ['roe-deer', 'boar', 'moose', 'red-deer', 'rabbit'],
    sources: [
      'https://bio.edu.ee/loomad/Imetajad/hunt2.htm',
      'https://et.wikipedia.org/wiki/Hunt',
      'https://arhiiv.ejs.ee/wp-content/uploads/2015/02/Ulukite_jaljevihik_2011.pdf',
      'https://keskkonnaamet.ee/sites/default/files/documents/2021-06/Jaljeaabits_2015.pdf',
    ],
  },
  boar: {
    home: 'Päeval puhkab metssiga tihedas kuusikus.',
    at: ['spruce', 'pond'],
    food: 'Metssiga tuhnib maa seest juuri ja putukaid.',
    cold: 'Talvel sööb metssiga palju tammetõrusid.',
    eats: ['meadow', 'mouse', 'frog', 'hazel'],
    coldEats: ['hazel', 'meadow'],
    sources: [
      'https://bio.edu.ee/loomad/Imetajad/metssiga2.htm',
      'https://et.wikipedia.org/wiki/Metssiga',
      'https://arhiiv.ejs.ee/wp-content/uploads/2015/02/Ulukite_jaljevihik_2011.pdf',
      'https://keskkonnaamet.ee/sites/default/files/documents/2021-06/Jaljeaabits_2015.pdf',
    ],
  },
  'roe-deer': {
    home: 'Metskitse talled peidavad end kõrges rohus.',
    at: ['meadow', 'berries'],
    food: 'Suvel sööb metskits rohtu.',
    cold: 'Talvel sööb metskits mustikavarsi ja noori oksi.',
    eats: ['meadow', 'berries'],
    coldEats: ['berries', 'aspens', 'birches', 'hazel'],
    sources: [
      'https://bio.edu.ee/loomad/Imetajad/metskits2.htm',
      'https://arhiiv.ejs.ee/wp-content/uploads/2020/01/Abimaterjal-METSLOOMADE-AASTARING-teema-ja-töölehtede-kasutamiseks.pdf',
      'https://arhiiv.ejs.ee/wp-content/uploads/2015/02/Ulukite_jaljevihik_2011.pdf',
      'https://keskkonnaamet.ee/sites/default/files/documents/2021-06/Jaljeaabits_2015.pdf',
    ],
  },
  marten: {
    home: 'Metsnugis poeb peitu vana puu õõnsusse.',
    at: ['hollow', 'oldtree', 'windthrow'],
    food: 'Metsnugis püüab hiiri ja oravaid.',
    eats: ['mouse', 'squirrel', 'rabbit', 'berries', 'capercaillie', 'frog'],
    sources: [
      'https://et.wikipedia.org/wiki/Metsnugis',
      'https://arhiiv.ejs.ee/wp-content/uploads/2015/02/Ulukite_jaljevihik_2011.pdf',
      'https://keskkonnaamet.ee/sites/default/files/documents/2021-06/Jaljeaabits_2015.pdf',
    ],
  },
  tit: {
    home: 'Rasvatihane teeb pesa puuõõnsusse.',
    at: ['hollow', 'oldtree', 'aspens', 'birches'],
    food: 'Suvel sööb rasvatihane putukaid.',
    cold: 'Talvel sööb rasvatihane seemneid ja marju.',
    eats: ['oldtree', 'meadow'],
    coldEats: ['berries'],
    sources: [
      'https://bio.edu.ee/loomad/Linnud/PARMAJ2.htm',
      'https://et.wikipedia.org/wiki/Rasvatihane',
    ],
  },
  bullfinch: {
    home: 'Leevike ehitab pesa madala kuuse otsa.',
    at: ['spruce'],
    food: 'Leevike sööb seemneid ja puude pungi.',
    eats: ['spruce', 'birches', 'aspens', 'berries', 'meadow'],
    sources: [
      'https://bio.edu.ee/loomad/Linnud/PYRPYR2.htm',
      'https://et.wikipedia.org/wiki/Leevike',
    ],
  },
  badger: {
    home: 'Mäger elab suures urus, mille ta ise kaevab.',
    at: ['mound'],
    food: 'Mäger sööb vihmausse, marju ja konni.',
    eats: ['meadow', 'berries', 'snail', 'frog', 'hazel', 'mouse', 'lizard'],
    sources: [
      'https://et.wikipedia.org/wiki/Mäger',
      'https://bio.edu.ee/loomad/Imetajad/MELMEL2.htm',
      'https://arhiiv.ejs.ee/wp-content/uploads/2015/02/Ulukite_jaljevihik_2011.pdf',
      'https://keskkonnaamet.ee/sites/default/files/documents/2021-06/Jaljeaabits_2015.pdf',
    ],
  },
  'raccoon-dog': {
    home: 'Kährik kolib sageli mägra tühja urgu.',
    at: ['mound', 'oldtree', 'pond'],
    food: 'Kährik sööb hiiri, konni ja marju.',
    eats: ['mouse', 'frog', 'berries', 'meadow', 'snail', 'lizard', 'adder'],
    sources: [
      'https://et.wikipedia.org/wiki/Kährikkoer',
      'https://bio.edu.ee/loomad/Imetajad/k2hrik2.htm',
      'https://arhiiv.ejs.ee/wp-content/uploads/2015/02/Ulukite_jaljevihik_2011.pdf',
      'https://keskkonnaamet.ee/sites/default/files/documents/2021-06/Jaljeaabits_2015.pdf',
    ],
  },
  otter: {
    home: 'Saarma urg on vee ääres kaldas.',
    at: ['pond'],
    food: 'Saarmas püüab kalu ja konni.',
    cold: 'Talvel püüab saarmas kalu seal, kus vesi ei ole jäätunud.',
    eats: ['pond', 'frog', 'mouse', 'duck'],
    coldEats: ['pond', 'frog', 'mouse'],
    sources: [
      'https://bio.edu.ee/loomad/Imetajad/LUTLUT2.htm',
      'https://arhiiv.ejs.ee/wp-content/uploads/2015/02/Ulukite_jaljevihik_2011.pdf',
      'https://keskkonnaamet.ee/sites/default/files/documents/2021-06/Jaljeaabits_2015.pdf',
    ],
  },
  stoat: {
    home: 'Tormi ajal poeb kärp tuulemurdu peitu.',
    at: ['windthrow', 'mound', 'pond', 'meadow'],
    food: 'Kärp püüab hiiri ja teisi väikseid loomi.',
    eats: ['mouse', 'rabbit', 'frog', 'snail'],
    sources: [
      'https://bio.edu.ee/loomad/Imetajad/MUSERM2.htm',
      'https://et.wikipedia.org/wiki/Kärp',
      'https://arhiiv.ejs.ee/wp-content/uploads/2015/02/Ulukite_jaljevihik_2011.pdf',
      'https://keskkonnaamet.ee/sites/default/files/documents/2021-06/Jaljeaabits_2015.pdf',
    ],
  },
  mole: {
    home: 'Mutt elab maa all käikudes, mida ta ise kaevab.',
    at: ['mound', 'meadow'],
    food: 'Mutt sööb kõige rohkem vihmausse.',
    cold: 'Talvel sööb mutt sügisel kogutud vihmausse.',
    eats: ['mound', 'meadow', 'snail'],
    coldEats: ['mound'],
    sources: ['https://bio.edu.ee/loomad/Imetajad/TALEUR2.htm'],
  },
  'red-deer': {
    home: 'Punahirv leiab varju tihedas lehtmetsas.',
    at: ['aspens', 'birches', 'meadow', 'hazel'],
    food: 'Suvel sööb punahirv rohtu.',
    cold: 'Talvel sööb punahirv puude oksi ja koort.',
    eats: ['meadow', 'berries'],
    coldEats: ['aspens', 'birches', 'hazel'],
    sources: [
      'https://bio.edu.ee/loomad/Imetajad/punahirv2.htm',
      'https://arhiiv.ejs.ee/wp-content/uploads/2015/02/Ulukite_jaljevihik_2011.pdf',
      'https://keskkonnaamet.ee/sites/default/files/documents/2021-06/Jaljeaabits_2015.pdf',
    ],
  },
  capercaillie: {
    home: 'Metsise pesa on maas mustikapuhmaste vahel.',
    at: ['berries', 'oldtree'],
    food: 'Suvel sööb metsis mustikaid ja noori lehti.',
    cold: 'Talvel sööb metsis peamiselt männiokkaid.',
    eats: ['berries', 'aspens', 'meadow'],
    coldEats: ['berries', 'birches', 'aspens'],
    sources: [
      'https://bio.edu.ee/loomad/Linnud/TETURO2.htm',
      'https://et.wikipedia.org/wiki/Metsis',
      'https://arhiiv.ejs.ee/wp-content/uploads/2020/01/Abimaterjal-METSLOOMADE-AASTARING-teema-ja-töölehtede-kasutamiseks.pdf',
      'https://arhiiv.ejs.ee/wp-content/uploads/2015/02/Ulukite_jaljevihik_2011.pdf',
    ],
  },
  raven: {
    home: 'Ronk teeb pesa okasmetsa, kõrgele puu otsa.',
    at: ['spruce'],
    food: 'Ronk sööb peaaegu kõike, ka hiiri ja putukaid.',
    eats: ['mouse', 'meadow'],
    sources: ['https://bio.edu.ee/loomad/Linnud/CORRAX2.htm', 'https://et.wikipedia.org/wiki/Ronk'],
  },
  jay: {
    home: 'Pasknäär teeb pesa kuuse otsa.',
    at: ['spruce'],
    food: 'Suvel sööb pasknäär peamiselt putukaid.',
    cold: 'Talvel kaevab pasknäär peidetud tõrud lume alt välja.',
    eats: ['meadow', 'berries', 'mouse', 'lizard', 'frog'],
    coldEats: ['berries'],
    sources: ['https://bio.edu.ee/loomad/Linnud/GARGLA2.htm'],
  },
  crane: {
    home: 'Sookurg teeb pesa sohu või järve äärde.',
    at: ['pond', 'meadow'],
    food: 'Sookurg sööb marju, seemneid ja konni.',
    eats: ['meadow', 'berries', 'frog', 'mouse', 'snail', 'adder'],
    sources: [
      'https://bio.edu.ee/loomad/Linnud/GRUGRU2.htm',
      'https://et.wikipedia.org/wiki/Sookurg',
    ],
  },
  cuckoo: {
    home: 'Kägu elab vee ääres tihnikus.',
    at: ['pond'],
    food: 'Kägu sööb karvaseid liblikaröövikuid.',
    eats: ['butterfly', 'berries'],
    sources: ['https://bio.edu.ee/loomad/Linnud/CUCCAN2.htm', 'https://et.wikipedia.org/wiki/Kägu'],
  },
  crossbill: {
    home: 'Käbilind teeb pesa kuuse otsa.',
    at: ['spruce'],
    food: 'Käbilind sööb kuusekäbide seemneid.',
    eats: ['spruce'],
    sources: [
      'https://bio.edu.ee/loomad/Linnud/LOXCUR2.htm',
      'https://et.wikipedia.org/wiki/Kuuse-käbilind',
    ],
  },
  hawk: {
    home: 'Kanakull ehitab pesa enamasti kuuse otsa.',
    at: ['spruce', 'birches', 'aspens'],
    food: 'Kanakull püüab linde ja vahel ka oravaid.',
    eats: ['capercaillie', 'duck', 'woodpecker', 'squirrel', 'rabbit'],
    sources: [
      'https://hirundo.eoy.ee/files/Hirundo_2024_1_Vali.pdf',
      'https://bio.edu.ee/loomad/Linnud/ACCGEN2.htm',
      'https://et.wikipedia.org/wiki/Kanakull',
    ],
  },
  adder: {
    home: 'Rästik poeb peitu pehkinud kännu sisse.',
    at: ['stump', 'mound', 'stones', 'hazel', 'pond'],
    food: 'Rästik püüab hiiri ja konni.',
    eats: ['mouse', 'frog', 'lizard', 'meadow'],
    sources: ['https://et.wikipedia.org/wiki/Rästik'],
  },
  lizard: {
    home: 'Arusisalik poeb peitu kännu koore alla.',
    at: ['stump', 'windthrow', 'oldtree', 'mound', 'pond'],
    food: 'Arusisalik püüab putukaid ja ämblikke.',
    eats: ['meadow', 'snail', 'oldtree'],
    sources: ['https://et.wikipedia.org/wiki/Arusisalik'],
  },
  ant: {
    home: 'Kuklased ehitavad okastest suure pesakuhila.',
    at: ['meadow', 'stump'],
    food: 'Kuklased püüavad putukaid ja joovad lehetäide magusat mahla.',
    eats: ['meadow'],
    sources: [
      'https://et.wikipedia.org/wiki/Metsakuklane',
      'https://et.wikipedia.org/wiki/Arukuklane',
      'https://adr-docs.karlerss.com/OnjWh0zQjFvh35jGzttoR46HBUFXgSbF/LISA%204.%20Kuklaste%20eksperthinnang_MV.pdf',
    ],
  },
  ladybird: {
    home: 'Lepatriinu magab talvel kivipraos või lehtede all.',
    at: ['meadow', 'leaves', 'stones'],
    food: 'Lepatriinu sööb lehetäisid.',
    eats: ['meadow'],
    sources: ['https://et.wikipedia.org/wiki/Seitsetäpp-lepatriinu'],
  },
  butterfly: {
    home: 'Päevapaabusilm lendab niidul ja metsa servas.',
    at: ['meadow', 'mound'],
    food: 'Päevapaabusilm joob õitest nektarit.',
    eats: ['meadow'],
    sources: [
      'https://et.wikipedia.org/wiki/Päevapaabusilm',
      'https://www.looduskalender.ee/vana/en/node/8012',
    ],
  },
};

/** What it eats in spring, where its sentence tells of another season. */
const SPRING: Readonly<Record<string, string | undefined>> = {
  bear: 'Kevadel sööb karu rohtu ja teisi rohelisi taimi.',
};

export function pageOf(id: string): Page {
  const names = FAMILIES[id];
  const family = names && {
    ...(names[0] && { male: names[0] }),
    ...(names[1] && { female: names[1] }),
    young: names[2],
    word: names[3],
  };
  const own = FAMILY_SOURCES[id];
  const { fact } = member(id);
  if (isAnimal(id)) {
    const { says, homes, food, riddle, signName, sources } = ANIMAL_ITEMS[id];
    return {
      family,
      home: { says: says.home.et, at: homes },
      food: {
        says: says.warm.et,
        cold: says.cold?.et,
        spring: SPRING[id],
        eats: food.warm,
        coldEats: food.cold,
      },
      moves: MOVES[id],
      fact,
      sign: signName?.et,
      riddle: riddle.et,
      sources: [...sources, ...(own ? [own] : [])],
    };
  }
  const { home, at, food, cold, eats, coldEats, sources } = OTHERS[id]!;
  return {
    family,
    home: { says: home, at },
    food: { says: food, cold, eats, coldEats },
    moves: MOVES[id],
    fact,
    sources: [...sources, ...(own ? [own] : [])],
  };
}

/** What a page can hold; each is won by a game. */
export const PARTS = ['family', 'track', 'voice', 'food', 'home', 'fact'] as const;
export type Part = (typeof PARTS)[number];

/** Whose track, or other sign, can be followed. */
export const hasTrail = (id: string): boolean => trackOf(id) !== undefined;

/** The parts of an animal's page, by what is known and drawn of it. */
export const partsOf = (id: string): readonly Part[] =>
  PARTS.filter((part) => {
    if (part === 'family') return drawnYoung(id);
    if (part === 'voice') return hasVoice(id);
    return part !== 'track' || hasTrail(id);
  });
