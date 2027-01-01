/**
 * What the pages for a parent say, one a subject, in the words a parent searches by. They are Estonian
 * only and never shown in the app. What a class practises is what its start level asks
 * (`games/startLevels.ts`, `docs/games/`), so a change of a game's ladder is checked here too.
 */
import type { ClassName } from '../learner/classParam';
import { TOPIC_LIST } from '../site';

interface TopicClass {
  klass: ClassName;
  /** When it is not the page's own. */
  gameId?: string;
  /** Where the class starts in it, which `practises` is written for. */
  level: number;
  /** What the child of this class does there. */
  practises: string;
}

export interface Topic {
  /** The folder at the site's root. */
  slug: string;
  heading: string;
  /** The search result's title, before the app's name. */
  title: string;
  description: string;
  text: string;
  /** One line in the list of subjects. */
  line: string;
  /** The game whose picture stands on the page and beside the line. */
  gameId: string;
  classes: readonly TopicClass[];
  /** Other games on the subject. */
  more: readonly string[];
}

export const LIST = {
  slug: TOPIC_LIST,
  heading: 'Õppemängud lastele',
  title: 'Õppemängud lastele teemade kaupa',
  description:
    'Eestikeelsed õppemängud lasteaiast 3. klassini: korrutustabel, liitmine, silbid, tähed, kell, mõõtühikud ja metsaloomad. Tasuta ja ilma reklaamideta.',
  text: 'Lühikesed eestikeelsed mängud lasteaiast 3. klassini. Vali, mida laps harjutab.',
} as const;

export const TOPICS: readonly Topic[] = [
  {
    slug: 'korrutustabel',
    heading: 'Korrutustabel',
    title: 'Korrutustabeli mäng lastele',
    description:
      'Korrutustabeli mängud 2. ja 3. klassile: madu sööb õige vastusega õuna, orav jookseb võidu ja iga õige vastus viib teda edasi. Tasuta ja ilma reklaamideta.',
    text: 'Madu roomab sõrme järel ja õuntel on vastused. Laps arvutab, milline õun on õige, ja juhib mao selle juurde.',
    line: 'Korrutamine ja jagamine',
    gameId: 'multiplication_snake',
    classes: [
      { klass: '2', level: 9, practises: 'Korrutamine arvudega 2 kuni 5' },
      {
        klass: '3',
        gameId: 'multiplication_big_snake',
        level: 13,
        practises: 'Korrutamine arvudega 2 kuni 10',
      },
    ],
    more: [
      'multiplication_fact_drill_1_5',
      'multiplication_fact_drill_1_10',
      'division_fact_drill_1_10',
      'battlelearn_multiplication',
    ],
  },
  {
    slug: 'liitmine-ja-lahutamine',
    heading: 'Liitmine ja lahutamine',
    title: 'Liitmise ja lahutamise mängud lastele',
    description:
      'Liitmise ja lahutamise mängud lasteaiast 2. klassini, arvud kuni 7, kuni 20 ja kuni 100. Tasuta ja ilma reklaamideta.',
    text: 'Väiksem laps otsib lehtede alt tehtele vastust ja mängib haraka vastu. Koolilaps juhib madu, kes sööb õige vastusega õuna.',
    line: 'Arvud kuni 20 ja kuni 100',
    gameId: 'memory_math',
    classes: [
      { klass: 'lasteaed', level: 1, practises: 'Liitmine, vastus kuni 7' },
      { klass: '1', gameId: 'addition_snake', level: 5, practises: 'Liitmine kuni 20' },
      { klass: '1', gameId: 'subtraction_snake', level: 5, practises: 'Lahutamine kuni 20' },
      { klass: '2', gameId: 'addition_big_snake', level: 9, practises: 'Liitmine kuni 100' },
      { klass: '2', gameId: 'subtraction_big_snake', level: 9, practises: 'Lahutamine kuni 100' },
    ],
    more: [
      'addition_fact_drill_within_20',
      'subtraction_fact_drill_within_20',
      'addition_fact_drill_within_100',
      'subtraction_fact_drill_within_100',
    ],
  },
  {
    slug: 'silbid',
    heading: 'Silbid',
    title: 'Silpide mäng lastele',
    description:
      'Silpide mäng lasteaiast 3. klassini: laps vaatab pilti ja paneb silpidest sõna kokku. Tasuta ja ilma reklaamideta.',
    text: 'Laps vaatab pilti ja paneb silpidest sõna kokku. Kui sõna ei klapi, jäävad õiged silbid paigale ja teistega saab uuesti proovida.',
    line: 'Sõnad silpidest kokku',
    gameId: 'syllable_builder',
    classes: [
      {
        klass: 'lasteaed',
        level: 1,
        practises: 'Kahe silbiga lühikesed sõnad suurte tähtedega, üks silp on üle',
      },
      { klass: '1', level: 5, practises: 'Kolme silbiga sõnad väikeste tähtedega' },
      { klass: '2', level: 9, practises: 'Pikad sõnad, üks silp on üle' },
      { klass: '3', level: 13, practises: 'Liitsõnad' },
    ],
    more: ['letter_match', 'word_builder', 'word_cascade'],
  },
  {
    slug: 'tahed-ja-sonad',
    heading: 'Tähed ja sõnad',
    title: 'Tähtede ja sõnade mängud lastele',
    description:
      'Tähtede, lugemise ja õigekirja mängud lasteaiast 3. klassini: tähtede tundmine, sõnade ladumine, k või g, üks täht või kaks. Tasuta ja ilma reklaamideta.',
    text: 'Orav elab vana tamme otsas ja ronib iga õige vastusega pesale lähemale. Väiksem laps otsib tähti, suurem laob sõnu ja harjutab õigekirja.',
    line: 'Tähed, lugemine ja õigekiri',
    gameId: 'word_builder',
    classes: [
      { klass: 'lasteaed', gameId: 'letter_match', level: 1, practises: 'Suur ja väike täht' },
      { klass: '1', level: 5, practises: 'Viie tähega sõnad' },
      { klass: '2', level: 9, practises: 'Õigekiri: k või g, p või b, t või d' },
      { klass: '3', level: 13, practises: 'Õigekiri: üks täht või kaks' },
    ],
    more: ['word_cascade', 'word_cascade_long', 'syllable_builder'],
  },
  {
    slug: 'kell',
    heading: 'Kella tundmine',
    title: 'Kella tundmise mäng lastele',
    description:
      'Kella tundmise mäng lasteaiast 3. klassini: täistunnid, pool ja veerand, minutid. Laps keerab ise osuteid. Tasuta ja ilma reklaamideta.',
    text: 'Laps keerab kella osuteid ja metsas saab hommikust õhtu. Kui kell on õige, on näha, mis sel ajal metsas juhtub.',
    line: 'Täistunnid, pool, veerand ja minutid',
    gameId: 'time_match',
    classes: [
      { klass: 'lasteaed', level: 1, practises: 'Täistunnid' },
      { klass: '1', level: 5, practises: 'Pool ja veerand' },
      { klass: '2', level: 9, practises: 'Minutid viie kaupa' },
      { klass: '3', level: 13, practises: 'Mis kell on kahe tunni pärast' },
    ],
    more: [],
  },
  {
    slug: 'mootuhikud',
    heading: 'Mõõtühikud',
    title: 'Mõõtühikute mäng lastele',
    description:
      'Mõõtühikute mäng 1. kuni 3. klassile: meetrid ja sentimeetrid, kilogrammid ja grammid, liitrid. Laps ehitab loomadele silda. Tasuta ja ilma reklaamideta.',
    text: 'Loomad tahavad üle jõe. Laps valib palgid, mis on kokku täpselt nii pikad, kui sild peab olema, ja arvutab, millised loomad võivad koos üle minna.',
    line: 'Meetrid, kilogrammid ja liitrid',
    gameId: 'unit_conversion',
    classes: [
      { klass: '1', level: 5, practises: 'Meeter, kilogramm ja liiter' },
      { klass: '2', level: 9, practises: 'Kilomeeter ja täpsemad mõõdud' },
      { klass: '3', level: 13, practises: 'Tonn ja millimeeter' },
    ],
    more: ['balance_scale'],
  },
  {
    slug: 'tekstulesanded',
    heading: 'Tekstülesanded',
    title: 'Tekstülesannete mäng lastele',
    description:
      'Tekstülesannete mäng 1. kuni 3. klassile: laps otsib udust laevu ja lahendab vahepeal lühikesi tekstülesandeid. Tasuta ja ilma reklaamideta.',
    text: 'Laevad on järvel udu sees ja laps otsib neid käbidega. Kui käbid saavad otsa, tuleb ülesanne ja õige vastuse eest saab käbisid juurde.',
    line: 'Lühikesed ülesanded laevamängus',
    gameId: 'battlelearn',
    classes: [
      { klass: '1', level: 5, practises: 'Ühe tehtega ülesanded ja võrdlemine' },
      { klass: '2', level: 9, practises: 'Kahe tehtega ülesanded' },
      { klass: '3', level: 13, practises: 'Korrutamine ja jagamine' },
    ],
    more: ['battlelearn_multiplication'],
  },
  {
    slug: 'metsaloomad',
    heading: 'Metsaloomad',
    title: 'Eesti metsaloomade mängud lastele',
    description:
      'Eesti metsaloomade mängud: kes pimedas hüüab, kelle jäljed need on ja mida keegi sööb. Loomade päris hääled. Tasuta ja ilma reklaamideta.',
    text: 'Öises metsas on kuulda loomade päris hääli ja laps arvab, kes hüüab. Oma metsas elab nelikümmend looma, kes paluvad lapselt abi.',
    line: 'Hääled, jäljed ja toit',
    gameId: 'forest_choir',
    classes: [
      { klass: 'lasteaed', level: 1, practises: 'Üks hääl korraga' },
      { klass: '1', level: 3, practises: 'Kaks häält korraga' },
      { klass: '2', level: 5, practises: 'Kes hüüdis enne, kes pärast' },
      { klass: '3', level: 7, practises: 'Kes jäi vait' },
    ],
    more: ['own_forest'],
  },
];
