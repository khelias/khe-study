/**
 * Draft: three clues to each of the forty, from one that fits many to one that fits it alone. They say again what
 * its page or the pack says with a source; besides that only what is seen on its picture.
 */
import { shuffle } from '../../../engine/rng';
import type { RngFunction } from '../../../types/game';
import { aboutIn, member } from './cast';
import type { Place } from './families';
import { YEAR } from './needs';

export type Clues = readonly [first: string, second: string, last: string];
export const RIDDLES: Readonly<Record<string, Clues>> = {
  mouse: [
    'Mulle maitsevad seemned.',
    'Olen pisike ja mul on pikk saba.',
    'Närin pähkli sisse ümmarguse augu.',
  ],
  squirrel: [
    'Mulle maitsevad pähklid, marjad ja seened.',
    'Teen endale okstest pesa kuuse otsa.',
    'Mu saba on suur ja kohev. Magades katan end sellega nagu tekiga.',
  ],
  rabbit: [
    'Suvel söön rohtu.',
    'Talvel närin haava- ja pajukoort.',
    'Talvel olen valge ja suvel pruun, aga kõrvaotsad on mul alati mustad.',
  ],
  woodpecker: [
    'Suvel söön putukaid.',
    'Talvel nokin käbidest seemneid.',
    'Toksin nokaga vastu puutüve ja raiun sinna endale pesa.',
  ],
  fox: [
    'Püüan hiiri ja linde.',
    'Hiilin saagile ligi vaikselt nagu kass.',
    'Olen koera sugulane. Mul on punakas kasukas ja kohev saba.',
  ],
  beaver: [
    'Elan vee ääres.',
    'Suvel söön rohtu ja veetaimi.',
    'Langetan hammastega puid. Mu saba on lai ja lapik.',
  ],
  moose: [
    'Mulle meeldib niiske mets vee lähedal.',
    'Suvel söön haava- ja pajulehti.',
    'Olen meie metsade kõige suurem loom. Minu laps on vasikas.',
  ],
  owl: [
    'Minu pesa on vana puu õõnsuses.',
    'Öösel püüan hiiri.',
    'Olen öölind ja neelan hiire tervelt alla.',
  ],
  'flying-squirrel': [
    'Elan rähni vanas pesas.',
    'Suvel söön kase- ja haavalehti.',
    'Liuglen puult puule, aga tiibu mul ei ole.',
  ],
  lynx: [
    'Püüan metskitsi ja jäneseid.',
    'Talvel on mul isegi käpaalused karvased.',
    'Olen suur kass ja kõrvade otsas on mul tutid.',
  ],
  frog: [
    'Püüan rohus putukaid.',
    'Talvel magan veekogu põhjas.',
    'Kevadel käin tiigis kudemas. Minu lapsed on kullesed.',
  ],
  hedgehog: ['Söön putukaid ja vihmausse.', 'Magan talveund lehehunnikus.', 'Mul on seljas okkad.'],
  snail: [
    'Söön rohelisi taimi.',
    'Aastaga jõuan edasi ainult kümmekond meetrit.',
    'Kannan oma maja seljas.',
  ],
  duck: [
    'Söön veetaimi ja seemneid.',
    'Kui tiik jäätub, lendan ära.',
    'Olen lind ja ujun tiigil. Mul on varvaste vahel ujunahk.',
  ],
  bat: [
    'Õhtul püüan aasa kohal putukaid.',
    'Päeval magan vana puu õõnsuses.',
    'Oskan lennata, aga lind ma ei ole. Oma poega toidan piimaga.',
  ],
  bear: [
    'Sügisel söön palju marju.',
    'Talve veedan taliuinakus.',
    'Olen suur ja pruun. Minu pojad sünnivad keset talve.',
  ],
  wolf: [
    'Minu pojad sünnivad urus või tuulemurrus.',
    'Me astume sageli üksteise jälgedesse.',
    'Koerad põlvnevad meist.',
  ],
  boar: [
    'Päeval puhkan tihedas kuusikus.',
    'Talvel söön palju tammetõrusid.',
    'Tuhnin maa seest juuri. Minu lapsed on triibulised põrsad.',
  ],
  'roe-deer': [
    'Suvel söön rohtu.',
    'Minu lapsed on talled ja nad peidavad end kõrges rohus.',
    'Olen hirve väike sugulane. Mu tagumikul on valge laik, mida nimetatakse sabapeegliks.',
  ],
  marten: [
    'Poen peitu vana puu õõnsusse.',
    'Püüan hiiri ja oravaid.',
    'Hüppan puult puule. Mu kurgualune on kollakas.',
  ],
  tit: [
    'Teen pesa puuõõnsusse.',
    'Suvel söön putukaid, talvel seemneid.',
    'Mu kõht on kollane. Päikeselise ilmaga vilistan juba jaanuaris.',
  ],
  bullfinch: [
    'Ehitan pesa madala kuuse otsa.',
    'Söön seemneid ja puude pungi.',
    'Mul on must pealagi. Meie isastel on erepunane kõht.',
  ],
  badger: [
    'Söön vihmausse, marju ja konni.',
    'Kaevan endale ise suure uru.',
    'Mu pea on valge, mustade triipudega.',
  ],
  'raccoon-dog': [
    'Söön hiiri, konni ja marju.',
    'Kolin sageli mägra tühja urgu.',
    'Olen koera sugulane, aga jään taliuinakusse nagu karu.',
  ],
  otter: [
    'Minu urg on vee ääres kaldas.',
    'Püüan kalu ja konni.',
    'Sukeldun kalade järele. Kui ma ujun, paistavad veest ainult nina ja silmad.',
  ],
  stoat: [
    'Püüan hiiri ja teisi väikseid loomi.',
    'Tormi ajal poen tuulemurdu peitu.',
    'Talvel olen valge, aga sabaots jääb mul mustaks.',
  ],
  mole: [
    'Talveund ma ei maga.',
    'Söön kõige rohkem vihmausse.',
    'Elan maa all käikudes, mida ma ise kaevan.',
  ],
  'red-deer': [
    'Suvel söön rohtu.',
    'Talvel söön puude oksi ja koort.',
    'Olen metskitsest palju suurem. Minu vasikas sünnib valgetäpilisena.',
  ],
  capercaillie: [
    'Minu pesa on maas mustikapuhmaste vahel.',
    'Talvel söön peamiselt männiokkaid.',
    'Kevadel ajavad meie kuked saba lehvikuna laiali.',
  ],
  raven: [
    'Söön peaaegu kõike.',
    'Teen pesa kõrgele puu otsa.',
    'Olen üleni must. Mind on nähtud isegi maailma kõrgeimal mäel.',
  ],
  jay: [
    'Teen pesa kuuse otsa.',
    'Suvel söön peamiselt putukaid.',
    'Peidan tammetõrusid ja kaevan need talvel lume alt välja.',
  ],
  crane: [
    'Söön marju, seemneid ja konni.',
    'Teen pesa sohu või järve äärde.',
    'Mul on pikad jalad. Sügisel koguneb meid Matsalu lahele tuhandeid.',
  ],
  cuckoo: [
    'Elan metsas ja vee ääres tihnikus.',
    'Söön karvaseid röövikuid.',
    'Munen oma munad teiste lindude pesadesse.',
  ],
  crossbill: [
    'Teen pesa kuuse otsa.',
    'Nokin kuusekäbidest seemneid.',
    'Mu nokaotsad on ristamisi.',
  ],
  hawk: [
    'Ehitan pesa enamasti kuuse otsa.',
    'Vahel püüan oravaid.',
    'Püüan teisi linde. Mu nimes on kana, aga kana ma ei ole.',
  ],
  adder: [
    'Püüan hiiri ja konni.',
    'Poen peitu pehkinud kännu sisse.',
    'Olen Eesti ainus mürgine madu.',
  ],
  lizard: [
    'Püüan putukaid ja ämblikke.',
    'Poen peitu kännu koore alla.',
    'Olen mao sugulane, aga mul on neli jalga. Ohu korral põgenen vette.',
  ],
  ant: [
    'Püüan putukaid.',
    'Joon lehetäide magusat mahla.',
    'Elame suures okastest kuhilas. Meid võib seal olla sadu tuhandeid.',
  ],
  ladybird: [
    'Talvel magan kivipraos või lehtede all.',
    'Söön lehetäisid.',
    'Mul on punased tiivad mustade täppidega.',
  ],
  butterfly: [
    'Lendan niidul ja metsa servas.',
    'Joon õitest nektarit.',
    'Mul on tiibadel suured silmlaigud.',
  ],
};

/** Where they stand, the nearest first. */
export const STANDS: readonly Place[] = [
  [0.17, 0.44],
  [0.84, 0.5],
  [0.5, 0.74],
  [0.37, 0.12],
  [0.67, 0.14],
  [0.18, 0.95],
  [0.83, 0.98],
];
export const standAt = (level: number): number =>
  level < 2 ? 4 : level < 4 ? 5 : level < 6 ? 6 : 7;
export const RIDDLES_ASKED = 3;

export interface Round {
  /** Who stand at each place, and who is meant. */
  stand: readonly string[];
  meant: string;
}

/** Whoever asks is not among them; the one that was found goes, and somebody else takes its place. */
export function dealRiddles(asker: string, level: number, step: number, rng: RngFunction): Round[] {
  const { month, dark } = YEAR[step]!;
  const pool = shuffle(
    aboutIn(month, dark).filter(({ id }) => id !== asker),
    rng,
  ).map(({ id }) => id);
  const count = standAt(level);
  const first = pool.splice(0, count);
  const rounds: Round[] = [];
  const asked: string[] = [];
  let stand = first;
  for (let i = 0; i < RIDDLES_ASKED; i += 1) {
    const free = stand.filter((id) => !asked.includes(id));
    // Later the one meant has others there who fit its first clue nearly as well: of the same haunt.
    const alike = (id: string) =>
      stand.filter((one) => one !== id && member(one).haunt === member(id).haunt).length;
    const meant =
      level < 4
        ? free[Math.floor(rng() * free.length)]!
        : [...free].sort((a, b) => alike(b) - alike(a))[0]!;
    asked.push(meant);
    rounds.push({ stand, meant });
    const next = pool.shift();
    stand = stand.map((id) => (id === meant && next ? next : id));
  }
  return rounds;
}
