import { BIO, WIKI, type AnimalItem } from './forestAnimal';

export const FOREST_OTHERS: readonly AnimalItem[] = [
  {
    id: 'frog',
    species: 'rohukonn (Rana temporaria)',
    name: { et: 'konn', en: 'frog' },
    whose: { et: 'konna', en: "frog's" },
    months: [4, 9],
    hours: 'any',
    homes: ['pond', 'meadow', 'leaves', 'stones', 'stump'],
    home: {
      et: 'Kevadel läheb konn tiiki kudema.',
      en: 'In spring the frog goes to a pond to spawn.',
    },
    food: { et: 'Konn püüab rohus putukaid.', en: 'The frog catches insects in the grass.' },
    fact: {
      et: 'Rohukonn magab talveund veekogu põhjas.',
      en: 'The common frog sleeps through the winter at the bottom of a pond.',
    },
    sign: { et: 'sültjas kudu vees', en: 'frogspawn like jelly in the water' },
    family: { young: { et: 'kulles', en: 'tadpole' }, word: { et: 'kulles', en: 'tadpole' } },
    clues: [
      { et: 'Püüan rohus putukaid.', en: 'I catch insects in the grass.' },
      { et: 'Talvel magan veekogu põhjas.', en: 'In winter I sleep at the bottom of a pond.' },
      {
        et: 'Kevadel käin tiigis kudemas. Minu lapsed on kullesed.',
        en: 'In spring I spawn in a pond. My young are tadpoles.',
      },
    ],
    call: {
      does: { et: 'krooksub', en: 'croaks' },
      says: {
        et: 'Nii meelitavad isased konnad kevadel emaseid enda juurde.',
        en: 'That is how male frogs call the females to them in spring.',
      },
      source: 'http://vana.loodusajakiri.ee/eesti_loodus/EL/vanaweb/0104/marko.html',
    },
    sources: [
      `${BIO}2paiksed/RANTEM2.htm`,
      'https://looduskalender.ee/vana/en/node/25300.html',
      `${WIKI}Rohukonn`,
    ],
  },
  {
    id: 'snail',
    species: 'kiritigu (Arianta arbustorum)',
    name: { et: 'tigu', en: 'snail' },
    whose: { et: 'teo', en: "snail's" },
    months: [4, 9],
    hours: 'any',
    homes: ['stones', 'leaves', 'stump', 'windthrow', 'pond'],
    home: {
      et: 'Teole meeldib niiske ja varjuline koht.',
      en: 'The snail likes a damp and shady place.',
    },
    food: { et: 'Tigu sööb rohelisi taimi.', en: 'The snail eats green plants.' },
    fact: {
      et: 'Kiritigu jõuab aastaga tavaliselt ainult kümmekond meetrit edasi.',
      en: 'A copse snail usually moves only about ten metres in a year.',
    },
    sign: { et: 'läikiv limajälg', en: 'a shiny trail of slime' },
    clues: [
      { et: 'Söön rohelisi taimi.', en: 'I eat green plants.' },
      {
        et: 'Aastaga jõuan edasi ainult kümmekond meetrit.',
        en: 'In a whole year I move only about ten metres.',
      },
      { et: 'Kannan oma maja seljas.', en: 'I carry my house on my back.' },
    ],
    sources: [`${WIKI}Kiritigu`, 'https://core.ac.uk/download/85209632.pdf'],
  },
  {
    id: 'adder',
    species: 'rästik (Vipera berus)',
    name: { et: 'rästik', en: 'adder' },
    whose: { et: 'rästiku', en: "adder's" },
    months: [4, 9],
    hours: 'day',
    homes: ['stump', 'mound', 'stones', 'hazel', 'pond'],
    home: {
      et: 'Rästik poeb peitu pehkinud kännu sisse.',
      en: 'The adder hides inside a rotten stump.',
    },
    food: { et: 'Rästik püüab hiiri ja konni.', en: 'The adder catches mice and frogs.' },
    fact: {
      et: 'Rästik on Eesti ainus mürgine madu.',
      en: 'The adder is the only venomous snake in Estonia.',
    },
    family: {
      male: { et: 'isarästik', en: 'male adder' },
      female: { et: 'emarästik', en: 'female adder' },
      young: { et: 'rästikupoeg', en: 'baby adder' },
      word: { et: 'poeg', en: 'baby' },
    },
    clues: [
      { et: 'Püüan hiiri ja konni.', en: 'I catch mice and frogs.' },
      { et: 'Poen peitu pehkinud kännu sisse.', en: 'I hide inside a rotten stump.' },
      { et: 'Olen Eesti ainus mürgine madu.', en: 'I am the only venomous snake in Estonia.' },
    ],
    sources: [`${WIKI}Rästik`],
  },
  {
    id: 'lizard',
    species: 'arusisalik (Zootoca vivipara)',
    name: { et: 'arusisalik', en: 'common lizard' },
    whose: { et: 'arusisaliku', en: "common lizard's" },
    months: [4, 9],
    hours: 'day',
    homes: ['stump', 'windthrow', 'oldtree', 'mound', 'pond'],
    home: {
      et: 'Arusisalik poeb peitu kännu koore alla.',
      en: 'The common lizard hides under the bark of a stump.',
    },
    food: {
      et: 'Arusisalik püüab putukaid ja ämblikke.',
      en: 'The common lizard catches insects and spiders.',
    },
    fact: {
      et: 'Ohu korral põgeneb arusisalik tihti vette ja poeb vahel põhjamutta peitu.',
      en: 'When it is in danger, the common lizard often flees into water and may hide in the mud at the bottom.',
    },
    family: { young: { et: 'sisalikupoeg', en: 'baby lizard' }, word: { et: 'poeg', en: 'baby' } },
    clues: [
      { et: 'Püüan putukaid ja ämblikke.', en: 'I catch insects and spiders.' },
      { et: 'Poen peitu kännu koore alla.', en: 'I hide under the bark of a stump.' },
      {
        et: 'Olen mao sugulane, aga mul on neli jalga. Ohu korral põgenen vette.',
        en: 'I am related to the snake, but I have four legs. When I am in danger, I flee into water.',
      },
    ],
    sources: [`${WIKI}Arusisalik`],
  },
  {
    id: 'ant',
    species: 'metsakuklane (Formica rufa)',
    name: { et: 'metsakuklane', en: 'wood ant' },
    whose: { et: 'metsakuklase', en: "wood ant's" },
    months: [4, 10],
    hours: 'day',
    homes: ['meadow', 'stump'],
    home: {
      et: 'Kuklased ehitavad okastest suure pesakuhila.',
      en: 'Wood ants build a big mound of needles for a nest.',
    },
    food: {
      et: 'Kuklased püüavad putukaid ja joovad lehetäide magusat mahla.',
      en: 'Wood ants catch insects and drink the sweet juice that aphids make.',
    },
    fact: {
      et: 'Ühes kuklasepesas võib elada sadu tuhandeid sipelgaid.',
      en: 'Hundreds of thousands of ants can live in one wood ant nest.',
    },
    family: {
      female: { et: 'emasipelgas', en: 'queen' },
      young: { et: 'vastne', en: 'larva' },
      word: { et: 'vastne', en: 'larva' },
    },
    clues: [
      { et: 'Püüan putukaid.', en: 'I catch insects.' },
      { et: 'Joon lehetäide magusat mahla.', en: 'I drink the sweet juice that aphids make.' },
      {
        et: 'Elame suures okastest kuhilas. Meid võib seal olla sadu tuhandeid.',
        en: 'We live in a big mound of needles. There can be hundreds of thousands of us.',
      },
    ],
    sources: [
      `${WIKI}Metsakuklane`,
      `${WIKI}Arukuklane`,
      'https://adr-docs.karlerss.com/OnjWh0zQjFvh35jGzttoR46HBUFXgSbF/LISA%204.%20Kuklaste%20eksperthinnang_MV.pdf',
      `${WIKI}Sipelglased`,
    ],
  },
  {
    id: 'ladybird',
    species: 'seitsetäpp-lepatriinu (Coccinella septempunctata)',
    name: { et: 'lepatriinu', en: 'ladybird' },
    whose: { et: 'lepatriinu', en: "ladybird's" },
    months: [4, 9],
    hours: 'day',
    homes: ['meadow', 'leaves', 'stones'],
    home: {
      et: 'Lepatriinu magab talvel kivipraos või lehtede all.',
      en: 'In winter the ladybird sleeps in a crack between stones or under leaves.',
    },
    food: { et: 'Lepatriinu sööb lehetäisid.', en: 'The ladybird eats aphids.' },
    fact: {
      et: 'Ohu korral teeskleb lepatriinu surnut.',
      en: 'When it is in danger, the ladybird plays dead.',
    },
    family: { young: { et: 'vastne', en: 'larva' }, word: { et: 'vastne', en: 'larva' } },
    clues: [
      {
        et: 'Talvel magan kivipraos või lehtede all.',
        en: 'In winter I sleep in a crack between stones or under leaves.',
      },
      { et: 'Söön lehetäisid.', en: 'I eat aphids.' },
      { et: 'Mul on punased tiivad mustade täppidega.', en: 'I have red wings with black spots.' },
    ],
    sources: [`${WIKI}Seitsetäpp-lepatriinu`],
  },
  {
    id: 'butterfly',
    species: 'päevapaabusilm (Aglais io)',
    name: { et: 'päevapaabusilm', en: 'peacock butterfly' },
    whose: { et: 'päevapaabusilma', en: "peacock butterfly's" },
    months: [4, 9],
    hours: 'day',
    homes: ['meadow', 'mound'],
    home: {
      et: 'Päevapaabusilm lendab niidul ja metsa servas.',
      en: 'The peacock butterfly flies in meadows and at the edge of the forest.',
    },
    food: {
      et: 'Päevapaabusilm joob õitest nektarit.',
      en: 'The peacock butterfly drinks nectar from flowers.',
    },
    fact: {
      et: 'Kui päevapaabusilm järsku tiivad avab, ehmatavad suured silmlaigud vaenlase eemale.',
      en: 'When the peacock butterfly suddenly opens its wings, the big eyespots scare enemies away.',
    },
    family: {
      young: { et: 'röövik', en: 'caterpillar' },
      word: { et: 'röövik', en: 'caterpillar' },
    },
    clues: [
      {
        et: 'Lendan niidul ja metsa servas.',
        en: 'I fly in meadows and at the edge of the forest.',
      },
      { et: 'Joon õitest nektarit.', en: 'I drink nectar from flowers.' },
      { et: 'Mul on tiibadel suured silmlaigud.', en: 'I have big eyespots on my wings.' },
    ],
    sources: [`${WIKI}Päevapaabusilm`, 'https://www.looduskalender.ee/vana/en/node/8012'],
  },
];
