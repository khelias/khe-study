import { BIO, WIKI, TRACKS, SIGNS, TRACK_BOOK, HUNTERS, type AnimalItem } from './forestAnimal';

export const FOREST_BIRDS: readonly AnimalItem[] = [
  {
    id: 'woodpecker',
    species: 'suur-kirjurähn (Dendrocopos major)',
    name: { et: 'rähn', en: 'woodpecker' },
    whose: { et: 'rähni', en: "woodpecker's" },
    hours: 'day',
    homes: ['oldtree', 'hollow', 'aspens', 'birches'],
    home: {
      et: 'Rähn raiub endale pesa vana puu sisse.',
      en: 'The woodpecker carves its nest into an old tree.',
    },
    food: {
      et: 'Suvel otsib rähn vanast puust putukaid.',
      en: 'In summer the woodpecker looks for insects in an old tree.',
    },
    coldFood: {
      et: 'Talvel sööb rähn kõige rohkem käbide seemneid.',
      en: 'In winter the woodpecker eats mostly seeds from cones.',
    },
    fact: {
      et: 'Rähn surub käbi puuprakku kinni ja toksib seemned välja.',
      en: 'A woodpecker wedges a cone into a crack and pecks out the seeds.',
    },
    sign: { et: 'puuprakku surutud käbi', en: 'a cone wedged into a crack' },
    family: {
      young: { et: 'rähnipoeg', en: 'woodpecker chick' },
      word: { et: 'poeg', en: 'chick' },
    },
    clues: [
      { et: 'Suvel söön putukaid.', en: 'In summer I eat insects.' },
      { et: 'Talvel nokin käbidest seemneid.', en: 'In winter I peck seeds out of cones.' },
      {
        et: 'Toksin nokaga vastu puutüve ja raiun sinna endale pesa.',
        en: 'I hammer on a tree with my beak and carve my nest inside it.',
      },
    ],
    call: {
      does: { et: 'trummeldab', en: 'drums' },
      says: {
        et: 'Ta taob nokaga vastu puud, et teised kuuleksid: see mets on minu!',
        en: 'It hammers on a tree with its beak to tell the others: this forest is mine!',
      },
      source: 'https://sakala.postimees.ee/235301/ule-linna-rahn-tekitas-voimsat-nokaporinat',
    },
    sources: [
      `${BIO}Linnud/DENMAJ2.htm`,
      SIGNS,
      'https://www.looduskalender.ee/vana/en/node/6468.html',
    ],
  },
  {
    id: 'owl',
    species: 'kodukakk (Strix aluco)',
    name: { et: 'kakk', en: 'owl' },
    whose: { et: 'kaku', en: "owl's" },
    hours: 'night',
    homes: ['oldtree', 'hollow'],
    home: {
      et: 'Kaku pesa on vana puu suures õõnsuses.',
      en: 'The owl nests in the large hollow of an old tree.',
    },
    food: { et: 'Kakk püüab öösel hiiri.', en: 'The owl catches mice at night.' },
    fact: {
      et: 'Kakk neelab hiire tervelt alla, kuid karvad ja luud oksendab ta pärast välja.',
      en: 'An owl swallows a mouse whole and later coughs up the fur and bones.',
    },
    sign: { et: 'karvadest ja luudest tomp', en: 'a pellet of fur and bones' },
    family: { young: { et: 'kakupoeg', en: 'owlet' }, word: { et: 'poeg', en: 'owlet' } },
    clues: [
      { et: 'Minu pesa on vana puu õõnsuses.', en: 'My nest is in the hollow of an old tree.' },
      { et: 'Öösel püüan hiiri.', en: 'At night I catch mice.' },
      {
        et: 'Olen öölind ja neelan hiire tervelt alla.',
        en: 'I am a night bird and I swallow a mouse whole.',
      },
    ],
    call: {
      does: { et: 'huikab', en: 'hoots' },
      says: {
        et: 'Nii annab ta teistele teada: siin elan mina!',
        en: 'That is how it tells the others: I live here!',
      },
      source: 'https://www.looduskalender.ee/n/node/4161',
    },
    sources: [
      `${BIO}Linnud/STRALU2.htm`,
      SIGNS,
      'https://hirundo.eoy.ee/file_download/302/Hirundo_2-2002_2.pdf',
    ],
  },
  {
    id: 'duck',
    species: 'sinikael-part (Anas platyrhynchos)',
    name: { et: 'part', en: 'duck' },
    whose: { et: 'pardi', en: "duck's" },
    months: [3, 11],
    hours: 'any',
    homes: ['pond', 'meadow'],
    home: { et: 'Part elab vee peal ja vee ääres.', en: 'The duck lives on and by the water.' },
    food: { et: 'Part sööb veetaimi ja seemneid.', en: 'The duck eats water plants and seeds.' },
    fact: {
      et: 'Kui pardipojad on koorunud, lähevad nad vette ega tule enam pessa tagasi.',
      en: 'Newly hatched ducklings go to the water and never return to the nest.',
    },
    moves: { et: 'Pardi varvaste vahel on ujunahk.', en: 'The duck has webbed feet.' },
    family: {
      male: { et: 'isapart', en: 'drake' },
      female: { et: 'emapart', en: 'duck' },
      young: { et: 'pardipoeg', en: 'duckling' },
      word: { et: 'poeg', en: 'duckling' },
    },
    clues: [
      { et: 'Söön veetaimi ja seemneid.', en: 'I eat water plants and seeds.' },
      { et: 'Kui tiik jäätub, lendan ära.', en: 'When the pond freezes, I fly away.' },
      {
        et: 'Olen lind ja ujun tiigil. Mul on varvaste vahel ujunahk.',
        en: 'I am a bird and I swim on the pond. I have webbed feet.',
      },
    ],
    call: {
      does: { et: 'prääksub', en: 'quacks' },
      says: {
        et: 'Nii teeb emapart. Isapardi hääl on teistsugune.',
        en: 'Only the female quacks like this. The drake sounds different.',
      },
      source: `${WIKI}Sinikael-part`,
    },
    sources: [`${BIO}Linnud/ANAPLA2.htm`, TRACKS, `${WIKI}Sinikael-part`, HUNTERS],
  },
  {
    id: 'tit',
    species: 'rasvatihane (Parus major)',
    name: { et: 'rasvatihane', en: 'great tit' },
    whose: { et: 'rasvatihase', en: "great tit's" },
    hours: 'day',
    homes: ['hollow', 'oldtree', 'aspens', 'birches'],
    home: { et: 'Rasvatihane teeb pesa puuõõnsusse.', en: 'The great tit nests in a tree hollow.' },
    food: { et: 'Suvel sööb rasvatihane putukaid.', en: 'In summer the great tit eats insects.' },
    coldFood: {
      et: 'Talvel sööb rasvatihane seemneid ja marju.',
      en: 'In winter the great tit eats seeds and berries.',
    },
    fact: {
      et: 'Päikeselise ilmaga vilistab rasvatihane juba jaanuaris.',
      en: 'On a sunny day the great tit whistles as early as January.',
    },
    family: {
      young: { et: 'tihasepoeg', en: 'great tit chick' },
      word: { et: 'poeg', en: 'chick' },
    },
    clues: [
      { et: 'Teen pesa puuõõnsusse.', en: 'I nest in a tree hollow.' },
      {
        et: 'Suvel söön putukaid, talvel seemneid.',
        en: 'In summer I eat insects and in winter seeds.',
      },
      {
        et: 'Mu kõht on kollane. Päikeselise ilmaga vilistan juba jaanuaris.',
        en: 'My belly is yellow. On a sunny day I whistle as early as January.',
      },
    ],
    call: {
      does: { et: 'laulab', en: 'sings' },
      says: {
        et: 'Tii-ta, tii-ta! Ta hakkab laulma juba enne päikesetõusu.',
        en: 'Tea-cher, tea-cher! It starts to sing even before sunrise.',
      },
      source: 'https://www.eoy.ee/rasvatihane/tihased/rasvatihane.html',
    },
    sources: [`${BIO}Linnud/PARMAJ2.htm`, `${WIKI}Rasvatihane`],
  },
  {
    id: 'bullfinch',
    species: 'leevike (Pyrrhula pyrrhula)',
    name: { et: 'leevike', en: 'bullfinch' },
    whose: { et: 'leevikese', en: "bullfinch's" },
    hours: 'day',
    homes: ['spruce'],
    home: {
      et: 'Leevike ehitab pesa madala kuuse otsa.',
      en: 'The bullfinch builds its nest in a low spruce.',
    },
    food: {
      et: 'Leevike sööb seemneid ja puude pungi.',
      en: 'The bullfinch eats seeds and the buds of trees.',
    },
    fact: {
      et: 'Erepunase kõhuga on ainult isane leevike.',
      en: 'Only the male bullfinch has a bright red breast.',
    },
    family: {
      young: { et: 'leevikesepoeg', en: 'bullfinch chick' },
      word: { et: 'poeg', en: 'chick' },
    },
    clues: [
      { et: 'Ehitan pesa madala kuuse otsa.', en: 'I build my nest in a low spruce.' },
      { et: 'Söön seemneid ja puude pungi.', en: 'I eat seeds and the buds of trees.' },
      {
        et: 'Mul on must pealagi. Meie isastel on erepunane kõht.',
        en: 'The top of my head is black. Our males have a bright red breast.',
      },
    ],
    call: {
      does: { et: 'vilistab', en: 'whistles' },
      says: { et: 'Ta vile on nukker: püü, püü.', en: 'Its whistle is sad: pew, pew.' },
      source: 'https://www.looduskalender.ee/n/node/5380',
    },
    sources: [`${BIO}Linnud/PYRPYR2.htm`, `${WIKI}Leevike`],
  },
  {
    id: 'capercaillie',
    species: 'metsis (Tetrao urogallus)',
    name: { et: 'metsis', en: 'capercaillie' },
    whose: { et: 'metsise', en: "capercaillie's" },
    hours: 'day',
    homes: ['berries', 'oldtree'],
    home: {
      et: 'Metsise pesa on maas mustikapuhmaste vahel.',
      en: 'The capercaillie nests on the ground among bilberry bushes.',
    },
    food: {
      et: 'Suvel sööb metsis mustikaid ja noori lehti.',
      en: 'In summer the capercaillie eats bilberries and young leaves.',
    },
    coldFood: {
      et: 'Talvel sööb metsis peamiselt männiokkaid.',
      en: 'In winter the capercaillie eats mostly pine needles.',
    },
    fact: {
      et: 'Kevadel ajab isane metsis saba lehvikuna laiali.',
      en: 'In spring the male capercaillie spreads his tail like a fan.',
    },
    moves: {
      et: 'Metsise jälg on umbes kümme sentimeetrit pikk.',
      en: "A capercaillie's track is about ten centimetres long.",
    },
    family: {
      male: { et: 'metsisekukk', en: 'cock' },
      female: { et: 'metsisekana', en: 'hen' },
      young: { et: 'metsisetibu', en: 'capercaillie chick' },
      word: { et: 'tibu', en: 'chick' },
    },
    clues: [
      {
        et: 'Minu pesa on maas mustikapuhmaste vahel.',
        en: 'My nest is on the ground among bilberry bushes.',
      },
      { et: 'Talvel söön peamiselt männiokkaid.', en: 'In winter I eat mostly pine needles.' },
      {
        et: 'Kevadel ajavad meie kuked saba lehvikuna laiali.',
        en: 'In spring our cocks spread their tails like fans.',
      },
    ],
    sources: [`${BIO}Linnud/TETURO2.htm`, `${WIKI}Metsis`, HUNTERS, TRACK_BOOK],
  },
  {
    id: 'raven',
    species: 'ronk (Corvus corax)',
    name: { et: 'ronk', en: 'raven' },
    whose: { et: 'ronga', en: "raven's" },
    hours: 'day',
    homes: ['spruce'],
    home: {
      et: 'Ronk teeb pesa okasmetsa, kõrgele puu otsa.',
      en: 'The raven nests high in a tree among pines and spruces.',
    },
    food: {
      et: 'Ronk sööb peaaegu kõike, ka hiiri ja putukaid.',
      en: 'The raven eats almost anything, mice and insects too.',
    },
    fact: {
      et: 'Ronka on nähtud isegi Everestil, maailma kõrgeimal mäel.',
      en: 'Ravens have even been seen on Everest, the highest mountain in the world.',
    },
    family: { young: { et: 'rongapoeg', en: 'raven chick' }, word: { et: 'poeg', en: 'chick' } },
    clues: [
      { et: 'Söön peaaegu kõike.', en: 'I eat almost anything.' },
      { et: 'Teen pesa kõrgele puu otsa.', en: 'I nest high in a tree.' },
      {
        et: 'Olen üleni must. Mind on nähtud isegi maailma kõrgeimal mäel.',
        en: 'I am black all over. I have even been seen on the highest mountain in the world.',
      },
    ],
    call: {
      does: { et: 'kronksub', en: 'croaks' },
      says: {
        et: 'Mängides oskab ta ka kõlavalt klonksuda.',
        en: 'When it plays, it can also make a ringing clonk.',
      },
      source: 'https://www.looduskalender.ee/n/node/4497',
    },
    sources: [`${BIO}Linnud/CORRAX2.htm`, `${WIKI}Ronk`],
  },
  {
    id: 'jay',
    species: 'pasknäär (Garrulus glandarius)',
    name: { et: 'pasknäär', en: 'jay' },
    whose: { et: 'pasknääri', en: "jay's" },
    hours: 'day',
    homes: ['spruce'],
    home: { et: 'Pasknäär teeb pesa kuuse otsa.', en: 'The jay nests in a spruce.' },
    food: {
      et: 'Suvel sööb pasknäär peamiselt putukaid.',
      en: 'In summer the jay eats mostly insects.',
    },
    coldFood: {
      et: 'Talvel kaevab pasknäär peidetud tõrud lume alt välja.',
      en: 'In winter the jay digs its hidden acorns out from under the snow.',
    },
    fact: {
      et: 'Osa pasknääri peidetud tõrudest jääb leidmata ja hakkab kevadel idanema.',
      en: 'The jay never finds some of the acorns it hid, and they sprout in spring.',
    },
    family: { young: { et: 'pasknääripoeg', en: 'jay chick' }, word: { et: 'poeg', en: 'chick' } },
    clues: [
      { et: 'Teen pesa kuuse otsa.', en: 'I nest in a spruce.' },
      { et: 'Suvel söön peamiselt putukaid.', en: 'In summer I eat mostly insects.' },
      {
        et: 'Peidan tammetõrusid ja kaevan need talvel lume alt välja.',
        en: 'I hide acorns and dig them out from under the snow in winter.',
      },
    ],
    call: {
      does: { et: 'krääksub', en: 'screeches' },
      says: { et: 'Nii hoiatab ta teisi ohu eest.', en: 'That is how it warns others of danger.' },
      source: 'https://www.looduskalender.ee/vana/node/10058.html',
    },
    sources: [`${BIO}Linnud/GARGLA2.htm`],
  },
  {
    id: 'crane',
    species: 'sookurg (Grus grus)',
    name: { et: 'sookurg', en: 'crane' },
    whose: { et: 'sookure', en: "crane's" },
    months: [3, 9],
    hours: 'day',
    homes: ['pond', 'meadow'],
    home: {
      et: 'Sookurg teeb pesa sohu või järve äärde.',
      en: 'The crane nests in a bog or by a lake.',
    },
    food: {
      et: 'Sookurg sööb marju, seemneid ja konni.',
      en: 'The crane eats berries, seeds and frogs.',
    },
    fact: {
      et: 'Mõnel sügisõhtul koguneb Matsalu lahele ööbima kuni 20 000 sookurge.',
      en: 'On some autumn evenings up to 20,000 cranes gather to sleep at Matsalu Bay.',
    },
    family: { young: { et: 'kurepoeg', en: 'crane chick' }, word: { et: 'poeg', en: 'chick' } },
    clues: [
      { et: 'Söön marju, seemneid ja konni.', en: 'I eat berries, seeds and frogs.' },
      { et: 'Teen pesa sohu või järve äärde.', en: 'I nest in a bog or by a lake.' },
      {
        et: 'Mul on pikad jalad. Sügisel koguneb meid Matsalu lahele tuhandeid.',
        en: 'I have long legs. In autumn thousands of us gather at Matsalu Bay.',
      },
    ],
    call: {
      does: { et: 'kruugutab', en: 'trumpets' },
      says: {
        et: 'Hommikuti hüüavad isa- ja emakurg koos: see koht on meie!',
        en: 'In the morning the father and mother crane call together: this place is ours!',
      },
      source: 'https://novaator.err.ee/1085734/sookurgede-laulu-saladus-peitub-sunkroonsuses',
    },
    sources: [`${BIO}Linnud/GRUGRU2.htm`, `${WIKI}Sookurg`],
  },
  {
    id: 'cuckoo',
    species: 'kägu (Cuculus canorus)',
    name: { et: 'kägu', en: 'cuckoo' },
    whose: { et: 'käo', en: "cuckoo's" },
    months: [5, 8],
    hours: 'day',
    homes: ['pond'],
    home: { et: 'Kägu elab vee ääres tihnikus.', en: 'The cuckoo lives in thickets by the water.' },
    food: {
      et: 'Kägu sööb karvaseid liblikaröövikuid.',
      en: 'The cuckoo eats hairy caterpillars.',
    },
    fact: {
      et: 'Kägu muneb oma munad teiste lindude pesadesse.',
      en: "The cuckoo lays its eggs in other birds' nests.",
    },
    family: {
      male: { et: 'isakägu', en: 'male cuckoo' },
      female: { et: 'emakägu', en: 'female cuckoo' },
      young: { et: 'käopoeg', en: 'cuckoo chick' },
      word: { et: 'poeg', en: 'chick' },
    },
    clues: [
      {
        et: 'Elan metsas ja vee ääres tihnikus.',
        en: 'I live in the forest and in thickets by the water.',
      },
      { et: 'Söön karvaseid röövikuid.', en: 'I eat hairy caterpillars.' },
      {
        et: 'Munen oma munad teiste lindude pesadesse.',
        en: "I lay my eggs in other birds' nests.",
      },
    ],
    call: {
      does: { et: 'kukub', en: 'calls cuckoo' },
      says: {
        et: 'Kukub ainult isalind. Nii kutsub ta emast.',
        en: 'Only the male calls like this. That is how he calls a female.',
      },
      source: `${BIO}Linnud/CUCCAN2.htm`,
    },
    sources: [`${BIO}Linnud/CUCCAN2.htm`, `${WIKI}Kägu`],
  },
  {
    id: 'crossbill',
    species: 'kuuse-käbilind (Loxia curvirostra)',
    name: { et: 'käbilind', en: 'crossbill' },
    whose: { et: 'käbilinnu', en: "crossbill's" },
    hours: 'day',
    homes: ['spruce'],
    home: { et: 'Käbilind teeb pesa kuuse otsa.', en: 'The crossbill nests in a spruce.' },
    food: {
      et: 'Käbilind sööb kuusekäbide seemneid.',
      en: 'The crossbill eats the seeds of spruce cones.',
    },
    fact: {
      et: 'Käbilinnu nokaotsad on ristamisi, nii saab ta seemned käbist kätte.',
      en: 'The tips of its beak cross, so the crossbill can get the seeds out of a cone.',
    },
    family: {
      young: { et: 'käbilinnupoeg', en: 'crossbill chick' },
      word: { et: 'poeg', en: 'chick' },
    },
    clues: [
      { et: 'Teen pesa kuuse otsa.', en: 'I nest in a spruce.' },
      { et: 'Nokin kuusekäbidest seemneid.', en: 'I peck the seeds out of spruce cones.' },
      { et: 'Mu nokaotsad on ristamisi.', en: 'The tips of my beak cross.' },
    ],
    call: {
      does: { et: 'hüüab', en: 'calls' },
      says: {
        et: 'Kip-kip! Nii teeb ta lennates.',
        en: 'Kip-kip! It calls like this as it flies.',
      },
      source: `${WIKI}Kuuse-käbilind`,
    },
    sources: [`${BIO}Linnud/LOXCUR2.htm`, `${WIKI}Kuuse-käbilind`],
  },
  {
    id: 'hawk',
    species: 'kanakull (Accipiter gentilis)',
    name: { et: 'kanakull', en: 'goshawk' },
    whose: { et: 'kanakulli', en: "goshawk's" },
    hours: 'day',
    homes: ['spruce', 'birches', 'aspens'],
    home: {
      et: 'Kanakull ehitab pesa enamasti kuuse otsa.',
      en: 'The goshawk usually builds its nest in a spruce.',
    },
    food: {
      et: 'Kanakull püüab linde ja vahel ka oravaid.',
      en: 'The goshawk catches birds and sometimes squirrels.',
    },
    fact: {
      et: 'Kanakull ei söö ainult kanu, enamasti püüab ta metsalinde.',
      en: 'In Estonian the goshawk is called the hen hawk, but it mostly catches forest birds.',
    },
    family: { young: { et: 'kullipoeg', en: 'hawk chick' }, word: { et: 'poeg', en: 'chick' } },
    clues: [
      { et: 'Ehitan pesa enamasti kuuse otsa.', en: 'I usually build my nest in a spruce.' },
      { et: 'Vahel püüan oravaid.', en: 'Sometimes I catch squirrels.' },
      {
        et: 'Püüan teisi linde. Mu nimes on kana, aga kana ma ei ole.',
        en: 'I am a bird that hunts other birds.',
      },
    ],
    sources: [
      'https://hirundo.eoy.ee/files/Hirundo_2024_1_Vali.pdf',
      `${BIO}Linnud/ACCGEN2.htm`,
      `${WIKI}Kanakull`,
    ],
  },
];
