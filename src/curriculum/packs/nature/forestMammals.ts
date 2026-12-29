import { BIO, WIKI, TRACKS, SIGNS, TRACK_BOOK, HUNTERS, type AnimalItem } from './forestAnimal';

export const FOREST_MAMMALS: readonly AnimalItem[] = [
  {
    id: 'mouse',
    species: 'kaelushiir (Apodemus flavicollis)',
    name: { et: 'hiir', en: 'mouse' },
    whose: { et: 'hiire', en: "mouse's" },
    hours: 'any',
    homes: ['stump', 'oldtree', 'stones', 'windthrow', 'leaves', 'mound'],
    home: {
      et: 'Hiire urg on vana kännu all.',
      en: 'The mouse lives in a hole under an old stump.',
    },
    food: { et: 'Hiir sööb pähkleid ja seemneid.', en: 'The mouse eats nuts and seeds.' },
    coldFood: {
      et: 'Talvel sööb hiir pähkleid, mida ta sügisel kogus.',
      en: 'In winter the mouse eats the nuts it stored in autumn.',
    },
    fact: {
      et: 'Mõnikord peidab hiir oma talvevarud linnu pesakasti.',
      en: 'A mouse sometimes hides its winter store in a nest box.',
    },
    moves: {
      et: 'Hiire saba jätab jälgede vahele triibu.',
      en: "The mouse's tail leaves a line between its tracks.",
    },
    family: { young: { et: 'hiirepoeg', en: 'mouse pup' }, word: { et: 'poeg', en: 'pup' } },
    clues: [
      { et: 'Mulle maitsevad seemned.', en: 'I like seeds.' },
      { et: 'Olen pisike ja mul on pikk saba.', en: 'I am tiny and I have a long tail.' },
      { et: 'Närin pähkli sisse ümmarguse augu.', en: 'I gnaw a round hole in a nut.' },
    ],
    sources: [`${BIO}Imetajad/APOFLA2.htm`, SIGNS, 'https://looduskalender.ee/n/en/node/801'],
  },
  {
    id: 'squirrel',
    species: 'orav (Sciurus vulgaris)',
    name: { et: 'orav', en: 'squirrel' },
    whose: { et: 'orava', en: "squirrel's" },
    hours: 'day',
    homes: ['spruce', 'oldtree', 'hollow'],
    home: {
      et: 'Orav ehitab endale okstest pesa kuuse otsa.',
      en: 'The squirrel builds a nest of twigs up in a spruce.',
    },
    food: {
      et: 'Orav sööb pähkleid, marju ja seeni.',
      en: 'The squirrel eats nuts, berries and mushrooms.',
    },
    coldFood: {
      et: 'Talvel sööb orav kõige rohkem kuusekäbide seemneid.',
      en: 'In winter the squirrel eats mostly spruce seeds.',
    },
    fact: {
      et: 'Magades katab orav end sabaga nagu tekiga.',
      en: 'A squirrel sleeps with its tail as a blanket.',
    },
    moves: { et: 'Orav liigub maas ainult hüpates.', en: 'On the ground the squirrel only hops.' },
    family: { young: { et: 'oravapoeg', en: 'squirrel kit' }, word: { et: 'poeg', en: 'kit' } },
    clues: [
      {
        et: 'Mulle maitsevad pähklid, marjad ja seened.',
        en: 'I like nuts, berries and mushrooms.',
      },
      { et: 'Teen endale okstest pesa kuuse otsa.', en: 'I build a nest of twigs up in a spruce.' },
      {
        et: 'Mu saba on suur ja kohev. Magades katan end sellega nagu tekiga.',
        en: 'My tail is big and bushy. When I sleep, it is my blanket.',
      },
    ],
    call: {
      does: { et: 'kädistab', en: 'chatters' },
      says: {
        et: 'Nii tülitsevad isased oravad pulmade ajal.',
        en: 'That is how male squirrels quarrel when they look for a mate.',
      },
      source: 'https://www.looduskalender.ee/n/node/2156',
    },
    sources: [`${BIO}Imetajad/SCIVUL2.htm`, TRACKS, SIGNS],
  },
  {
    id: 'rabbit',
    species: 'valgejänes (Lepus timidus)',
    name: { et: 'jänes', en: 'hare' },
    whose: { et: 'jänese', en: "hare's" },
    hours: 'night',
    homes: ['spruce', 'windthrow', 'hazel', 'berries', 'aspens'],
    home: { et: 'Jänes elab tihedas kuusikus.', en: 'The hare lives in a dense spruce wood.' },
    food: { et: 'Suvel sööb jänes rohtu.', en: 'In summer the hare eats grass.' },
    coldFood: {
      et: 'Talvel närib jänes haava- ja pajukoort.',
      en: 'In winter the hare gnaws the bark of aspens and willows.',
    },
    fact: {
      et: 'Valgejänese kõrvaotsad on ka talvel mustad.',
      en: 'Even in its white winter coat the hare has black ear tips.',
    },
    moves: {
      et: 'Lumel ajab valgejänes tagakäpa varbad laiali.',
      en: 'On snow the mountain hare spreads the toes of its hind feet.',
    },
    family: {
      female: { et: 'emajänes', en: 'jill' },
      young: { et: 'jänesepoeg', en: 'leveret' },
      word: { et: 'poeg', en: 'leveret' },
    },
    clues: [
      { et: 'Suvel söön rohtu.', en: 'In summer I eat grass.' },
      {
        et: 'Talvel närin haava- ja pajukoort.',
        en: 'In winter I gnaw the bark of aspens and willows.',
      },
      {
        et: 'Talvel olen valge ja suvel pruun, aga kõrvaotsad on mul alati mustad.',
        en: 'I am white in winter and brown in summer, but my ear tips are always black.',
      },
    ],
    sources: [`${BIO}Imetajad/valgej2nes2.htm`, TRACKS, SIGNS, `${WIKI}Valgejänes`],
  },
  {
    id: 'fox',
    species: 'rebane (Vulpes vulpes)',
    name: { et: 'rebane', en: 'fox' },
    whose: { et: 'rebase', en: "fox's" },
    hours: 'night',
    homes: ['mound', 'windthrow'],
    home: {
      et: 'Rebase pojad kasvavad suureks maa-aluses urus.',
      en: 'Fox cubs grow up in a den under the ground.',
    },
    food: { et: 'Rebane püüab hiiri ja linde.', en: 'The fox catches mice and birds.' },
    coldFood: {
      et: 'Talvel püüab rebane palju hiiri.',
      en: 'In winter the fox catches a lot of mice.',
    },
    fact: {
      et: 'Rebane hiilib saagile ligi vaikselt nagu kass.',
      en: 'A fox creeps up on its prey as quietly as a cat.',
    },
    moves: { et: 'Rebase jäljerida on sirge.', en: 'A fox leaves its tracks in a straight line.' },
    family: {
      male: { et: 'isarebane', en: 'dog fox' },
      female: { et: 'emarebane', en: 'vixen' },
      young: { et: 'rebasekutsikas', en: 'fox cub' },
      word: { et: 'kutsikas', en: 'cub' },
    },
    clues: [
      { et: 'Püüan hiiri ja linde.', en: 'I catch mice and birds.' },
      {
        et: 'Hiilin saagile ligi vaikselt nagu kass.',
        en: 'I creep up on my prey as quietly as a cat.',
      },
      {
        et: 'Olen koera sugulane. Mul on punakas kasukas ja kohev saba.',
        en: 'I am related to the dog. My coat is red and my tail is bushy.',
      },
    ],
    call: {
      does: { et: 'kiljub', en: 'screams' },
      says: {
        et: 'Talvel, kui rebastel on pulmad, kostab kiljumine kaugele.',
        en: 'In winter, when foxes look for a mate, the screams carry far.',
      },
      source: `${BIO}Imetajad/VULVUL2.htm`,
    },
    sources: [
      `${BIO}Imetajad/VULVUL2.htm`,
      TRACKS,
      'https://dspace.ut.ee/bitstreams/c8b9f159-49f8-4d56-b20c-deeaa188cd52/download',
      `${WIKI}Rebane`,
    ],
  },
  {
    id: 'beaver',
    species: 'kobras (Castor fiber)',
    name: { et: 'kobras', en: 'beaver' },
    whose: { et: 'kopra', en: "beaver's" },
    hours: 'night',
    homes: ['pond'],
    home: {
      et: 'Kobras elab vee ääres ja tema koduuks on vee all.',
      en: 'The beaver lives by the water, and the door of its home is under water.',
    },
    food: {
      et: 'Suvel sööb kobras rohtu ja veetaimi.',
      en: 'In summer the beaver eats grass and water plants.',
    },
    coldFood: {
      et: 'Talvel sööb kobras haava- ja pajukoort.',
      en: 'In winter the beaver eats the bark of aspens and willows.',
    },
    fact: { et: 'Kopra hambad on oranžid.', en: 'A beaver has orange teeth.' },
    moves: {
      et: 'Kopra saba jätab lumele lohisemisjälje.',
      en: "The beaver's tail leaves a drag mark in the snow.",
    },
    family: { young: { et: 'koprapoeg', en: 'beaver kit' }, word: { et: 'poeg', en: 'kit' } },
    clues: [
      { et: 'Elan vee ääres.', en: 'I live by the water.' },
      { et: 'Suvel söön rohtu ja veetaimi.', en: 'In summer I eat grass and water plants.' },
      {
        et: 'Langetan hammastega puid. Mu saba on lai ja lapik.',
        en: 'I fell trees with my teeth. My tail is wide and flat.',
      },
    ],
    // The chapter is on the American beaver; that young European ones beg by voice too, on
    // https://www.wwfost.ch/themen-projekte/artenvielfalt/biber/sg-biberlehrpfad/biberlaute
    call: {
      does: { et: 'vingub', en: 'whines' },
      says: {
        et: 'Kõige rohkem vinguvad koprapojad, kui nad süüa tahavad.',
        en: 'Beaver kits whine the most when they want food.',
      },
      source: 'https://direct.aphis.usda.gov/sites/default/files/baker-and-hill-beaver-chapter.pdf',
    },
    sources: [`${BIO}Imetajad/CASFIB2.htm`, TRACKS, 'https://eelis.ee/getdok/-1095064676', HUNTERS],
  },
  {
    id: 'moose',
    species: 'põder (Alces alces)',
    name: { et: 'põder', en: 'moose' },
    whose: { et: 'põdra', en: "moose's" },
    hours: 'any',
    homes: ['pond', 'aspens', 'birches', 'spruce'],
    home: {
      et: 'Põdrale meeldib niiske mets vee lähedal.',
      en: 'The moose likes a damp forest near water.',
    },
    food: {
      et: 'Suvel sööb põder haava- ja pajulehti.',
      en: 'In summer the moose eats the leaves of aspens and willows.',
    },
    coldFood: {
      et: 'Talvel sööb põder haava- ja pajuoksi.',
      en: 'In winter the moose eats the twigs of aspens and willows.',
    },
    fact: {
      et: 'Mõnikord sukeldub põder vee alla taimi sööma.',
      en: 'A moose sometimes dives to eat plants under water.',
    },
    moves: {
      et: 'Talvel võivad põdrad liikuda väikese rühmana.',
      en: 'In winter moose may go about in a small group.',
    },
    family: {
      male: { et: 'põdrapull', en: 'bull moose' },
      female: { et: 'põdralehm', en: 'cow moose' },
      young: { et: 'põdravasikas', en: 'moose calf' },
      word: { et: 'vasikas', en: 'calf' },
    },
    clues: [
      { et: 'Mulle meeldib niiske mets vee lähedal.', en: 'I like a damp forest near water.' },
      {
        et: 'Suvel söön haava- ja pajulehti.',
        en: 'In summer I eat the leaves of aspens and willows.',
      },
      {
        et: 'Olen meie metsade kõige suurem loom. Minu laps on vasikas.',
        en: 'I am the biggest animal in our forests. My young one is a calf.',
      },
    ],
    call: {
      does: { et: 'oigab', en: 'moans' },
      says: {
        et: 'Nii kutsub põdralehm sügisel pulli enda juurde.',
        en: 'That is how a cow moose calls a bull to her in autumn.',
      },
      source: `${WIKI}Põder`,
    },
    sources: [
      `${BIO}Imetajad/p6der2.htm`,
      TRACKS,
      'https://www.looduskalender.ee/en/node/6295.html',
      `${WIKI}Põder`,
    ],
  },
  {
    id: 'flying-squirrel',
    species: 'lendorav (Pteromys volans)',
    name: { et: 'lendorav', en: 'flying squirrel' },
    whose: { et: 'lendorava', en: "flying squirrel's" },
    hours: 'night',
    homes: ['hollow', 'oldtree'],
    home: {
      et: 'Lendorav elab rähni vanas pesas.',
      en: 'The flying squirrel lives in an old hollow made by a woodpecker.',
    },
    food: {
      et: 'Suvel sööb lendorav kase- ja haavalehti.',
      en: 'In summer the flying squirrel eats birch and aspen leaves.',
    },
    coldFood: {
      et: 'Talvel sööb lendorav kase- ja lepaurbi.',
      en: 'In winter the flying squirrel eats birch and alder catkins.',
    },
    fact: {
      et: 'Lendorav ei lenda päriselt, vaid liugleb puult puule.',
      en: 'A flying squirrel does not really fly. It glides from tree to tree.',
    },
    sign: { et: 'kollased pabulad puu all', en: 'yellow droppings under a tree' },
    family: {
      young: { et: 'lendoravapoeg', en: 'flying squirrel kit' },
      word: { et: 'poeg', en: 'kit' },
    },
    clues: [
      { et: 'Elan rähni vanas pesas.', en: 'I live in an old woodpecker hole.' },
      { et: 'Suvel söön kase- ja haavalehti.', en: 'In summer I eat birch and aspen leaves.' },
      {
        et: 'Liuglen puult puule, aga tiibu mul ei ole.',
        en: 'I glide from tree to tree, but I have no wings.',
      },
    ],
    sources: [
      `${BIO}Imetajad/PTEVOL2.htm`,
      'https://eelis.ee/getdok/1563905875',
      'https://www.metsa.fi/wp-content/uploads/2025/10/lendoravalife_e3_iisaku_naturepath.pdf',
    ],
  },
  {
    id: 'lynx',
    species: 'ilves (Lynx lynx)',
    name: { et: 'ilves', en: 'lynx' },
    whose: { et: 'ilvese', en: "lynx's" },
    hours: 'night',
    homes: ['windthrow', 'mound', 'spruce', 'stones', 'oldtree', 'stump'],
    home: {
      et: 'Ilvese pojad sünnivad peidupaigas puujuurte all.',
      en: 'Lynx kittens are born hidden under the roots of a tree.',
    },
    food: { et: 'Ilves püüab metskitsi ja jäneseid.', en: 'The lynx hunts roe deer and hares.' },
    fact: {
      et: 'Talvel on ilvesel isegi käpaalused karvased.',
      en: "In winter even the soles of a lynx's paws are furry.",
    },
    moves: {
      et: 'Ilvesepere astub sageli üksteise jälgedesse.',
      en: "Lynxes in a family often step in each other's tracks.",
    },
    family: {
      male: { et: 'isailves', en: 'male lynx' },
      female: { et: 'emailves', en: 'female lynx' },
      young: { et: 'ilvesepoeg', en: 'lynx kitten' },
      word: { et: 'poeg', en: 'kitten' },
    },
    clues: [
      { et: 'Püüan metskitsi ja jäneseid.', en: 'I hunt roe deer and hares.' },
      {
        et: 'Talvel on mul isegi käpaalused karvased.',
        en: 'In winter even the soles of my paws are furry.',
      },
      {
        et: 'Olen suur kass ja kõrvade otsas on mul tutid.',
        en: 'I am a big cat with tufts on my ears.',
      },
    ],
    call: {
      does: { et: 'kräunub', en: 'yowls' },
      says: {
        et: 'Kõige rohkem teeb ta seda märtsis, kui ilvestel on pulmad.',
        en: 'It yowls most in March, when lynxes look for a mate.',
      },
      source: `${BIO}Imetajad/FELLYN2.htm`,
    },
    sources: [`${BIO}Imetajad/FELLYN2.htm`, TRACKS, `${WIKI}Ilves`],
  },
  {
    id: 'hedgehog',
    species: 'harilik siil (Erinaceus europaeus)',
    name: { et: 'siil', en: 'hedgehog' },
    whose: { et: 'siili', en: "hedgehog's" },
    months: [4, 10],
    hours: 'night',
    homes: ['leaves', 'stump', 'windthrow', 'stones', 'hazel'],
    home: {
      et: 'Siil magab talveund lehehunnikus.',
      en: 'The hedgehog sleeps through the winter in a pile of leaves.',
    },
    food: {
      et: 'Siil sööb vihmausse, putukaid ja tigusid.',
      en: 'The hedgehog eats earthworms, insects and snails.',
    },
    fact: {
      et: 'Siili okkad on tegelikult kõvaks muutunud karvad.',
      en: "A hedgehog's spines are really hairs that have turned hard.",
    },
    moves: {
      et: 'Siili jäljel on pikkade küüniste märgid.',
      en: "A hedgehog's track shows the marks of its long claws.",
    },
    family: { young: { et: 'siilipoeg', en: 'hoglet' }, word: { et: 'poeg', en: 'hoglet' } },
    clues: [
      { et: 'Söön putukaid ja vihmausse.', en: 'I eat insects and earthworms.' },
      { et: 'Magan talveund lehehunnikus.', en: 'I sleep through the winter in a pile of leaves.' },
      { et: 'Mul on seljas okkad.', en: 'I have spines on my back.' },
    ],
    call: {
      does: { et: 'puhib', en: 'huffs' },
      says: {
        et: 'Siilide pulmas tiirutab isane ümber emase ja emane puhib.',
        en: 'When hedgehogs court, the male circles the female and she huffs.',
      },
      source: `${WIKI}Siil`,
    },
    sources: [
      `${BIO}Imetajad/ERIEUR2.htm`,
      TRACKS,
      'https://www.loodusajakiri.ee/graafik/Aasta-loom-siil.pdf',
    ],
  },
  {
    id: 'bat',
    species: 'suurvidevlane (Nyctalus noctula)',
    name: { et: 'nahkhiir', en: 'bat' },
    whose: { et: 'nahkhiire', en: "bat's" },
    months: [5, 9],
    hours: 'night',
    homes: ['oldtree', 'hollow'],
    home: {
      et: 'Nahkhiir magab päeval vana puu õõnsuses.',
      en: 'The bat sleeps by day in the hollow of an old tree.',
    },
    food: {
      et: 'Õhtul püüab nahkhiir aasa kohal putukaid.',
      en: 'In the evening the bat catches insects over the meadow.',
    },
    fact: {
      et: 'Suurvidevlane on nahkhiir, kes lendab sügisel lõunasse.',
      en: 'The noctule is a bat that flies south in autumn.',
    },
    sign: { et: 'tumedad tiivad õhtutaevas', en: 'dark wings against the evening sky' },
    family: { young: { et: 'nahkhiirepoeg', en: 'bat pup' }, word: { et: 'poeg', en: 'pup' } },
    clues: [
      {
        et: 'Õhtul püüan aasa kohal putukaid.',
        en: 'In the evening I catch insects over the meadow.',
      },
      { et: 'Päeval magan vana puu õõnsuses.', en: 'By day I sleep in the hollow of an old tree.' },
      {
        et: 'Oskan lennata, aga lind ma ei ole. Oma poega toidan piimaga.',
        en: 'I can fly, but I am no bird. I feed my pup milk.',
      },
    ],
    sources: [
      `${BIO}Imetajad/NYCNOC2.htm`,
      'https://www.keskkonnaamet.ee/sites/default/files/documents/2021-05/nahkhiirlaste_tk_lisa1.pdf',
    ],
  },
  {
    id: 'bear',
    species: 'pruunkaru (Ursus arctos)',
    name: { et: 'karu', en: 'bear' },
    whose: { et: 'karu', en: "bear's" },
    months: [4, 10],
    hours: 'any',
    homes: ['windthrow', 'mound', 'spruce'],
    home: {
      et: 'Mõnikord teeb karu oma talvepesa langenud puu alla.',
      en: 'A bear sometimes sleeps through the winter under a fallen tree.',
    },
    food: { et: 'Sügisel sööb karu palju marju.', en: 'In autumn the bear eats a lot of berries.' },
    springFood: {
      et: 'Kevadel sööb karu rohtu ja teisi rohelisi taimi.',
      en: 'In spring the bear eats grass and other green plants.',
    },
    fact: {
      et: 'Karupojad sünnivad jaanuaris, kui ema on taliuinakus.',
      en: "Bear cubs are born in January, in the middle of their mother's winter sleep.",
    },
    moves: {
      et: 'Karu astub maha kogu tallaga.',
      en: 'The bear walks on the whole sole of its foot.',
    },
    family: {
      male: { et: 'isakaru', en: 'male bear' },
      female: { et: 'emakaru', en: 'female bear' },
      young: { et: 'karupoeg', en: 'bear cub' },
      word: { et: 'poeg', en: 'cub' },
    },
    clues: [
      { et: 'Sügisel söön palju marju.', en: 'In autumn I eat a lot of berries.' },
      { et: 'Talve veedan taliuinakus.', en: 'I doze the winter away.' },
      {
        et: 'Olen suur ja pruun. Minu pojad sünnivad keset talve.',
        en: 'I am big and brown. My cubs are born in the middle of winter.',
      },
    ],
    sources: [
      `${BIO}Imetajad/URSARC2.htm`,
      TRACKS,
      'https://dspace.ut.ee/bitstreams/0b407224-b990-465c-9029-e46dc9cd5476/download',
      HUNTERS,
    ],
  },
  {
    id: 'wolf',
    species: 'hunt (Canis lupus)',
    name: { et: 'hunt', en: 'wolf' },
    whose: { et: 'hundi', en: "wolf's" },
    hours: 'night',
    homes: ['windthrow', 'mound', 'oldtree'],
    home: {
      et: 'Hundi pojad sünnivad urus või tuulemurrus.',
      en: 'Wolf pups are born in a den or among fallen trees.',
    },
    food: {
      et: 'Hunt sööb metskitsi, metssigu ja põtru.',
      en: 'The wolf eats roe deer, wild boar and moose.',
    },
    coldFood: {
      et: 'Talvel sööb hunt metskitsi ja jäneseid.',
      en: 'In winter the wolf eats roe deer and hares.',
    },
    fact: { et: 'Koerad põlvnevad huntidest.', en: 'Dogs are descended from wolves.' },
    moves: {
      et: 'Hundid astuvad sageli üksteise jälgedesse.',
      en: "Wolves often step in each other's tracks.",
    },
    family: {
      male: { et: 'isahunt', en: 'male wolf' },
      female: { et: 'emahunt', en: 'female wolf' },
      young: { et: 'hundikutsikas', en: 'wolf pup' },
      word: { et: 'kutsikas', en: 'pup' },
    },
    clues: [
      {
        et: 'Minu pojad sünnivad urus või tuulemurrus.',
        en: 'My young are born in a den or among fallen trees.',
      },
      { et: 'Me astume sageli üksteise jälgedesse.', en: "We often step in each other's tracks." },
      { et: 'Koerad põlvnevad meist.', en: 'Dogs are descended from us.' },
    ],
    call: {
      does: { et: 'ulub', en: 'howls' },
      says: { et: 'Nii kutsub ta oma karja kokku.', en: 'That is how it calls its pack together.' },
      source: 'https://docs.google.com/document/d/1MT82fB-nzTSAMJu43ba2RD1B6-bWL8pAxRYCF6HTCao/',
    },
    sources: [`${BIO}Imetajad/hunt2.htm`, `${WIKI}Hunt`, TRACK_BOOK, TRACKS],
  },
  {
    id: 'boar',
    species: 'metssiga (Sus scrofa)',
    name: { et: 'metssiga', en: 'wild boar' },
    whose: { et: 'metssea', en: "wild boar's" },
    hours: 'night',
    homes: ['spruce', 'pond'],
    home: {
      et: 'Päeval puhkab metssiga tihedas kuusikus.',
      en: 'By day the wild boar rests in a dense spruce wood.',
    },
    food: {
      et: 'Metssiga tuhnib maa seest juuri ja putukaid.',
      en: 'The wild boar digs up roots and insects with its snout.',
    },
    coldFood: {
      et: 'Talvel sööb metssiga palju tammetõrusid.',
      en: 'In winter the wild boar eats a lot of acorns.',
    },
    fact: {
      et: 'Metsseapõrsad on esimestel kuudel triibulised.',
      en: 'Wild boar piglets are striped for their first months.',
    },
    moves: { et: 'Metssead liiguvad enamasti karjas.', en: 'Wild boar mostly move in a herd.' },
    family: {
      male: { et: 'kult', en: 'boar' },
      female: { et: 'emis', en: 'sow' },
      young: { et: 'põrsas', en: 'piglet' },
      word: { et: 'põrsas', en: 'piglet' },
    },
    clues: [
      { et: 'Päeval puhkan tihedas kuusikus.', en: 'By day I rest in a dense spruce wood.' },
      { et: 'Talvel söön palju tammetõrusid.', en: 'In winter I eat a lot of acorns.' },
      {
        et: 'Tuhnin maa seest juuri. Minu lapsed on triibulised põrsad.',
        en: 'I dig up roots with my snout. My young are striped piglets.',
      },
    ],
    call: {
      does: { et: 'ruigab', en: 'squeals' },
      says: {
        et: 'Kui metssead tülitsevad, on nende ruigamist kaugele kuulda.',
        en: 'When wild boar quarrel, their squealing can be heard far away.',
      },
      source: 'https://sakala.postimees.ee/982382/metssead-havitavad-mulgimaa-maisipolde',
    },
    sources: [`${BIO}Imetajad/metssiga2.htm`, `${WIKI}Metssiga`, TRACK_BOOK, TRACKS],
  },
  {
    id: 'roe-deer',
    species: 'metskits (Capreolus capreolus)',
    name: { et: 'metskits', en: 'roe deer' },
    whose: { et: 'metskitse', en: "roe deer's" },
    hours: 'day',
    homes: ['meadow', 'berries'],
    home: {
      et: 'Metskitse talled peidavad end kõrges rohus.',
      en: 'Roe deer fawns hide in the tall grass.',
    },
    food: { et: 'Suvel sööb metskits rohtu.', en: 'In summer the roe deer eats grass.' },
    coldFood: {
      et: 'Talvel sööb metskits mustikavarsi ja noori oksi.',
      en: 'In winter the roe deer eats bilberry stems and young twigs.',
    },
    fact: {
      et: 'Metskitse tagumikul on valge laik, mida nimetatakse sabapeegliks.',
      en: 'The roe deer has a white patch on its bottom.',
    },
    moves: {
      et: 'Talvel võivad metskitsed liikuda mitmekesi koos.',
      en: 'In winter roe deer may go about in small groups.',
    },
    family: {
      male: { et: 'sokk', en: 'buck' },
      female: { et: 'kits', en: 'doe' },
      young: { et: 'kitsetall', en: 'fawn' },
      word: { et: 'tall', en: 'fawn' },
    },
    clues: [
      { et: 'Suvel söön rohtu.', en: 'In summer I eat grass.' },
      {
        et: 'Minu lapsed on talled ja nad peidavad end kõrges rohus.',
        en: 'My young are fawns and they hide in the tall grass.',
      },
      {
        et: 'Olen hirve väike sugulane. Mu tagumikul on valge laik, mida nimetatakse sabapeegliks.',
        en: "I am the red deer's little cousin. I have a white patch on my bottom.",
      },
    ],
    call: {
      does: { et: 'haugub', en: 'barks' },
      says: { et: 'Nii hoiatab ta teisi kitsi.', en: 'That is how it warns other roe deer.' },
      source: 'https://www.looduskalender.ee/n/node/2365',
    },
    sources: [`${BIO}Imetajad/metskits2.htm`, HUNTERS, TRACK_BOOK, TRACKS],
  },
  {
    id: 'marten',
    species: 'metsnugis (Martes martes)',
    name: { et: 'metsnugis', en: 'pine marten' },
    whose: { et: 'metsnugise', en: "pine marten's" },
    hours: 'night',
    homes: ['hollow', 'oldtree', 'windthrow'],
    home: {
      et: 'Metsnugis poeb peitu vana puu õõnsusse.',
      en: 'The pine marten hides in the hollow of an old tree.',
    },
    food: {
      et: 'Metsnugis püüab hiiri ja oravaid.',
      en: 'The pine marten catches mice and squirrels.',
    },
    fact: {
      et: 'Metsnugis oskab hüpata puult puule.',
      en: 'The pine marten can leap from tree to tree.',
    },
    moves: {
      et: 'Metsnugis hüppab ja jätab jäljed paarikaupa.',
      en: 'The pine marten bounds and leaves its tracks in pairs.',
    },
    family: { young: { et: 'nugisepoeg', en: 'marten kit' }, word: { et: 'poeg', en: 'kit' } },
    clues: [
      { et: 'Poen peitu vana puu õõnsusse.', en: 'I hide in the hollow of an old tree.' },
      { et: 'Püüan hiiri ja oravaid.', en: 'I catch mice and squirrels.' },
      {
        et: 'Hüppan puult puule. Mu kurgualune on kollakas.',
        en: 'I leap from tree to tree. My throat is yellowish.',
      },
    ],
    sources: [`${WIKI}Metsnugis`, TRACK_BOOK, TRACKS],
  },
  {
    id: 'badger',
    species: 'mäger (Meles meles)',
    name: { et: 'mäger', en: 'badger' },
    whose: { et: 'mägra', en: "badger's" },
    months: [3, 11],
    hours: 'night',
    homes: ['mound'],
    home: {
      et: 'Mäger elab suures urus, mille ta ise kaevab.',
      en: 'The badger lives in a large sett that it digs itself.',
    },
    food: {
      et: 'Mäger sööb vihmausse, marju ja konni.',
      en: 'The badger eats earthworms, berries and frogs.',
    },
    fact: {
      et: 'Vanas mägralinnakus võib olla üle saja sissepääsu.',
      en: 'An old badger sett can have over a hundred entrances.',
    },
    moves: { et: 'Mägra jäljes on näha viis varvast.', en: "A badger's track shows five toes." },
    family: { young: { et: 'mägrapoeg', en: 'badger cub' }, word: { et: 'poeg', en: 'cub' } },
    clues: [
      { et: 'Söön vihmausse, marju ja konni.', en: 'I eat earthworms, berries and frogs.' },
      { et: 'Kaevan endale ise suure uru.', en: 'I dig a large den myself.' },
      { et: 'Mu pea on valge, mustade triipudega.', en: 'My head is white with black stripes.' },
    ],
    sources: [`${WIKI}Mäger`, `${BIO}Imetajad/MELMEL2.htm`, TRACK_BOOK, TRACKS],
  },
  {
    id: 'raccoon-dog',
    species: 'kährikkoer (Nyctereutes procyonoides)',
    name: { et: 'kährik', en: 'raccoon dog' },
    whose: { et: 'kähriku', en: "raccoon dog's" },
    months: [3, 11],
    hours: 'night',
    homes: ['mound', 'oldtree', 'pond'],
    home: {
      et: 'Kährik kolib sageli mägra tühja urgu.',
      en: "The raccoon dog often moves into a badger's empty sett.",
    },
    food: {
      et: 'Kährik sööb hiiri, konni ja marju.',
      en: 'The raccoon dog eats mice, frogs and berries.',
    },
    fact: {
      et: 'Kährik on koera sugulastest ainus, kes jääb taliuinakusse.',
      en: 'Of all the dog family only the raccoon dog dozes the winter away.',
    },
    moves: {
      et: 'Kähriku jäljerida on korrapäratu.',
      en: "The raccoon dog's line of tracks is uneven.",
    },
    family: {
      young: { et: 'kährikukutsikas', en: 'raccoon dog pup' },
      word: { et: 'kutsikas', en: 'pup' },
    },
    clues: [
      { et: 'Söön hiiri, konni ja marju.', en: 'I eat mice, frogs and berries.' },
      { et: 'Kolin sageli mägra tühja urgu.', en: "I often move into a badger's empty sett." },
      {
        et: 'Olen koera sugulane, aga jään taliuinakusse nagu karu.',
        en: 'I am related to the dog, but I doze the winter away like a bear.',
      },
    ],
    sources: [`${WIKI}Kährikkoer`, `${BIO}Imetajad/k2hrik2.htm`, TRACK_BOOK, TRACKS],
  },
  {
    id: 'otter',
    species: 'saarmas (Lutra lutra)',
    name: { et: 'saarmas', en: 'otter' },
    whose: { et: 'saarma', en: "otter's" },
    hours: 'night',
    homes: ['pond'],
    home: {
      et: 'Saarma urg on vee ääres kaldas.',
      en: "The otter's den, called a holt, is in the bank by the water.",
    },
    food: { et: 'Saarmas püüab kalu ja konni.', en: 'The otter catches fish and frogs.' },
    coldFood: {
      et: 'Talvel püüab saarmas kalu seal, kus vesi ei ole jäätunud.',
      en: 'In winter the otter catches fish where the water has not frozen.',
    },
    fact: {
      et: 'Kui saarmas ujub, paistavad veest ainult nina ja silmad.',
      en: 'When an otter swims, only its nose and eyes show above the water.',
    },
    moves: {
      et: 'Sügavasse lumme jätab saarmas kehaga vao.',
      en: 'In deep snow the otter leaves a furrow with its body.',
    },
    family: { young: { et: 'saarmapoeg', en: 'otter cub' }, word: { et: 'poeg', en: 'cub' } },
    clues: [
      { et: 'Minu urg on vee ääres kaldas.', en: 'My den is in the bank by the water.' },
      { et: 'Püüan kalu ja konni.', en: 'I catch fish and frogs.' },
      {
        et: 'Sukeldun kalade järele. Kui ma ujun, paistavad veest ainult nina ja silmad.',
        en: 'I dive for fish. When I swim, only my nose and eyes show above the water.',
      },
    ],
    // It whistles mostly by night (1891 of 1963 whistles):
    // https://www.parcs.ch/wpz/pdf_public/2021/41672_20210225_180019_masterarbeit_dominik_del_castillo_2019.pdf
    call: {
      does: { et: 'piiksub', en: 'peeps' },
      says: {
        et: 'Nii hüüavad saarmaema ja pojad üksteist.',
        en: 'That is how an otter mother and her cubs call to each other.',
      },
      source:
        'https://www.bioacoustics.info/article/acoustic-communication-and-related-behaviour-captive-european-otters-lutra-lutra-abstract',
    },
    sources: [`${BIO}Imetajad/LUTLUT2.htm`, TRACK_BOOK, TRACKS, `${WIKI}Saarmas`],
  },
  {
    id: 'stoat',
    species: 'kärp (Mustela erminea)',
    name: { et: 'kärp', en: 'stoat' },
    whose: { et: 'kärbi', en: "stoat's" },
    hours: 'day',
    homes: ['windthrow', 'mound', 'pond', 'meadow'],
    home: {
      et: 'Tormi ajal poeb kärp tuulemurdu peitu.',
      en: 'In a storm the stoat hides among fallen trees.',
    },
    food: {
      et: 'Kärp püüab hiiri ja teisi väikseid loomi.',
      en: 'The stoat catches mice and other small animals.',
    },
    fact: {
      et: 'Talvel on kärp valge, aga sabaots jääb mustaks.',
      en: 'In winter the stoat is white, but the tip of its tail stays black.',
    },
    moves: {
      et: 'Kärp hüppab ja jätab jäljed paarikaupa.',
      en: 'The stoat bounds and leaves its tracks in pairs.',
    },
    family: { young: { et: 'kärbipoeg', en: 'stoat kit' }, word: { et: 'poeg', en: 'kit' } },
    clues: [
      { et: 'Püüan hiiri ja teisi väikseid loomi.', en: 'I catch mice and other small animals.' },
      { et: 'Tormi ajal poen tuulemurdu peitu.', en: 'In a storm I hide among fallen trees.' },
      {
        et: 'Talvel olen valge, aga sabaots jääb mul mustaks.',
        en: 'In winter I am white, but the tip of my tail stays black.',
      },
    ],
    sources: [`${BIO}Imetajad/MUSERM2.htm`, `${WIKI}Kärp`, TRACK_BOOK, TRACKS],
  },
  {
    id: 'mole',
    species: 'mutt (Talpa europaea)',
    name: { et: 'mutt', en: 'mole' },
    whose: { et: 'muti', en: "mole's" },
    hours: 'day',
    homes: ['mound', 'meadow'],
    home: {
      et: 'Mutt elab maa all käikudes, mida ta ise kaevab.',
      en: 'The mole lives underground in tunnels that it digs itself.',
    },
    food: { et: 'Mutt sööb kõige rohkem vihmausse.', en: 'The mole eats mostly earthworms.' },
    coldFood: {
      et: 'Talvel sööb mutt sügisel kogutud vihmausse.',
      en: 'In winter the mole eats earthworms it gathered in autumn.',
    },
    fact: {
      et: 'Mutt ei maga talveund, vaid tegutseb talvel sügavates käikudes, kus maa ei külmu.',
      en: 'The mole does not sleep through the winter. It is busy in deep tunnels where the ground does not freeze.',
    },
    family: { young: { et: 'mutipoeg', en: 'mole pup' }, word: { et: 'poeg', en: 'pup' } },
    clues: [
      { et: 'Talveund ma ei maga.', en: 'I do not sleep through the winter.' },
      { et: 'Söön kõige rohkem vihmausse.', en: 'I eat mostly earthworms.' },
      {
        et: 'Elan maa all käikudes, mida ma ise kaevan.',
        en: 'I live underground in tunnels that I dig myself.',
      },
    ],
    sources: [`${BIO}Imetajad/TALEUR2.htm`],
  },
  {
    id: 'red-deer',
    species: 'punahirv (Cervus elaphus)',
    name: { et: 'punahirv', en: 'red deer' },
    whose: { et: 'punahirve', en: "red deer's" },
    hours: 'day',
    homes: ['aspens', 'birches', 'meadow', 'hazel'],
    home: {
      et: 'Punahirv leiab varju tihedas lehtmetsas.',
      en: 'The red deer finds shelter where leafy trees grow thick.',
    },
    food: { et: 'Suvel sööb punahirv rohtu.', en: 'In summer the red deer eats grass.' },
    coldFood: {
      et: 'Talvel sööb punahirv puude oksi ja koort.',
      en: 'In winter the red deer eats twigs and bark.',
    },
    fact: {
      et: 'Punahirve vasikas sünnib valgetäpilisena.',
      en: 'A red deer calf is born with white spots.',
    },
    moves: {
      et: 'Punahirved liiguvad sageli mitmekesi.',
      en: 'Red deer often go about in groups.',
    },
    family: {
      male: { et: 'hirvepull', en: 'stag' },
      female: { et: 'hirvelehm', en: 'hind' },
      young: { et: 'hirvevasikas', en: 'red deer calf' },
      word: { et: 'vasikas', en: 'calf' },
    },
    clues: [
      { et: 'Suvel söön rohtu.', en: 'In summer I eat grass.' },
      { et: 'Talvel söön puude oksi ja koort.', en: 'In winter I eat twigs and bark.' },
      {
        et: 'Olen metskitsest palju suurem. Minu vasikas sünnib valgetäpilisena.',
        en: 'I am much bigger than a roe deer. My calf is born with white spots.',
      },
    ],
    call: {
      does: { et: 'möirgab', en: 'roars' },
      says: {
        et: 'Nii näitab hirvepull sügisel, kui tugev ta on.',
        en: 'That is how a stag shows off his strength in autumn.',
      },
      source: `${WIKI}Punahirv`,
    },
    sources: [`${BIO}Imetajad/punahirv2.htm`, TRACK_BOOK, TRACKS],
  },
];
