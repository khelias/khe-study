/**
 * Oma mets: what is true of sixteen animals of an Estonian forest's edge, and the words for it. Each
 * stands for one species, named in its `species`. Every sentence rests on `sources`; what none of
 * them says is not here. An owl is not said to live in a woodpecker's hollow, since none says so, and
 * the flying squirrel does.
 */
import type { AnimalFacts, ForestAnimal, ForestThing } from '../../../engine/ownForest';
import { NATURE_FOREST_ANIMALS_SKILL } from '../../skills/nature';
import type { ContentPack, LocaleCode } from '../../types';

export type Words = Record<LocaleCode, string>;

export interface AnimalItem extends AnimalFacts {
  kind: 'animal';
  species: string;
  name: Words;
  /** Where it lives, what it eats, and what instead while there is snow. */
  says: { home: Words; warm: Words; cold?: Words };
  /** One more thing, to tell others. */
  fact: Words;
  riddle: Words;
  /** What its sign is, where it has one. */
  signName?: Words;
  sources: readonly string[];
}

export interface ThingItem {
  kind: 'thing';
  id: ForestThing | 'hollow';
  name: Words;
  /** What there is to eat of it. */
  food: Words;
}

export type ForestItem = AnimalItem | ThingItem;

const BIO = 'https://bio.edu.ee/loomad/';
/** Keskkonnaamet, Jäljeaabits 2015: the tracks, with their sizes. */
const TRACKS =
  'https://keskkonnaamet.ee/sites/default/files/documents/2021-06/Jaljeaabits_2015.pdf';
/** TÜ loodusmuuseum: cones, nuts, a pellet and a gnawed trunk. */
const SIGNS = 'https://natmuseum.ut.ee/sites/default/files/2022-11/Loodusemitmekesisus.pdf';

const ANIMALS: readonly AnimalItem[] = [
  {
    kind: 'animal',
    id: 'mouse',
    species: 'kaelushiir (Apodemus flavicollis)',
    homes: ['stump', 'oldtree', 'stones', 'windthrow', 'leaves', 'mound'],
    food: { cold: ['hazel', 'spruce', 'oldtree', 'berries'], warm: ['hazel', 'spruce', 'meadow'] },
    hours: 'any',
    track: true,
    sign: true,
    alike: ['squirrel'],
    name: { et: 'hiir', en: 'mouse' },
    says: {
      home: {
        et: 'Hiire urg on vana kännu all.',
        en: 'The mouse lives in a hole under an old stump.',
      },
      cold: {
        et: 'Talvel sööb hiir pähkleid, mida ta sügisel kogus.',
        en: 'In winter the mouse eats the nuts it stored in autumn.',
      },
      warm: { et: 'Hiir sööb pähkleid ja seemneid.', en: 'The mouse eats nuts and seeds.' },
    },
    fact: {
      et: 'Mõnikord peidab hiir oma talvevarud linnu pesakasti.',
      en: 'A mouse sometimes hides its winter store in a nest box.',
    },
    riddle: {
      et: 'Olen pisike ja pika sabaga. Närin pähkli sisse ümmarguse augu.',
      en: 'I am tiny with a long tail. I gnaw a round hole in a nut.',
    },
    signName: { et: 'ümmarguse auguga pähkel', en: 'a nut with a round hole' },
    sources: [`${BIO}Imetajad/APOFLA2.htm`, SIGNS, 'https://looduskalender.ee/n/en/node/801'],
  },
  {
    kind: 'animal',
    id: 'squirrel',
    species: 'orav (Sciurus vulgaris)',
    homes: ['spruce', 'oldtree', 'hollow'],
    food: { cold: ['spruce', 'hazel', 'oldtree'], warm: ['hazel', 'spruce', 'berries', 'birches'] },
    hours: 'day',
    track: true,
    sign: true,
    alike: ['rabbit', 'mouse'],
    name: { et: 'orav', en: 'squirrel' },
    says: {
      home: {
        et: 'Orav ehitab endale okstest pesa kuuse otsa.',
        en: 'The squirrel builds a nest of twigs up in a spruce.',
      },
      cold: {
        et: 'Talvel sööb orav kõige rohkem kuusekäbide seemneid.',
        en: 'In winter the squirrel eats mostly spruce seeds.',
      },
      warm: {
        et: 'Orav sööb pähkleid, marju ja seeni.',
        en: 'The squirrel eats nuts, berries and mushrooms.',
      },
    },
    fact: {
      et: 'Magades katab orav end sabaga nagu tekiga.',
      en: 'A squirrel sleeps with its tail as a blanket.',
    },
    riddle: {
      et: 'Istun puu otsas ja närin käbisid. Mu saba on suur ja kohev.',
      en: 'I gnaw cones up in a tree. My tail is big and bushy.',
    },
    signName: { et: 'näritud käbi', en: 'a gnawed cone' },
    sources: [`${BIO}Imetajad/SCIVUL2.htm`, TRACKS, SIGNS],
  },
  {
    kind: 'animal',
    id: 'rabbit',
    species: 'valgejänes (Lepus timidus)',
    homes: ['spruce', 'windthrow', 'hazel', 'berries', 'aspens'],
    food: { cold: ['aspens', 'birches', 'berries', 'hazel'], warm: ['meadow', 'aspens'] },
    hours: 'night',
    track: true,
    sign: false,
    alike: ['squirrel'],
    name: { et: 'jänes', en: 'hare' },
    says: {
      home: {
        et: 'Jänes elab tihedas kuusikus.',
        en: 'The hare lives where the spruces are thick.',
      },
      cold: {
        et: 'Talvel närib jänes haava- ja pajukoort.',
        en: 'In winter the hare gnaws the bark of aspens and willows.',
      },
      warm: { et: 'Suvel sööb jänes rohtu.', en: 'In summer the hare eats grass.' },
    },
    fact: {
      et: 'Valgejänese kõrvaotsad on ka talvel mustad.',
      en: 'Even in its white winter coat the hare has black ear tips.',
    },
    riddle: {
      et: 'Talvel olen valge ja suvel pruun, aga kõrvaotsad on mul alati mustad.',
      en: 'I am white in winter and brown in summer, but my ear tips are always black.',
    },
    sources: [`${BIO}Imetajad/valgej2nes2.htm`, TRACKS, SIGNS],
  },
  {
    kind: 'animal',
    id: 'woodpecker',
    species: 'suur-kirjurähn (Dendrocopos major)',
    homes: ['oldtree', 'hollow', 'aspens', 'birches'],
    food: { cold: ['spruce', 'oldtree'], warm: ['oldtree', 'windthrow', 'stump', 'meadow'] },
    hours: 'day',
    track: false,
    sign: true,
    alike: [],
    name: { et: 'rähn', en: 'woodpecker' },
    says: {
      home: {
        et: 'Rähn raiub endale pesa vana puu sisse.',
        en: 'The woodpecker carves its nest into an old tree.',
      },
      cold: {
        et: 'Talvel sööb rähn kõige rohkem käbide seemneid.',
        en: 'In winter the woodpecker eats mostly seeds from cones.',
      },
      warm: {
        et: 'Suvel otsib rähn vanast puust putukaid.',
        en: 'In summer the woodpecker looks for insects in an old tree.',
      },
    },
    fact: {
      et: 'Rähn surub käbi puuprakku kinni ja toksib seemned välja.',
      en: 'A woodpecker wedges a cone into a crack and pecks out the seeds.',
    },
    riddle: {
      et: 'Toksin nokaga vastu puutüve ja raiun sinna endale pesa.',
      en: 'I hammer a tree with my beak and carve my nest inside it.',
    },
    signName: { et: 'puuprakku surutud käbi', en: 'a cone wedged into a crack' },
    sources: [
      `${BIO}Linnud/DENMAJ2.htm`,
      SIGNS,
      'https://www.looduskalender.ee/vana/en/node/6468.html',
    ],
  },
  {
    kind: 'animal',
    id: 'fox',
    species: 'rebane (Vulpes vulpes)',
    homes: ['mound', 'windthrow'],
    food: { cold: ['mouse', 'rabbit', 'berries'], warm: ['mouse', 'rabbit', 'berries', 'meadow'] },
    hours: 'night',
    track: true,
    sign: false,
    alike: ['lynx'],
    name: { et: 'rebane', en: 'fox' },
    says: {
      home: {
        et: 'Rebase pojad kasvavad suureks maa-aluses urus.',
        en: 'Fox cubs grow up in a den under the ground.',
      },
      cold: {
        et: 'Talvel püüab rebane palju hiiri.',
        en: 'In winter the fox catches many mice.',
      },
      warm: {
        et: 'Rebane püüab hiiri ja linde.',
        en: 'The fox catches mice and birds.',
      },
    },
    fact: {
      et: 'Rebane hiilib saagile ligi vaikselt nagu kass.',
      en: 'A fox creeps up on its prey as quietly as a cat.',
    },
    riddle: {
      et: 'Mul on punakas kasukas ja kohev saba. Oma poegi kasvatan urus.',
      en: 'My coat is red and my tail is bushy. I raise my cubs in a den.',
    },
    sources: [
      `${BIO}Imetajad/VULVUL2.htm`,
      TRACKS,
      'https://dspace.ut.ee/bitstreams/c8b9f159-49f8-4d56-b20c-deeaa188cd52/download',
    ],
  },
  {
    kind: 'animal',
    id: 'beaver',
    species: 'kobras (Castor fiber)',
    homes: ['pond'],
    food: { cold: ['aspens', 'birches', 'hazel'], warm: ['pond', 'aspens', 'birches', 'meadow'] },
    hours: 'night',
    track: true,
    sign: true,
    alike: ['duck'],
    name: { et: 'kobras', en: 'beaver' },
    says: {
      home: {
        et: 'Kobras elab vee ääres ja tema koduuks on vee all.',
        en: 'The beaver lives by the water, and its door is under it.',
      },
      cold: {
        et: 'Talvel sööb kobras haava- ja pajukoort.',
        en: 'In winter the beaver eats the bark of aspens and willows.',
      },
      warm: {
        et: 'Suvel sööb kobras rohtu ja veetaimi.',
        en: 'In summer the beaver eats herbs and water plants.',
      },
    },
    fact: { et: 'Kopra hambad on oranžid.', en: 'A beaver has orange teeth.' },
    riddle: {
      et: 'Langetan hammastega puid. Mu saba on lai ja lapik.',
      en: 'I fell trees with my teeth. My tail is wide and flat.',
    },
    signName: { et: 'teravaks näritud puutüvi', en: 'a tree gnawed to a point' },
    sources: [`${BIO}Imetajad/CASFIB2.htm`, TRACKS, 'https://eelis.ee/getdok/-1095064676'],
  },
  {
    kind: 'animal',
    id: 'moose',
    species: 'põder (Alces alces)',
    homes: ['pond', 'aspens', 'birches', 'spruce'],
    food: {
      cold: ['aspens', 'birches', 'berries', 'hazel'],
      warm: ['aspens', 'birches', 'pond', 'meadow', 'berries'],
    },
    hours: 'any',
    track: true,
    sign: false,
    alike: [],
    name: { et: 'põder', en: 'moose' },
    says: {
      home: {
        et: 'Põdrale meeldib niiske mets vee lähedal.',
        en: 'The moose likes a damp forest near water.',
      },
      cold: {
        et: 'Talvel sööb põder haava- ja pajuoksi.',
        en: 'In winter the moose eats the twigs of aspens and willows.',
      },
      warm: {
        et: 'Suvel sööb põder haava- ja pajulehti.',
        en: 'In summer the moose eats the leaves of aspens and willows.',
      },
    },
    fact: {
      et: 'Mõnikord sukeldub põder vee alla taimi sööma.',
      en: 'A moose sometimes dives to eat plants under water.',
    },
    riddle: {
      et: 'Mul on sõrad ja pikad jalad. Talve alguses heidavad meie isased sarved maha.',
      en: 'I have long legs and hooves. The male drops his antlers as winter begins.',
    },
    sources: [
      `${BIO}Imetajad/p6der2.htm`,
      TRACKS,
      'https://www.looduskalender.ee/en/node/6295.html',
    ],
  },
  {
    kind: 'animal',
    id: 'owl',
    species: 'kodukakk (Strix aluco)',
    homes: ['oldtree', 'hollow'],
    food: { cold: ['mouse'], warm: ['mouse', 'snail'] },
    hours: 'night',
    track: false,
    sign: true,
    alike: [],
    name: { et: 'kakk', en: 'owl' },
    says: {
      home: {
        et: 'Kaku pesa on vana puu suures õõnsuses.',
        en: 'The owl nests in the large hollow of an old tree.',
      },
      warm: { et: 'Kakk püüab öösel hiiri.', en: 'The owl catches mice at night.' },
    },
    fact: {
      et: 'Kakk neelab hiire tervelt alla, kuid karvad ja luud oksendab ta pärast välja.',
      en: 'An owl swallows a mouse whole and spits out the fur and bones.',
    },
    riddle: {
      et: 'Mul on tiivad ja öösiti püüan ma hiiri.',
      en: 'I have wings and catch mice at night.',
    },
    signName: { et: 'karvadest ja luudest tomp', en: 'a pellet of fur and bones' },
    sources: [
      `${BIO}Linnud/STRALU2.htm`,
      SIGNS,
      'https://hirundo.eoy.ee/file_download/302/Hirundo_2-2002_2.pdf',
    ],
  },
  {
    kind: 'animal',
    id: 'flying-squirrel',
    species: 'lendorav (Pteromys volans)',
    homes: ['hollow', 'oldtree'],
    food: { cold: ['birches', 'hazel', 'aspens'], warm: ['birches', 'aspens'] },
    hours: 'night',
    track: false,
    sign: true,
    alike: [],
    name: { et: 'lendorav', en: 'flying squirrel' },
    says: {
      home: {
        et: 'Lendorav elab rähni vanas pesas.',
        en: 'The flying squirrel lives in an old hollow made by a woodpecker.',
      },
      cold: {
        et: 'Talvel sööb lendorav kase- ja lepaurbi.',
        en: 'In winter the flying squirrel eats birch and alder catkins.',
      },
      warm: {
        et: 'Suvel sööb lendorav kase- ja haavalehti.',
        en: 'In summer the flying squirrel eats birch and aspen leaves.',
      },
    },
    fact: {
      et: 'Lendorav ei lenda päriselt, vaid liugleb puult puule.',
      en: 'A flying squirrel does not fly, it glides from tree to tree.',
    },
    riddle: {
      et: 'Öösel liuglen puult puule, aga tiibu mul ei ole.',
      en: 'I glide from tree to tree at night, but I have no wings.',
    },
    signName: { et: 'kollased pabulad puu all', en: 'yellow droppings under a tree' },
    sources: [
      `${BIO}Imetajad/PTEVOL2.htm`,
      'https://eelis.ee/getdok/1563905875',
      'https://www.metsa.fi/wp-content/uploads/2025/10/lendoravalife_e3_iisaku_naturepath.pdf',
    ],
  },
  {
    kind: 'animal',
    id: 'lynx',
    species: 'ilves (Lynx lynx)',
    homes: ['windthrow', 'mound', 'spruce', 'stones', 'oldtree', 'stump'],
    food: { warm: ['rabbit', 'mouse'] },
    hours: 'night',
    track: true,
    sign: false,
    alike: ['fox'],
    name: { et: 'ilves', en: 'lynx' },
    says: {
      home: {
        et: 'Ilvese pojad sünnivad peidupaigas puujuurte all.',
        en: 'Lynx kittens are born hidden under the roots of a tree.',
      },
      warm: { et: 'Ilves püüab metskitsi ja jäneseid.', en: 'The lynx hunts roe deer and hares.' },
    },
    fact: {
      et: 'Talvel on ilvesel isegi käpaalused karvased.',
      en: 'In winter even the soles of a lynx are furry.',
    },
    riddle: {
      et: 'Olen suur kass ja elan metsas. Kõrvade otsas on mul tutid.',
      en: 'I am a big cat of the forest. My ears have tufts.',
    },
    sources: [`${BIO}Imetajad/FELLYN2.htm`, TRACKS],
  },
  {
    kind: 'animal',
    id: 'frog',
    species: 'rohukonn (Rana temporaria)',
    homes: ['pond', 'meadow', 'leaves', 'stones', 'stump'],
    food: { warm: ['meadow', 'snail', 'pond', 'leaves', 'oldtree'] },
    awake: [4, 9],
    sleepsWinter: true,
    hours: 'any',
    track: false,
    sign: true,
    alike: [],
    name: { et: 'konn', en: 'frog' },
    says: {
      home: {
        et: 'Kevadel läheb konn tiiki kudema.',
        en: 'In spring the frog goes to a pond to spawn.',
      },
      warm: { et: 'Konn püüab rohus putukaid.', en: 'The frog catches insects in the grass.' },
    },
    fact: {
      et: 'Rohukonn magab talveund veekogu põhjas.',
      en: 'The common frog sleeps the winter at the bottom of a pond.',
    },
    riddle: {
      et: 'Kevadel käin tiigis kudemas ja talvel magan vee põhjas.',
      en: 'In spring I spawn in a pond, and I sleep the winter at its bottom.',
    },
    signName: { et: 'sültjas kudu vees', en: 'eggs like jelly in the water' },
    sources: [
      `${BIO}2paiksed/RANTEM2.htm`,
      'https://looduskalender.ee/vana/en/node/25300.html',
      'https://et.wikipedia.org/wiki/Rohukonn',
    ],
  },
  {
    kind: 'animal',
    id: 'hedgehog',
    species: 'harilik siil (Erinaceus europaeus)',
    homes: ['leaves', 'stump', 'windthrow', 'stones', 'hazel'],
    food: { warm: ['snail', 'meadow', 'leaves', 'mouse', 'berries', 'stump', 'oldtree'] },
    awake: [4, 10],
    sleepsWinter: true,
    hours: 'night',
    track: true,
    sign: false,
    alike: ['bear'],
    name: { et: 'siil', en: 'hedgehog' },
    says: {
      home: {
        et: 'Siil magab talveund lehehunnikus.',
        en: 'The hedgehog sleeps the winter in a pile of leaves.',
      },
      warm: {
        et: 'Siil sööb vihmausse, putukaid ja tigusid.',
        en: 'The hedgehog eats earthworms, insects and snails.',
      },
    },
    fact: {
      et: 'Siili okkad on tegelikult kõvaks muutunud karvad.',
      en: "A hedgehog's spines are really hairs that have turned hard.",
    },
    riddle: {
      et: 'Mul on seljas okkad ja talveund magan lehtede all.',
      en: 'I have spines on my back. I sleep the winter under leaves.',
    },
    sources: [
      `${BIO}Imetajad/ERIEUR2.htm`,
      TRACKS,
      'https://www.loodusajakiri.ee/graafik/Aasta-loom-siil.pdf',
    ],
  },
  {
    kind: 'animal',
    id: 'snail',
    species: 'kiritigu (Arianta arbustorum)',
    homes: ['stones', 'leaves', 'stump', 'windthrow', 'pond'],
    food: {
      warm: ['meadow', 'leaves', 'berries', 'aspens', 'birches', 'pond', 'stones'],
    },
    awake: [4, 9],
    sleepsWinter: true,
    hours: 'any',
    track: false,
    sign: true,
    alike: [],
    name: { et: 'tigu', en: 'snail' },
    says: {
      home: {
        et: 'Teole meeldib niiske ja varjuline koht.',
        en: 'The snail likes a damp and shady place.',
      },
      warm: { et: 'Tigu sööb rohelisi taimi.', en: 'The snail eats green plants.' },
    },
    fact: {
      et: 'Kiritigu jõuab aastaga tavaliselt ainult kümmekond meetrit edasi.',
      en: 'A copse snail usually moves only some ten metres in a year.',
    },
    riddle: { et: 'Kannan oma maja seljas.', en: 'I carry my house on my back.' },
    signName: { et: 'läikiv limajälg', en: 'a shiny trail of slime' },
    sources: ['https://et.wikipedia.org/wiki/Kiritigu', 'https://core.ac.uk/download/85209632.pdf'],
  },
  {
    kind: 'animal',
    id: 'duck',
    species: 'sinikael-part (Anas platyrhynchos)',
    homes: ['pond', 'meadow'],
    food: { cold: ['pond', 'meadow'], warm: ['pond', 'meadow', 'snail'] },
    awake: [3, 11],
    hours: 'any',
    track: true,
    sign: false,
    alike: ['beaver'],
    name: { et: 'part', en: 'duck' },
    says: {
      home: { et: 'Part elab vee peal ja vee ääres.', en: 'The duck lives on and by the water.' },
      warm: {
        et: 'Part sööb veetaimi ja seemneid.',
        en: 'The duck eats water plants and seeds.',
      },
    },
    fact: {
      et: 'Kui pardipojad on koorunud, lähevad nad vette ega tule enam pessa tagasi.',
      en: 'Newly hatched ducklings go to the water and never return to the nest.',
    },
    riddle: {
      et: 'Mul on varvaste vahel ujunahk. Kui tiik jäätub, lendan ära.',
      en: 'I have webbed feet. When the pond freezes, I fly away.',
    },
    sources: [`${BIO}Linnud/ANAPLA2.htm`, TRACKS, 'https://et.wikipedia.org/wiki/Sinikael-part'],
  },
  {
    kind: 'animal',
    id: 'bat',
    species: 'suurvidevlane (Nyctalus noctula)',
    homes: ['oldtree', 'hollow'],
    food: { warm: ['meadow', 'pond', 'oldtree'] },
    awake: [5, 9],
    hours: 'night',
    track: false,
    sign: true,
    alike: [],
    name: { et: 'nahkhiir', en: 'bat' },
    says: {
      home: {
        et: 'Nahkhiir magab päeval vana puu õõnsuses.',
        en: 'The bat sleeps by day in the hollow of an old tree.',
      },
      warm: {
        et: 'Õhtul püüab nahkhiir aasa kohal putukaid.',
        en: 'In the evening the bat catches insects over the meadow.',
      },
    },
    fact: {
      et: 'Suurvidevlane on nahkhiir, kes lendab sügisel lõunasse.',
      en: 'The noctule is a bat that flies south in autumn.',
    },
    riddle: {
      et: 'Päeval magan ja öösel lendan, aga lind ma ei ole.',
      en: 'I sleep by day and fly by night, but I am no bird.',
    },
    signName: { et: 'tumedad tiivad õhtutaevas', en: 'dark wings against the evening sky' },
    sources: [
      `${BIO}Imetajad/NYCNOC2.htm`,
      'https://www.keskkonnaamet.ee/sites/default/files/documents/2021-05/nahkhiirlaste_tk_lisa1.pdf',
    ],
  },
  {
    kind: 'animal',
    id: 'bear',
    species: 'pruunkaru (Ursus arctos)',
    homes: ['windthrow', 'mound', 'spruce'],
    food: {
      warm: ['berries', 'meadow', 'leaves', 'mouse', 'stump', 'oldtree', 'hazel', 'snail'],
    },
    awake: [4, 10],
    sleepsWinter: true,
    hours: 'any',
    track: true,
    sign: false,
    alike: ['hedgehog'],
    name: { et: 'karu', en: 'bear' },
    says: {
      home: {
        et: 'Mõnikord teeb karu oma talvepesa langenud puu alla.',
        en: 'A bear sometimes sleeps the winter under a fallen tree.',
      },
      warm: { et: 'Sügisel sööb karu palju marju.', en: 'In autumn the bear eats many berries.' },
    },
    fact: {
      et: 'Karupojad sünnivad jaanuaris, kui ema on taliuinakus.',
      en: 'Bear cubs are born in January, in the middle of their mother’s winter sleep.',
    },
    riddle: {
      et: 'Sügisel söön kõhu täis ja siis jään taliuinakusse.',
      en: 'I eat my fill in autumn and doze the winter away.',
    },
    sources: [
      `${BIO}Imetajad/URSARC2.htm`,
      TRACKS,
      'https://dspace.ut.ee/bitstreams/0b407224-b990-465c-9029-e46dc9cd5476/download',
    ],
  },
];

const THINGS: readonly ThingItem[] = [
  thing('spruce', ['kuusk', 'spruce'], ['käbid', 'cones']),
  thing('oldtree', ['vana puu', 'old tree'], ['putukad puu sees', 'insects in the wood']),
  thing('hollow', ['rähni vana pesa', 'hollow'], ['rähni vana pesa', 'hollow']),
  thing('hazel', ['sarapuu', 'hazel'], ['pähklid', 'nuts']),
  thing('stump', ['vana känd', 'old stump'], ['kõdunev känd', 'rotting stump']),
  thing('leaves', ['lehehunnik', 'pile of leaves'], ['kuivad lehed', 'dry leaves']),
  thing('pond', ['tiik', 'pond'], ['veetaimed', 'water plants']),
  thing('aspens', ['haab ja paju', 'aspens and willows'], ['haab ja paju', 'aspen and willow']),
  thing('birches', ['kased', 'birches'], ['kask', 'birch']),
  thing('berries', ['mustikad', 'bilberries'], ['mustikad', 'bilberries']),
  thing('meadow', ['aas', 'meadow'], ['rohi ja putukad', 'grass and insects']),
  thing('mound', ['urg künkas', 'den in a mound'], ['muld', 'soil']),
  thing('stones', ['samblased kivid', 'mossy stones'], ['sammal', 'moss']),
  thing('windthrow', ['langenud puu', 'fallen tree'], ['vana puit', 'old wood']),
];

function thing(
  id: ThingItem['id'],
  [et, en]: readonly [string, string],
  [foodEt, foodEn]: readonly [string, string],
): ThingItem {
  return { kind: 'thing', id, name: { et, en }, food: { et: foodEt, en: foodEn } };
}

export const NATURE_FOREST_PACK: ContentPack<ForestItem> = {
  id: 'nature.forest.estonia',
  skillId: NATURE_FOREST_ANIMALS_SKILL.id,
  locale: 'et',
  version: '1.0.0',
  title: { et: 'Metsaloomad ja nende kodud', en: 'Forest animals and their homes' },
  items: [...ANIMALS, ...THINGS],
};

const animalsOf = (items: readonly ForestItem[]) =>
  items.filter((one): one is AnimalItem => one.kind === 'animal');

export const ANIMAL_ITEMS = Object.fromEntries(
  animalsOf(NATURE_FOREST_PACK.items).map((one) => [one.id, one]),
) as Readonly<Record<ForestAnimal, AnimalItem>>;

export const THING_ITEMS = Object.fromEntries(THINGS.map((one) => [one.id, one])) as Readonly<
  Record<ThingItem['id'], ThingItem>
>;
