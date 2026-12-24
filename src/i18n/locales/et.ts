/**
 * Estonian translations
 * Eesti keele tõlked
 */
export const et = {
  // Common
  controlPad: {
    up: 'Üles',
    down: 'Alla',
    left: 'Vasakule',
    right: 'Paremale',
  },

  common: {
    yes: 'Jah',
    no: 'Ei',
    ok: 'OK',
    cancel: 'Tühista',
    confirm: 'Kinnita',
    close: 'Sulge',
    save: 'Salvesta',
    delete: 'Kustuta',
    edit: 'Muuda',
    back: 'Tagasi',
    next: 'Järgmine',
    previous: 'Eelmine',
    refresh: 'Värskenda',
    loading: 'Laadimine...',
    forStars_one: '{count} tähe eest',
    forStars_other: '{count} tähe eest',
  },

  // Accessibility
  accessibility: {
    skipToContent: 'Liigu sisu juurde',
  },

  // The links at a page's foot
  siteFooter: {
    linksLabel: 'Lehe lingid',
    privacy: 'Privaatsus',
    hosting: 'Töötab koduserveris Eestis',
  },

  // Error messages
  errors: {
    somethingWentWrong: 'Midagi läks valesti',
    gameError: 'Mängus tekkis viga. Proovi lehte värskendada.',
    refreshPage: 'Värskenda lehte',
    unknownGameType: 'Tundmatu mängutüüp',
  },

  // Feedback messages
  feedback: {
    correct: [
      'Õige!',
      'Tubli!',
      'Väga hea!',
      'Hästi tehtud!',
      'Täpselt nii!',
      'Väga tubli!',
      'Nupukas!',
      'Suurepärane!',
      'Tabasid ära!',
      'Kõva sõna!',
    ],
    correctAnswerIs: 'Õige vastus oli {answer}',
    streakLine: '{count} õiget järjest',
  },

  // Notification labels
  notifications: {
    hintTitle: 'Vihje',
    tipTitle: 'Näpunäide',
    infoTitle: 'Info',
    closeTip: 'Sulge näpunäide',
    closeHint: 'Sulge vihje',
  },

  // Game categories
  categories: {
    language: {
      name: 'Keelemängud',
      description: 'Sõnad, tähed ja laused',
    },
    math: {
      name: 'Matemaatika',
      description: 'Arvutamine ja mõõtmine',
    },
    logic: {
      name: 'Loogika',
      description: 'Mustrid ja programmeerimine',
    },
    memory: {
      name: 'Mälu',
      description: 'Mälumängud',
    },
  },

  // Profiles
  profiles: {
    starter: {
      label: '5+',
      desc: 'Koolieelik',
    },
    advanced: {
      label: '7+',
      desc: 'Koolilaps',
    },
  },

  // Home, the picker and the game's own menu
  home: {
    whoPlays: 'Kes mängib?',
    howOld: 'Kui vana sa oled?',
    age: 'Vanus',
    choose: 'Vali ise',
  },
  gameMenu: {
    playOn: 'Mängi edasi',
    home: 'Koju',
    pairsWithWords: 'Pildid ja sõnad',
  },
  // Where a narrow tile may break a game's name
  tileBreaks: 'detektiiv|mälu|sprint|madu|meister',

  // Menu
  menu: {
    title: 'Nupukas',
    stats: 'Statistika',
    settings: 'Seaded',
    sound: 'Heli',
    stars: 'Tähed',
    favourites: 'Lemmikud',
  },

  // Game
  game: {
    stars: 'Tähed',
    score: 'Skoor',
    level: 'Tase',
    hint: 'Vihje',
    skip: 'Jäta vahele',
    submit: 'Esita',
    correct: 'Õige',
    wrong: 'Vale',
    raceOver: 'Jooks läbi!',
    highScore: 'Parim tulemus',
    newRecord: 'Uus rekord!',
    snakeSummary: {
      title: 'Selle ringi kokkuvõte',
      maxLength: 'Pikim madu',
      accuracy: 'Täpsus',
      bestStreak: 'Parim seeria',
      factsAttempted: 'Tehteid',
      hardestFacts: 'Need tehted vajavad veel harjutamist',
      noMistakes: 'Mitte ühtegi viga, tubli!',
      noFactsAttempted: 'Sa ei jõudnud ühegi tehteni. Proovi uuesti!',
    },
  },

  // Stats
  stats: {
    gamesPlayed: 'Mängitud mänge',
    accuracy: 'Täpsus',
    bestStreak: 'Parim seeria',
    totalStars: 'Kokku teenitud tähed',
    spendableStars: 'Kasutatavad tähed',
    spendableStarsHint: 'Saad kasutada vihjete ja teemade jaoks.',
    lifetimeStarsHint: 'Ei vähene, kui poes tähti kulutad.',
    totalScore: 'Koguskoor',
    playTime: 'Mänguaeg',
    achievements: 'Saavutused',
    streakSuffix: 'järjestikust õiget',
    perGame: 'mängu kohta',
    noGamesPlayed: 'Ühtegi mängu pole veel mängitud',
    mostPlayedGames: 'Kõige rohkem mängitud mängud',
    gamesLabel: 'mängu',
  },

  // Achievements
  achievements: {
    progress: 'Edenemine',
    items: {
      first_game: {
        title: 'Esimene samm',
        desc: 'Mängi oma esimene mäng',
      },
      perfect_5: {
        title: 'Täiuslik seeria',
        desc: 'Vasta 5 ülesannet järjest õigesti',
      },
      word_master: {
        title: 'Sõnameister',
        desc: 'Jõua Sõnameistri tasemele 5',
      },
      math_whiz: {
        title: 'Matemaatikameister',
        desc: 'Jõua mängus Haraka summad tasemele 5',
      },
      pattern_pro: {
        title: 'Mustriproff',
        desc: 'Jõua Laulurongi tasemele 5',
      },
      score_100: {
        title: 'Sada punkti',
        desc: 'Kogu kokku 100 punkti',
      },
      score_500: {
        title: 'Viissada punkti',
        desc: 'Kogu kokku 500 punkti',
      },
      persistent: {
        title: 'Püsivus',
        desc: 'Mängi kokku 10 mängu',
      },
      all_games: {
        title: 'Kõik mängud',
        desc: 'Proovi kõiki mängutüüpe',
      },
      star_collector_50: {
        title: 'Tähtede koguja',
        desc: 'Kogu kokku 50 tähte',
      },
      star_collector_100: {
        title: 'Tähtede meister',
        desc: 'Kogu kokku 100 tähte',
      },
      star_collector_250: {
        title: 'Tähtede legend',
        desc: 'Kogu kokku 250 tähte',
      },
      snake_master: {
        title: 'Madumeister',
        desc: 'Jõua Numbrimao tasemele 5',
      },
      snake_growth_20: {
        title: 'Pikk madu',
        desc: 'Kasvata madu vähemalt 25 lüli pikkuseks',
      },
      snake_growth_30: {
        title: 'Väga pikk madu',
        desc: 'Kasvata madu vähemalt 40 lüli pikkuseks',
      },
      snake_growth_max: {
        title: 'Maksimaalne madu',
        desc: 'Kasvata madu vähemalt 55 lüli pikkuseks',
      },
      syllable_master: {
        title: 'Silbimeister',
        desc: 'Jõua Silbimeistri tasemele 5',
      },
      sentence_detective: {
        title: 'Peitusemeister',
        desc: 'Jõua Peituse tasemele 5',
      },
      robo_master: {
        title: 'Robomeister',
        desc: 'Jõua Roboraja tasemele 5',
      },
      letter_detective: {
        title: 'Tähedetektiiv',
        desc: 'Jõua Tähedetektiivi tasemele 5',
      },
      unit_master: {
        title: 'Ühikumeister',
        desc: 'Jõua Silla tasemele 5',
      },
      compare_master: {
        title: 'Võrdlusmeister',
        desc: 'Jõua mängus „Kiirem kui harakas“ tasemele 5',
      },
      scale_master: {
        title: 'Kaalumeister',
        desc: 'Jõua Kaalude tasemele 5',
      },
      clock_master: {
        title: 'Kellameister',
        desc: 'Jõua mängus „Päev kellaga“ tasemele 5',
      },
      cascade_master: {
        title: 'Sõnakose meister',
        desc: 'Jõua Sõnakose tasemele 5',
      },
      cascade_perfect_10: {
        title: 'Sõnakose kangelane',
        desc: 'Lõpeta 10 Sõnakose mängu',
      },
      battlelearn_first_win: {
        title: 'Esimene laevastik uputatud',
        desc: 'Võida oma esimene Laevade uputamise mäng',
      },
      battlelearn_captain: {
        title: 'Laevade kapten',
        desc: 'Jõua Laevade uputamise tasemele 5',
      },
      battlelearn_admiral: {
        title: 'Laevade admiral',
        desc: 'Jõua Laevade uputamise tasemele 10',
      },
    },
  },

  // Menu specific
  menuSpecific: {
    demoStars: 'Tasuta tähed poes',
    deleteProgress: 'Kustuta salvestatud tulemused',
    newGame: 'Uus',
    language: 'Keel',
    editFavourites: 'Muuda lemmikuid',
    editFavouritesTitle: 'Vali lemmikud',
    save: 'Salvesta',
    choosePack: 'Vali harjutus',
    packCount_one: '{count} harjutus',
    packCount_other: '{count} harjutust',
    learnersHeading: 'Õppija',
    addLearner: 'Lisa uus õppija',
    addLearnerTitle: 'Lisa õppija',
    addLearnerNamePrompt: 'Õppija nimi:',
    addLearnerNamePlaceholder: 'Nt. Mari',
    removeLearner: 'Kustuta õppija',
    removeLearnerTitle: 'Kustuta õppija',
    removeLearnerConfirm: 'Kindlasti kustutada õppija {name}?',
    deleteProgressTitle: 'Kustuta tulemused',
    deleteProgressConfirm: 'Kas kustutada kõik salvestatud tulemused? Seda ei saa tagasi võtta.',
  },

  // Mechanics — one entry per shared engine. The menu groups bindings by
  // mechanic and shows the title/desc here on the aggregate card.
  mechanics: {
    math_snake: {
      title: 'Numbrimadu',
      desc: 'Juhi madu õigete arvudeni',
    },
    word_cascade: {
      title: 'Sõnakosk',
      desc: 'Püüa tähti ja lao sõnu',
    },
    fact_drill: {
      title: 'Tehtesprint',
      desc: 'Lahenda tehted kiires tempos',
    },
    battlelearn: {
      title: 'Laevade uputamine',
      desc: 'Uputa laevad vastustega',
    },
  },

  // Tutorial
  tutorial: {
    path: {
      title: 'Tänane rada',
      content:
        'Avalehel ootab iga päev kolm mängu: need, mis vajavad kõige rohkem harjutamist, või see, mille valid siin lehel ise.',
    },
    rounds: {
      title: 'Kolm elu',
      content: 'Vale vastus võtab ühe elu. Uus ring algab jälle kolme eluga.',
    },
    levels: {
      title: 'Tase tõuseb',
      content:
        'Kolm õnnestunud ringi tõstavad mängu taseme. Igal mängul on oma tase, seda näed mängu menüüst.',
    },
    rewards: {
      title: 'Kleepsud ja tähed',
      content:
        'Raja ring toob albumisse kleepsu, iga õnnestunud ring annab tähti. Tähtede eest saab poest uue tausta ja mängus vihjeid.',
    },
  },

  // Game screen
  gameScreen: {
    returnToMenu: 'Tagasi menüüsse',
    tipsLabel: 'Näpunäited',
    roundLabel: 'Ring',
    roundLives: 'Elusid alles: {count}',
    changeLevel: 'Muuda taset',
    gameDescriptionTitle: 'Kuidas mängida',
    syllableBuilder: {
      instruction: 'Pane silbid järjekorda',
    },
    letterMatch: {
      instruction: 'Leia sama väike täht',
    },
    wordBuilder: {
      instruction: 'Pane sõna kokku',
    },
    oak: {
      block: 'Klots {text}',
      laid: 'Klots {text}, palgil kohal {place}',
      right: 'Õige: {word}',
      wrong: 'Vales kohas: {texts}',
    },
    wordCascade: {
      byFinger: 'Näita sõrmega, kuhu orav jookseb.',
      byMouse: 'Klõpsa, siis jookseb orav hiire järele.',
      look: 'Jäta sõna meelde.',
      inOrder: 'Püüa sõna tähed järjekorras.',
      byPicture: 'Mis pildil on? Püüa tähed järjekorras.',
      backwards: 'Püüa see sõna tagant ettepoole.',
      wrong: 'Täht {letter} ei sobi siia.',
      prick: 'Ai, okkaline kastan!',
      steal: 'Harakas viis tähe ära. Küll uus tuleb.',
      done: 'Valmis: {word}!',
      place: '{n}. täht on puudu',
    },
    mathSnake: {
      byFinger: 'Näita sõrmega, kuhu madu läheb.',
      byMouse: 'Klõpsa, siis tuleb madu hiire järele.',
      answer: 'Söö õige arv.',
      two: 'Söö kaks õuna.',
      three: 'Söö kolm õuna.',
      difference: 'Söö enne suurem arv.',
      up: 'Söö väiksemast suuremaks.',
      down: 'Söö suuremast väiksemaks.',
      count: 'Loe {step} kaupa, alusta {first}-st.',
      countBack: 'Loe tagasi {step} kaupa, alusta {first}-st.',
      right: 'Õige!',
      wrong: '{n} ei sobi.',
      prick: 'Ai, siil torkis!',
    },
    magpieMemory: {
      start: 'Leia paarid!',
      rule: 'Vaata kahe hunniku alla.',
      newBoard: 'Uued hunnikud, uus katse.',
      yourTurn: 'Sinu kord!',
      goOn: 'Käi veel!',
      noPair: 'Need ei ole paar.',
      yours: 'Paar on sinu!',
      magpieTurn: 'Haraka kord!',
      magpieNoPair: 'Harakas eksis!',
      magpieFound: 'Harakas leidis paari!',
      watch: 'Jälgi!',
      swaps: 'Harakas vahetab kaks hunnikut.',
      won: 'Sina võitsid!',
      draw: 'Viik!',
      lost: 'Harakas võitis!',
      result: 'Sinul {child}, harakal {magpie}',
      heap: 'Hunnik {n}',
    },
    factDrill: {
      start: 'Sinuga jookseb võidu {rival}. Kirjuta vastus ja jooks algab!',
      ahead: 'Oled ees!',
      behind: 'Ees on {rival}.',
      nearly: 'Lõpp paistab!',
      stumble: 'Komistasid! Vaata õiget vastust.',
      won: 'Sina võitsid!',
      lost: 'Seekord oli kiirem {rival}.',
      clearLabel: 'Kustuta',
      bestStreakLabel: 'Parim seeria',
      finalAccuracyLabel: 'Täpsus',
      rivals: {
        snail: 'tigu',
        duck: 'part',
        hedgehog: 'siil',
        frog: 'konn',
        owl: 'öökull',
        mouse: 'hiir',
        rooster: 'kukk',
        rabbit: 'jänes',
        fox: 'rebane',
      },
    },
    selectLevel: 'Vali tase',
    moreLevels: 'Uusi tasemeid tuleb mängides juurde.',
    hints: {
      default: 'Proovi veel!',
    },
    hintOffer: {
      youHave: 'Sul on {count}',
      take: 'Võta vihje',
      tooFew_one: 'See maksab {count} tähe. Tähti saad, kui ring on tehtud.',
      tooFew_other: 'See maksab {count} tähte. Tähti saad, kui ring on tehtud.',
    },
    tipButton: {
      show: 'Ava näpunäide',
      unavailable: 'Näpunäide pole veel saadaval',
    },
    tips: {
      word_builder: [
        'Vaata pilti ja mõtle, mis sõna see on.',
        'Vaata esimest tähte - see aitab alustada!',
        'Mõtle, millised tähed sobivad kokku!',
      ],
      syllable_builder: [
        'Silbid on sõna osad - proovi neid kokku panna!',
        'Vaata, kuidas silbid kokku sobivad!',
        'Mõtle, kuidas sõna kõlab, kui loed seda!',
      ],
      pattern: [
        'Laula kaasa: karu, konn, karu, konn. Kes laulab järgmisena?',
        'Otsi üles koht, kus laul hakkab otsast peale.',
        'Kõlariga nupp laulab rongi uuesti ette.',
      ],
      sentence_logic: [
        'Väike sõna loeb: kivi taga ja kivi peal on kaks eri kohta.',
        'Kui hunnikus oli keegi teine, pea meeles, kus ta on. Võib-olla küsitakse varsti teda.',
        'Rebane vaatab ainult neid kohti, mida ta nimetas.',
        'Vaata iga koht pildilt üle, enne kui orava peidad.',
      ],
      memory_math: [
        'Vaata hoolega ka seda, mida harakas näitab. Sellest on sulle kasu.',
        'Kui näed tehet, arvuta vastus peas kohe välja. Siis tead, mida otsida.',
        'Kui harakas kaks hunnikut vahetab, jälgi neid silmadega lõpuni.',
        'Kui leiad paari, saad kohe uuesti käia.',
      ],
      picture_pairs: [
        'Vaata hoolega ka seda, mida harakas näitab. Sellest on sulle kasu.',
        'Jäta meelde, mis kõrvuti on. Kahte asja koos on kergem meeles pidada.',
        'Kui harakas kaks hunnikut vahetab, jälgi neid silmadega lõpuni.',
        'Menüüst saad valida, kas otsid pildile sõna või kaht ühesugust pilti.',
      ],
      balance_scale: [
        'Liida kokku täis kausi kaalud.',
        'Mõtle, kui palju on teisel kausil puudu.',
        'Suure arvu saad laduda mitmest kaalust: 5 ja 2 on kokku 7.',
      ],
      robo_path: [
        'Näita näpuga ekraanil, kuidas robot läheb, ja lao kaardid sama teed pidi.',
        'Kui robot põrkas, jäta meelde, kus see juhtus, ja paranda ainult see osa.',
      ],
      addition_snake: [
        'Madu võib üle oma saba roomata. Elu võtab ainult vale õun.',
        '6 + 7: tee enne kümme täis. 6 + 4 = 10, siis veel 3, kokku 13.',
        'Madu tuleb sõrme või hiire järele. Arvutis võid juhtida ka nooltega.',
      ],
      addition_big_snake: [
        'Liida enne kümned, siis ühed: 37 + 25 on 30 + 20 = 50 ja 7 + 5 = 12, kokku 62.',
        'Marjad teevad mao pikemaks. Siil võtab saba lühemaks.',
        'Madu tuleb sõrme või hiire järele. Arvutis võid juhtida ka nooltega.',
      ],
      subtraction_snake: [
        'Kontrolli liitmisega: 12 − 5 = 7, sest 5 + 7 = 12.',
        'Küsimärk tähendab puuduvat arvu. Mõtle, mis arv sinna sobib.',
        'Madu tuleb sõrme või hiire järele. Arvutis võid juhtida ka nooltega.',
      ],
      subtraction_big_snake: [
        'Lahuta enne kümned, siis ühed: 63 − 20 = 43, siis 43 − 8 = 35.',
        'Kontrolli liitmisega: 35 + 28 = 63.',
        'Madu tuleb sõrme või hiire järele. Arvutis võid juhtida ka nooltega.',
      ],
      multiplication_snake: [
        '3 × 4 on kolm rida, igas reas neli tähte.',
        'Kui ei mäleta, liida: 4 × 3 = 3 + 3 + 3 + 3 = 12.',
        'Madu tuleb sõrme või hiire järele. Arvutis võid juhtida ka nooltega.',
      ],
      multiplication_big_snake: [
        '7 × 8 ununeb kergesti: 7 × 10 = 70, võta ära 7 × 2 = 14, saad 56.',
        'Kahekordista: 6 × 8 on kaks korda 3 × 8, see on 24 + 24 = 48.',
        'Madu tuleb sõrme või hiire järele. Arvutis võid juhtida ka nooltega.',
      ],
      multiplication_fact_drill_1_5: [
        'Proovi vastata peast, ilma sõrmedel lugemata.',
        'Vale vastus võtab aega, mitte elu. Parem mõtle hetk.',
        'Kui vastane jäi kaugele maha, jookseb järgmisena palju kiirem.',
      ],
      multiplication_fact_drill_1_10: [
        '7 × 8 ja 6 × 9 on kõige raskemad. Võta hetk ja mõtle rahulikult.',
        'Kui ununeb, mõtle lähedasele tehtele: 6 × 9 on 6 × 10 miinus 6, see on 54.',
        'Vale vastus võtab aega, mitte elu. Parem mõtle hetk.',
      ],
      addition_fact_drill_within_20: [
        'Tee kümme täis: 7 + 6 = 7 + 3 + 3 = 13.',
        'Proovi vastata peast, ilma sõrmedel lugemata.',
        'Vale vastus võtab aega, mitte elu. Parem mõtle hetk.',
      ],
      addition_fact_drill_within_100: [
        'Liida kümned ja ühed eraldi: 37 + 25 on 50 ja 12, kokku 62.',
        '29 + 16: liida 30 + 16 = 46 ja võta 1 ära, saad 45.',
        'Vale vastus võtab aega, mitte elu. Parem mõtle hetk.',
      ],
      subtraction_fact_drill_within_20: [
        'Suurem arv on alati ees, nii et vastus ei lähe alla nulli.',
        'Kontrolli liitmisega: 12 − 5 = 7, sest 5 + 7 = 12.',
        'Proovi vastata peast, ilma sõrmedel lugemata.',
      ],
      subtraction_fact_drill_within_100: [
        'Lahuta enne kümned, siis ühed: 63 − 20 = 43, siis 43 − 8 = 35.',
        'Kontrolli liitmisega: 35 + 28 = 63.',
        'Kui vastane jäi kaugele maha, jookseb järgmisena palju kiirem.',
      ],
      division_fact_drill_1_5: [
        'Jagamine on korrutamine tagurpidi: 12 ÷ 3 = 4, sest 3 × 4 = 12.',
        'Jagamine läheb siin alati täpselt välja.',
        'Kui ununeb, mõtle korrutustabelile.',
      ],
      division_fact_drill_1_10: [
        '56 ÷ 8: mis arv korda 8 annab 56? 7 × 8 = 56, seega vastus on 7.',
        'Üks korrutustehe annab kaks jagamist: 7 × 8 = 56, siis 56 ÷ 8 = 7 ja 56 ÷ 7 = 8.',
        'Jagamine läheb siin alati täpselt välja.',
      ],
      time_match: [
        'Lühike osuti näitab tundi, pikk osuti minuteid.',
        'Kui pikk osuti näitab kuut, on kell pool. Pool seitse on poole tunni pärast seitse.',
        'Üks päev on kellal kaks ringi. Vaata metsast, kas on päev või öö.',
        'Jooksva kella peatamiseks vaata, kuhu pikk osuti jõudma peab.',
      ],
      letter_match: [
        'Vaata suurt tähte ja leia väike!',
        'Mõtle, mis täht sobib!',
        'Suur ja väike täht on sama!',
      ],
      unit_conversion: [
        'Vaata ka ühikut, mitte ainult arvu: 2 m on palju pikem kui 2 cm.',
        '1 m on 100 cm ja 1 kg on 1000 g.',
        'Kui sa puudutad juba pandud palki uuesti, saad selle tagasi.',
        'Enne kui loomad üle saadad, arvuta, kas teise käiguga saavad kõik ülejäänud üle.',
      ],
      compare_sizes: [
        'Harakas näitab alles viimasel hetkel, kumba ta tahab. Jõua enne!',
        'Kahekohalise arvu puhul vaata kõigepealt kümnelisi.',
        'Mida rohkem sa õigesti võtad, seda kiiremaks harakas läheb.',
        'Kui harakas jõuab ette, sa elu ei kaota.',
      ],
      shape_shift: [
        'Lohista kujundid vastavusse pildiga',
        'Puuduta kujundit, et seda pöörata 90°',
        'Proovi erinevaid kombinatsioone!',
        'Mõtle, kuidas kujundid kokku sobivad',
      ],
      star_mapper: [
        'Puuduta ühte tähte ja siis teist, või vea sõrmega tähelt tähele.',
        'Lohista taevast, et ringi vaadata, ja suumi kahe sõrmega.',
        'Vale joone saad tagasi võtta.',
        'Minu taevas näitab kõiki tähtkujusid, mille oled leidnud.',
      ],
      word_cascade: [
        'Ütle sõna enne valjusti ja kuula, mis täht tuleb järgmisena.',
        'Vale leht läheb mööda, kui orav eest ära jookseb.',
        'Õige täht tuleb alati uuesti. Ootamine elu ei võta.',
      ],
      word_cascade_long: [
        'Loe pikk sõna silpide kaupa, siis on järgmine täht kergem leida.',
        'Vale leht läheb mööda, kui orav eest ära jookseb.',
        'Õige täht tuleb alati uuesti. Ootamine elu ei võta.',
      ],
      shape_dash: [
        'Oksa alt jookse läbi, ära hüppa.',
        'Tume leht vajub vee alla. Oota, kuni see üles tuleb.',
        'Lase köiest lahti siis, kui hoog viib ette.',
        'Lase liumäel lahti enne tippu, siis lendad kaugele.',
      ],
      battlelearn: [
        'Laev on vähemalt kaks ruutu pikk, nii et lase üle ühe ruudu.',
        'Kui tabasid, lase järgmisena kõrvalruutu.',
        'Käbi kulub ainult siis, kui lased mööda.',
      ],
      battlelearn_multiplication: [
        'Laev on vähemalt kaks ruutu pikk, nii et lase üle ühe ruudu.',
        'Kui tabasid, lase järgmisena kõrvalruutu.',
        'Käbi kulub ainult siis, kui lased mööda.',
      ],
      battlelearn_multiplication_1_5: [
        'Laev on vähemalt kaks ruutu pikk, nii et lase üle ühe ruudu.',
        'Kui tabasid, lase järgmisena kõrvalruutu.',
        'Käbi kulub ainult siis, kui lased mööda.',
      ],
    },
  },

  // Stats modal
  statsModal: {
    title: 'Statistika',
    close: 'Sulge statistika',
    highestLevels: 'Kõrgeimad tasemed',
  },

  // Shop
  shop: {
    starsBadge: 'Tähed {value}, ava pood',
    title: 'Pood',
    notEnoughStars: 'Pole piisavalt tähti',
    buy50Stars: 'Lisa {count} tähte',
    themes: 'Teemad',
    useTheme: 'Kasuta',
    themeInUse: 'Kasutusel',
    buyThemeLabel: 'Osta teema {name}, hind {cost} tähte',
    useThemeLabel: 'Kasuta teemat {name}',
    themeInUseLabel: 'Teema {name} on kasutusel',
  },

  // Robo path game
  // Unit conversion game
  unitConversion: {
    units: {
      m: 'meetrit',
      km: 'kilomeetrit',
      cm: 'sentimeetrit',
      mm: 'millimeetrit',
      kg: 'kilogrammi',
      g: 'grammi',
      t: 'tonni',
      l: 'liitrit',
      ml: 'milliliitrit',
      dl: 'detsiliitrit',
    },
    unitsOne: {
      m: 'meeter',
      km: 'kilomeeter',
      cm: 'sentimeeter',
      mm: 'millimeeter',
      kg: 'kilogramm',
      g: 'gramm',
      t: 'tonn',
      l: 'liiter',
      ml: 'milliliiter',
      dl: 'detsiliiter',
    },
  },

  // Round end screen
  // Today's path, the album and the parent's focus
  path: {
    title: 'Tänane rada',
    dayDone: 'Tänane rada tehtud!',
    streak_one: '{count} päev järjest',
    streak_other: '{count} päeva järjest',
    play: 'Mängi',
    playGame: 'Mängi: {game}',
    round: '{n}. ring',
    roundDone: '{n}. ring, tehtud',
    newSticker: 'Uus kleeps albumisse: {sticker}',
    nextRound: 'Raja {n}. ring',
    tomorrow: 'Homme ootab uus rada.',
    showAlbum: 'Vaata albumit',
    focusLine: 'Täna harjutad: {topic}',
  },
  album: {
    title: 'Minu album',
    pathStickers: 'Raja kleepsud',
    achievementStickers: 'Saavutuste kleepsud',
    today: 'täna',
    yesterday: 'eile',
    stickers: {
      fox: 'Rebane',
      hedgehog: 'Siil',
      owl: 'Öökull',
      bear: 'Karu',
      hare: 'Jänes',
      fish: 'Kala',
      frog: 'Konn',
      ladybird: 'Lepatriinu',
      squirrel: 'Orav',
    },
  },
  parent: {
    focus: 'Mida rada harjutab',
    howItWorks: 'Kuidas Nupukas töötab',
    entry: 'Lapsevanemale',
    title: 'Mida {name} harjutab?',
    intro: 'Kaks ringi tänasest rajast tulevad valitud teemast.',
    auto: 'Rada valib ise',
    autoHint: 'Nõrgemad oskused',
    preview: '{name} näeb rajal',
    close: 'Sulge',
    pinEnter: 'Sisesta PIN',
    pinSet: 'Vali uus PIN',
    pinRepeat: 'Sisesta PIN uuesti',
    pinMismatch: 'PIN-id ei olnud samad. Proovi uuesti.',
    pinWrong: 'Vale PIN',
    pinEntered_one: '{count} number neljast sisestatud',
    pinEntered_other: '{count} numbrit neljast sisestatud',
    pinErase: 'Kustuta number',
    forgot: 'Unustasid PIN-i?',
    forgotBody:
      'PIN-i ei saa taastada. Uue saad seada, kui kustutad vana PIN-i ja harjutamise fookuse. Laste edenemine jääb alles.',
    forgotConfirm: 'Kustuta PIN ja fookus',
    forgotCancel: 'Proovin veel',
  },
  // What a level brings that the one before had not, by mechanic; the round's end shows the next.
  news: {
    robo_path: {
      2: 'rohkem kive ja pikem tee',
      3: 'mutrid, mis tuleb teel üles korjata',
      4: 'ühe kaardiga mitu sammu',
      5: 'parandad valesti laotud kaarte',
      6: 'ütled ise, kuhu robot jõuab',
      8: 'võti ja värav',
      9: 'kaarte on täpselt nii palju, kui vaja',
      11: 'libe jää',
      13: 'robot, kes pöörab ise',
      15: 'kaardid, mida korratakse mitu korda',
      17: 'kaks valet kaarti',
      19: 'kõik nipid koos',
    },
    word_cascade: {
      2: 'neljatähelised sõnad',
      3: 'tuul viib lehti kõrvale',
      4: 'sõna näed ainult alguses',
      5: 'sarnased tähed ja pikemad sõnad',
      7: 'ainult pilt, sõna ei näe',
      8: 'okkalised kastanid',
      9: 'harakas, kes tähti näppab',
      11: 'osa sõnu püüad tagant ettepoole',
      13: 'pead ise teadma, mitu tähte sõnas on',
      15: 'torm',
      17: 'lehed keerlevad kukkudes',
      19: 'rohkem kastaneid, harakas käib tihemini',
    },
    word_cascade_long: {
      2: 'üks täht rohkem püüda',
      3: 'tuul viib lehti kõrvale',
      4: 'sõna näed ainult alguses',
      5: 'sarnased tähed ja pikemad sõnad',
      7: 'ainult pilt, sõna ei näe',
      8: 'okkalised kastanid',
      9: 'harakas, kes tähti näppab',
      11: 'osa sõnu püüad tagant ettepoole',
      13: 'kõik tähed püüad ise ja pead teadma, mitu neid on',
      15: 'torm',
      17: 'lehed keerlevad kukkudes',
      19: 'rohkem kastaneid, harakas käib tihemini',
    },
    math_snake: {
      2: 'kaks õuna, mis annavad kokku vastuse',
      3: 'puuduvad arvud',
      4: 'õunad kindlas järjekorras',
      5: 'siil heinamaal',
      6: 'kivid',
      7: 'urud, kust saab läbi roomata',
      8: 'kolm õuna ühes tehtes',
      9: 'harakas, kes õunu tõstab',
      11: 'kaks siili',
      13: 'mõlemal pool võrdusmärki on tehe',
      15: 'kaks tehet järjest',
      17: 'kuus õuna järjekorras',
      19: 'harakas käib palju tihemini',
    },
    balance_scale: {
      3: 'suuremad arvud',
      5: 'kümnene raskus',
      6: 'tundmatu ka vasakul',
      8: 'kolm raskust ühel kausil',
      12: 'kaks ühesugust tundmatut',
    },
    time_match: {
      2: 'pooltunnid',
      3: 'veerandtunnid',
      5: 'kümne minuti kaupa',
      6: 'viie minuti kaupa',
      8: 'natuke enne ja pärast täistundi',
      10: '24 tunni kell',
      13: 'kõik kellaajad segamini',
    },
    compare_sizes: {
      4: 'numbrid hunnikute peal',
      6: 'peaaegu ühesuured hunnikud',
      10: 'tehted hunnikute peal',
      12: 'arvud sajani',
    },
    unit_conversion: {
      4: 'küna, mille täidad kannudega',
      11: 'laaditud vankrid, kilomeetrid ja tonnid',
      15: 'neli palki ühes sillas',
    },
    pattern: {
      3: 'neli tühja vagunit',
      5: 'tühjad vagunid keset rongi',
      9: 'viis tühja vagunit',
    },
    memory_math: {
      4: 'harakas vahetab hunnikuid sagedamini',
      5: 'kuusteist hunnikut',
      12: 'kakskümmend hunnikut',
      13: 'harakas vahetab iga kord',
    },
    picture_pairs: {
      4: 'harakas vahetab hunnikuid sagedamini',
      5: 'kuusteist hunnikut',
      12: 'kakskümmend hunnikut',
      13: 'harakas vahetab iga kord',
    },
    sentence_logic: {
      3: 'kaheksa hunnikut',
      6: 'peidukoht kahe asja vahel',
      8: 'laused, kus on „ei“',
    },
    letter_match: {
      3: 'sarnased tähed',
    },
    word_builder: {
      3: 'üks täht on üleliigne',
      5: 'kaks tähte on üleliigsed',
      7: 'väikesed tähed',
      8: 'kolm tähte on üleliigsed',
    },
    star_mapper: {
      3: 'tähtkujude nimed',
      5: 'joonistad mälu järgi',
      9: 'otsid tähtkuju ise taevast üles',
    },
  },

  roundEnd: {
    reachedTitle: 'Ring tehtud!',
    lostTitle: 'Elud said otsa',
    levelUp: 'Uus tase: {level}!',
    easier: 'Kergem: tase {level}',
    ahead: 'Tasemel {level}: {news}',
    brings: 'Nüüd uus: {news}',
    newAchievement: 'Uus saavutus',
    levelPassed: 'Selle taseme oled juba läbinud.',
    roundsToLevel_one: 'Veel {count} ring ja tuleb tase {level}.',
    roundsToLevel_other: 'Veel {count} ringi ja tuleb tase {level}.',
    raceNext: 'Järgmisena jookseb sinuga {rival}.',
    raceFaster: 'Rebane tuleb tagasi, veel kiirem.',
    raceLost: 'Proovi uuesti!',
    starsEarned_one: 'Said {count} tähe',
    starsEarned_other: 'Said {count} tähte',
    nextRound: 'Järgmine ring',
  },

  // Game names and descriptions
  games: {
    word_builder: {
      title: 'Sõnameister',
      desc: 'Lao tähtedest sõna kokku',
      gameDescription:
        'Pane tähed palgile nii, et neist saab pildil oleva asja nimi. Puuduta tähte või lohista see kohale. Kui sõna ei klapi, jäävad õiged tähed alles ja sa proovid teistega uuesti. Iga õige sõnaga ronib orav pesale lähemale.',
      hintRevealNextCost: 'Näita järgmist tähte',
      hintEliminateCost: 'Eemalda üks vale täht',
    },
    word_cascade: {
      title: 'Sõnakosk',
      desc: 'Tavalised sõnad',
      gameDescription:
        'Tammest langevad tähtedega lehed. Juhi oravat sõrme, hiire või nooltega ja püüa korvi pildil oleva sõna tähed järjekorras. Ring on viis sõna. Elu võtab ainult vale täht, mitte mööda lastud leht ega kastan.',
      hintRevealNextCost: 'Näita järgmist tähte',
    },
    word_cascade_long: {
      title: 'Pikad sõnad',
      desc: 'Pikemad Sõnakose sõnad',
      gameDescription:
        'Sõnakosk 8-11 tähega sõnadega. Osa tähti on juba paigas, puuduvad püüa korvi järjekorras. Elu võtab ainult vale täht, mitte mööda lastud leht ega kastan.',
    },
    syllable_builder: {
      title: 'Silbimeister',
      desc: 'Pane silbid sõnaks kokku',
      gameDescription:
        'Pane silbid palgile nii, et neist saab pildil oleva asja nimi. Puuduta silpi või lohista see kohale. Kui sõna ei klapi, jäävad õiged silbid alles ja sa proovid teistega uuesti. Iga õige sõnaga ronib orav pesale lähemale.',
    },
    pattern: {
      title: 'Laulurong',
      desc: 'Pane laulurong õigesti laulma',
      gameDescription:
        'Rongi vagunites istuvad loomad, kes laulavad kordamööda, ja laul kordub. Kuula laul ära, pane puuduvad loomad tühjadesse vagunitesse ja vajuta „Sõida!”. Hiljem vahetab harakas ühe looma ära ja sina leiad, kes on vales vagunis.',
      hintPlace: 'Näita õiget kohta',
      listen: 'Kuula laulu!',
      repeats: 'Pane tähele, kuidas see kordub.',
      whoGoes: 'Kes on puudu?',
      rides: 'Rong sõidab!',
      muddled: 'Laul läks sassi!',
      fits: 'Laul klapib!',
      own: 'Tee oma laul!',
      trick: 'Harakas teeb vempe!',
      find: 'Kes on vales vagunis?',
      rightPlace: 'Siin on {who} õiges kohas.',
      belongs: 'Siia käib {who}!',
      car: '{n}. vagun: {who}',
      emptyCar: '{n}. vagun on tühi',
      hear: 'Kuula uuesti',
      go: 'Sõida!',
      goOn: 'Edasi',
    },
    sentence_logic: {
      title: 'Peitus',
      desc: 'Leia peitujad ja peida orav rebase eest',
      gameDescription:
        'Loe lauset, näiteks „Siil on kivi taga”, ja vaata õigesse lehehunnikusse. Kui viis looma on leitud, peidad sina orava. Loe, kuhu rebane vaatab, ja vali mõni muu hunnik.',
      is: '{who} on {where}.',
      isNot: '{who} on millegi taga, aga mitte {where}.',
      and: ' ja ',
      found: 'Siin ma olen!',
      other: 'Mina olen {who}!',
      yourTurn: 'Nüüd peida sina orav!',
      again: 'Peida orav uuesti!',
      foxLooks: 'Rebane vaatab {where}.',
      hideElsewhere: 'Peida orav mujale.',
      caught: 'Rebane leidis orava üles!',
      foxLooked: 'Ta vaatas {where}.',
      safe: 'Rebane ei leidnud oravat!',
      blown: 'Tuul viis osa hunnikuid ära.',
      hintBlowLeavesCost: 'Tuul viib pooled valed ära',
    },
    memory_math: {
      title: 'Haraka summad',
      desc: 'Leia tehe ja vastus enne harakat',
      gameDescription:
        'Lehehunnikute all on tehted ja vastused. Vaata kahe hunniku alla. Kui tehe ja vastus sobivad kokku, on paar sinu ja sa käid veel. Kui ei sobi, on haraka kord. Võidad, kui leiad vähemalt sama palju paare kui harakas.',
      hintRevealPairCost: 'Näita üht paari',
    },
    picture_pairs: {
      title: 'Haraka mälumäng',
      desc: 'Leia paarid enne harakat',
      gameDescription:
        'Lehehunnikute all on pildid ja sõnad. Vaata kahe hunniku alla. Kui pilt ja sõna sobivad kokku, on paar sinu ja sa käid veel. Kui ei sobi, on haraka kord. Võidad, kui leiad vähemalt sama palju paare kui harakas.',
      hintRevealPairCost: 'Näita üht paari',
    },
    robo_path: {
      title: 'Roborada',
      desc: 'Juhi robotit kaartidega',
      gameDescription:
        'Lao noolekaardid ritta ja vajuta käivitusnuppu: robot teeb need järjest läbi. Kui ta põrkab vastu kivi, jäävad kaardid alles. Puuduta valet kaarti ja vali uus nool. Mõnel laual pead ütlema, kuhu valmis kaardid roboti viivad. Elu võtab ainult põrge või vale koht.',
      hintNextCard: 'Pane järgmine õige kaart',
      lead: 'Vii robot laadijani.',
      numbers: 'Sama nool uuesti: üks samm juurde.',
      nuts: 'Korja teel üles kõik mutrid.',
      keyFirst: 'Võti avab värava.',
      ice: 'Jääl libiseb robot edasi.',
      turns: 'Robot läheb sinnapoole, kuhu ta vaatab.',
      laps: 'Robot teeb kaardid läbi {n} korda.',
      mend: 'Üks kaart on vale.',
      mendTwo: 'Kaks kaarti on valed.',
      tapCard: 'Puuduta kaarti ja vali õige nool.',
      where: 'Kuhu robot jõuab?',
      tapSlab: 'Käi kaardid mõttes läbi ja puuduta seda kohta.',
      shown: 'Nii kaugele viivad kollased kaardid.',
      runs: 'Robot läheb!',
      home: 'Laetud!',
      right: 'Täpselt siia!',
      bump: 'Kolks! Vaata seda kaarti.',
      stillWrong: 'Kolks! Mõni kaart on veel vale.',
      nutLeft: 'Mõni mutter jäi maha.',
      short: 'Kaardid said otsa, laadija on kaugemal.',
      notHere: 'Siia ta ei jõua.',
      ways: ['Paremale', 'Alla', 'Vasakule', 'Üles'],
      ahead: 'Otse',
      turnRight: 'Pööra paremale',
      turnLeft: 'Pööra vasakule',
      erase: 'Eemalda kaart',
      go: 'Käivita robot',
      slab: '{row}. rida, {n}. plaat',
    },
    letter_match: {
      title: 'Tähedetektiiv',
      desc: 'Leia õige täht',
      gameDescription:
        'Kännul on suur täht. Pane palgile sama väike täht. Alguses on valikus kolm tähte, hiljem neli. Iga õige tähega ronib orav pesale lähemale.',
    },
    unit_conversion: {
      title: 'Sild',
      desc: 'Ehita täpselt paras sild',
      gameDescription:
        'Sildil on kirjas, kui pikk sild peab olema. Vali palgid, mis kokku annavad täpselt sama palju. Osa on meetrites, osa sentimeetrites. Mõni sild on nõrk: siis arvuta, millised loomad võivad koos üle minna.',
      hintRest: 'Näita, kui palju on puudu',
      gap: 'Ehita täpselt nii pikk sild!',
      gapHow: 'Pane palgid silla kohale.',
      boardwalk: 'Ehita täpselt nii pikk laudtee!',
      trough: 'Täida küna täpselt jooneni!',
      missing: 'Puudu on veel {much}.',
      tooLong: '{much} liiga pikk!',
      ranOver: '{much} jooksis üle ääre!',
      fits: 'Sobib täpselt!',
      full: 'Täpselt täis!',
      herd: 'Vii kõik loomad üle kahe käiguga!',
      herdHow: 'Rohkem sild ei kanna.',
      herdRest: 'Nüüd kõik ülejäänud!',
      holdsMore: 'Sild kannab veel {much}.',
      tooHeavy: '{much} liiga raske!',
      leftBehind: 'Keegi jäi maha. Alusta uuesti!',
      allOver: 'Kõik on üle!',
      go: 'Lähme!',
      sign: 'Sildil on',
      upTo: 'kuni',
      fox: 'rebane',
    },
    balance_scale: {
      title: 'Kaalud',
      desc: 'Tasakaalusta kaalud',
      gameDescription:
        'Orav hoiab kaalu kinni. Arvuta, kui palju on ühel kausil puudu, ja lao sinna kaale, kuni mõlemal pool on sama palju. Siis vajuta "Lase lahti!". Kui kaal vajub viltu, võta midagi maha või pane juurde.',
      hintSum: 'Näita täis kausi summat',
      prompt: 'Tee mõlemad pooled võrdseks',
      inPairs: 'Iga kaalu läheb kausile kaks',
      letGo: 'Lase lahti!',
      tooLight: 'Liiga kerge',
      tooHeavy: 'Liiga raske',
      level: 'Tasakaalus!',
      layWeight: 'Pane kausile {weight}',
      takeWeight: 'Võta maha {weight}',
      pan: 'Kausil {weights}',
      emptyPan: 'Kauss on tühi',
      sum: 'Kokku {sum}',
    },
    time_match: {
      title: 'Päev kellaga',
      desc: 'Keera osuteid ja mets elab kaasa',
      gameDescription:
        'Loe, mis metsas juhtub ja mis kell. Keera kella osuteid ja lase lahti: lühike näitab tundi, pikk minuteid. Kui kell on õige, juhtub see päriselt. Lõpus jookseb kell ise ja sina peatad selle õigel ajal.',
      hours: [
        'kaksteist',
        'üks',
        'kaks',
        'kolm',
        'neli',
        'viis',
        'kuus',
        'seitse',
        'kaheksa',
        'üheksa',
        'kümme',
        'üksteist',
      ],
      oClock: '{hour}',
      quarterPast: 'veerand {nextHour}',
      halfPast: 'pool {nextHour}',
      quarterTo: 'kolmveerand {nextHour}',
      at: 'kell {time}',
      atPart: 'kell {time} {part}',
      parts: { night: 'öösel', morning: 'hommikul', day: 'päeval', evening: 'õhtul' },
      nowParts: { night: 'öö', morning: 'hommik', day: 'päev', evening: 'õhtu' },
      events: {
        rooster: 'Kukk kireb',
        duck: 'Part läheb ujuma',
        soup: 'Supp saab valmis',
        train: 'Rong sõidab üle silla',
        frog: 'Konn hüppab parvele',
        bear: 'Karu läheb telki magama',
        owl: 'Öökull ärkab',
        bat: 'Nahkhiir läheb lendama',
        hedgehog: 'Siil läheb jalutama',
      },
      clock: 'Kell: keera osuteid nooltega ja vajuta Enter',
      stopIt: 'Peata kell',
      turnHands: 'Keera kella osuteid.',
      half: 'Osutid on õigesti, aga praegu on {now}. Keera edasi!',
      now: 'Praegu on kell {time}.',
      yourDay: 'Vaata, sinu päev!',
      skip: 'Puuduta, kui tahad edasi minna.',
      goOn: 'Edasi',
      runs: 'Nüüd jookseb kell ise!',
      stopAt: 'Peata kell, kui on {time}!',
      tapClock: 'Vajuta kella peale.',
      exact: 'Täpselt!',
      near: ['Mööda läks!', 'Peaaegu!', 'Väga lähedal!', 'Väga täpne!'],
      early: 'Peatasid {count} minutit liiga vara.',
      lateBy: 'Peatasid {count} minutit liiga hilja.',
      hintSetHourCost: 'Lühike osuti läheb ise paika',
    },
    addition_snake: {
      title: 'Liitmismadu',
      desc: 'Liitmine kuni 20',
      gameDescription:
        'Madu roomab sinu sõrme järel. Söö õunad, mis teevad tehte õigeks või lähevad õigesse järjekorda. Arvud on kuni 20. Vale õun võtab elu, marjad teevad mao pikemaks.',
      hintEliminateCost: 'Eemalda üks vale',
    },
    addition_big_snake: {
      title: 'Suur liitmismadu',
      desc: 'Liitmine kuni 100',
      gameDescription:
        'Madu roomab sinu sõrme järel. Söö õunad, mis teevad tehte õigeks või lähevad õigesse järjekorda. Arvud on kuni 100. Vale õun võtab elu, marjad teevad mao pikemaks.',
      hintEliminateCost: 'Eemalda üks vale',
    },
    subtraction_snake: {
      title: 'Lahutusmadu',
      desc: 'Lahutamine kuni 20',
      gameDescription:
        'Madu roomab sinu sõrme järel. Söö õunad, mis teevad tehte õigeks või lähevad õigesse järjekorda. Arvud on kuni 20. Vale õun võtab elu, marjad teevad mao pikemaks.',
      hintEliminateCost: 'Eemalda üks vale',
    },
    subtraction_big_snake: {
      title: 'Suur lahutusmadu',
      desc: 'Lahutamine kuni 100',
      gameDescription:
        'Madu roomab sinu sõrme järel. Söö õunad, mis teevad tehte õigeks või lähevad õigesse järjekorda. Arvud on kuni 100. Vale õun võtab elu, marjad teevad mao pikemaks.',
      hintEliminateCost: 'Eemalda üks vale',
    },
    multiplication_snake: {
      title: 'Korrutusmadu',
      desc: 'Korrutustabel 1–5',
      gameDescription:
        'Madu roomab sinu sõrme järel. Söö õunad, mis teevad tehte õigeks või lähevad õigesse järjekorda. Korrutad arve 2 kuni 5. Vale õun võtab elu, marjad teevad mao pikemaks.',
      hintEliminateCost: 'Eemalda üks vale',
    },
    multiplication_big_snake: {
      title: 'Suur korrutusmadu',
      desc: 'Korrutustabel 1–10',
      gameDescription:
        'Madu roomab sinu sõrme järel. Söö õunad, mis teevad tehte õigeks või lähevad õigesse järjekorda. Korrutad arve 2 kuni 10. Vale õun võtab elu, marjad teevad mao pikemaks.',
      hintEliminateCost: 'Eemalda üks vale',
    },
    multiplication_fact_drill_1_5: {
      title: 'Korrutussprint 1–5',
      desc: 'Korrutustabel 1–5 kiires tempos',
      gameDescription:
        'Võidujooks korrutustabeliga 2-5. Iga õige vastus viib orava hüppe võrra edasi, vale vastuse järel ta komistab. Jõua lõppu enne vastast, siis tuleb järgmisena kiirem loom.',
    },
    multiplication_fact_drill_1_10: {
      title: 'Korrutussprint 1–10',
      desc: 'Korrutustabel 1–10 kiires tempos',
      gameDescription:
        'Võidujooks terve korrutustabeliga. Iga õige vastus viib orava hüppe võrra edasi, vale vastuse järel ta komistab. Jõua lõppu enne vastast, siis tuleb järgmisena kiirem loom.',
    },
    addition_fact_drill_within_20: {
      title: 'Liitmissprint 20',
      desc: 'Liitmine kuni 20 kiires tempos',
      gameDescription:
        'Võidujooks liitmisega 20 piires. Iga õige vastus viib orava hüppe võrra edasi, vale vastuse järel ta komistab. Jõua lõppu enne vastast, siis tuleb järgmisena kiirem loom.',
    },
    addition_fact_drill_within_100: {
      title: 'Liitmissprint 100',
      desc: 'Liitmine kuni 100 kiires tempos',
      gameDescription:
        'Võidujooks liitmisega 100 piires. Iga õige vastus viib orava hüppe võrra edasi, vale vastuse järel ta komistab. Jõua lõppu enne vastast, siis tuleb järgmisena kiirem loom.',
    },
    subtraction_fact_drill_within_20: {
      title: 'Lahutussprint 20',
      desc: 'Lahutamine kuni 20 kiires tempos',
      gameDescription:
        'Võidujooks lahutamisega 20 piires. Iga õige vastus viib orava hüppe võrra edasi, vale vastuse järel ta komistab. Jõua lõppu enne vastast, siis tuleb järgmisena kiirem loom.',
    },
    subtraction_fact_drill_within_100: {
      title: 'Lahutussprint 100',
      desc: 'Lahutamine kuni 100 kiires tempos',
      gameDescription:
        'Võidujooks lahutamisega 100 piires. Iga õige vastus viib orava hüppe võrra edasi, vale vastuse järel ta komistab. Jõua lõppu enne vastast, siis tuleb järgmisena kiirem loom.',
    },
    division_fact_drill_1_5: {
      title: 'Jagamissprint 1–5',
      desc: 'Jagamine 1–5 kiires tempos',
      gameDescription:
        'Võidujooks jagamisega, korrutustabel 2-5. Iga õige vastus viib orava hüppe võrra edasi, vale vastuse järel ta komistab. Jõua lõppu enne vastast, siis tuleb järgmisena kiirem loom.',
    },
    division_fact_drill_1_10: {
      title: 'Jagamissprint 1–10',
      desc: 'Jagamine 1–10 kiires tempos',
      gameDescription:
        'Võidujooks jagamisega, terve korrutustabel. Iga õige vastus viib orava hüppe võrra edasi, vale vastuse järel ta komistab. Jõua lõppu enne vastast, siis tuleb järgmisena kiirem loom.',
    },
    compare_sizes: {
      title: 'Kiirem kui harakas',
      desc: 'Võta suurem hunnik enne harakat',
      gameDescription:
        'Kahel kännul on hunnik pähkleid. Võta suurem, enne kui harakas selle ära viib. Kui hunnikud on sama suured, vajuta „Võrdsed”. Lõpus loete harakaga pähklid üle.',
      start: 'Võta suurem hunnik enne harakat!',
      leftHeap: 'Vasak hunnik',
      rightHeap: 'Parem hunnik',
      nuts_one: '1 pähkel',
      nuts_other: '{count} pähklit',
      equal: 'Võrdsed',
      both: 'Mõlemad on sinu!',
      magpieGot: 'Suurema sai harakas.',
      wereEqual: 'Need olid võrdsed.',
      late: 'Harakas jõudis ette!',
      lateBoth: 'Harakas viis mõlemad!',
      resting: 'Harakas puhkab. Kas läheme edasi?',
      goOn: 'Edasi',
      counting: 'Loeme üle!',
      result: 'Sinul {child}, harakal {magpie}',
      yours: 'Sinu pähklid',
      magpies: 'Haraka pähklid',
      hintHoldMagpieCost: 'Harakas ootab',
    },
    shape_shift: {
      title: 'Kujundaja',
      desc: 'Ehita kujundeid tükkidest',
      gameDescription:
        'Lohista geomeetrilised tükid lauale ja paiguta need pildile vastavusse. Puuduta tükki, et teda 90° pöörata. Mõnes režiimis tuleb ehitada kujund ise või leida üleliigne tükk.',
      instructions: {
        match: 'Lohista tükid õigetesse kohtadesse',
        rotate: 'Puuduta pööramiseks, lohista paigutamiseks',
        build: 'Ehita kujund tükkidest',
        expert: 'Üks tükk on üleliigne!',
      },
      tapToRotate: 'Puuduta pööramiseks',
      dragToPlace: 'Lohista paigutamiseks',
      dragHint: 'Alustamiseks lohista kujund lauale',
      firstMovePrompt: 'Lohista tükk sobivale varjule',
      remainingCount: 'Jäänud {count} tükki',
      adjustPlacedPieces: 'Sobita tükid varjudega',
      allPiecesPlaced: 'Kõik tükid on laual',
      hintOutline: 'Näita värve',
      hintPlacePiece: 'Paiguta üks tükk',
      hintOutlineCost: 'Näita värve',
      hintPlacePieceCost: 'Paiguta üks tükk',
      hintOutlineUsed: 'Kontuur juba kasutatud',
      hintPlacePieceUsed: 'Üks juba paigutatud',
      hintOutlineDescription: 'Näita korraks värvilist lahenduse kontuuri',
      hintPlacePieceDescription: 'Paigutan ühe tüki sinna õigesse kohta',
      hintText:
        'Lohista kujundid sobivatele varjudele. Puuduta pööramiseks. Vihje võib värvid korraks ette näidata.',
      rotateButton: 'Pööra 90°',
      orUse: 'või kasuta',
      piecesRemaining: 'Tükke jäänud',
      complete: 'Suurepärane!',
      tryAgain: 'Proovi uuesti',
      categories: {
        shapes: 'Kujundid',
        animals: 'Loomad',
        objects: 'Esemed',
        letters: 'Tähed',
        abstract: 'Abstraktsed',
      },
      puzzleNames: {
        simple_square: 'Ruut',
        simple_house: 'Maja',
        simple_tree: 'Puu',
        simple_diamond: 'Romb',
        ice_cream: 'Jäätis',
        cat_face: 'Kass',
        fish: 'Kala',
        boat: 'Paat',
        arrow_right: 'Nool',
        mushroom: 'Seen',
        butterfly: 'Liblikas',
        rocket: 'Rakett',
        bird: 'Lind',
        heart: 'Süda',
        star: 'Täht',
        castle: 'Loss',
      },
    },
    star_mapper: {
      title: 'Tähistaevas',
      desc: 'Õpi tundma Eesti taeva tähtkujusid',
      gameDescription:
        'Päris tähistaevas Eesti kohal. Joonista tähtkuju täht-tähelt, nimeta see, joonista mälu järgi või leia see taevast üles. Iga leitud tähtkuju süttib Minu taevas.',
    },
    shape_dash: {
      title: 'Kujundite jooks',
      desc: 'Hüppa ja vali väravas õige kujund',
      gameDescription:
        'Orav läheb koju pessa ja teel on viis lõiku: kännud, vesiroosid, köied, liumägi ja lend. Puuduta ekraani või vajuta tühikut. Liumäel ja lennul hoia sõrme all. Väravas orav ootab, kuni valid õige kujundi. Kui kukud, proovid samast kohast uuesti ja elu ei kao. Pähklid jäävad pessa ja toovad sinna uusi oravaid.',
      how: {
        stumps: 'Puuduta, et hüpata',
        leaves: 'Puuduta, et lehele hüpata',
        ropes: 'Puuduta, et lahti lasta',
        slope: 'Allamäge hoia, ülesmäge lase lahti',
        glide: 'Hoia all, siis tõused',
      },
      nuts: 'Pähkleid kaasas:',
      gateRight: 'Õige! Värav on lahti.',
      gateWrong: 'Vale kujund. Proovi teist.',
      tripped: 'Orav komistas. Proovi uuesti.',
      fellIn: 'Orav kukkus vette. Proovi uuesti.',
      stung: 'Mesilane! Pähkleid kukkus maha.',
      newFriend: 'Pessa tuli uus sõber!',
      inNest: 'Pähkleid pesas: {count}.',
      nextFriend: 'Uus sõber tuleb, kui neid on {count}.',
      hintRevealGateCost: 'Näita õiget kujundit',
    },
    battlelearn: {
      title: 'Laevade uputamine',
      desc: 'Uputa laevad ja õpi matemaatikat',
      gameDescription:
        'Laevad on järvel udu sees. Vasta küsimusele ja saad kolm käbi. Puuduta ruutu ja käbi lendab sinna. Kui tabad laeva, saad käbi tagasi. Uputa kõik laevad.',
      hintRevealEmptyCost: 'Näita üht tühja ruutu',
      hintRevealCost: 'Näita üht laeva asukohta',
      hintEliminateCost: 'Eemalda üks vale vastus',
    },
    battlelearn_multiplication: {
      title: 'Laevade uputamine: korrutustabel',
      desc: 'Uputa laevad korrutustabeli abil',
      hintRevealEmptyCost: 'Näita üht tühja ruutu',
      hintRevealCost: 'Näita üht laeva asukohta',
      hintEliminateCost: 'Eemalda üks vale vastus',
    },
    battlelearn_multiplication_1_5: {
      title: 'Laevade uputamine: korrutustabel 1-5',
      desc: 'Uputa laevad korrutustabeliga 1-5',
      hintRevealEmptyCost: 'Näita üht tühja ruutu',
      hintRevealCost: 'Näita üht laeva asukohta',
      hintEliminateCost: 'Eemalda üks vale vastus',
    },
  },

  // Difficulty levels
  difficulty: {
    easy: 'Lihtne',
    medium: 'Keskmine',
    hard: 'Raske',
  },

  // Star Mapper game
  starMapper: {
    title: 'Tähistaevas',
    task: {
      draw: 'Joonista {name}',
      memory: 'Joonista {name} mälu järgi',
      find: 'Leia taevast {name}',
      drawUnnamed: 'Joonista tähtkuju',
    },
    moment: '{month} õhtu, kell {hour}',
    momentNight: '{month} öö, kell {hour}',
    months: [
      'Jaanuari',
      'Veebruari',
      'Märtsi',
      'Aprilli',
      'Mai',
      'Juuni',
      'Juuli',
      'Augusti',
      'Septembri',
      'Oktoobri',
      'Novembri',
      'Detsembri',
    ],
    findTap: 'Kui leiad, puuduta seda',
    linesLeft: 'Veel {count} joont',
    linesLeftOne: 'Veel 1 joon',
    undo: 'Võta tagasi',
    hint: 'Vihje',
    hints: {
      shape: 'Näita kuju',
      nextLine: 'Järgmine joon',
      hop: 'Tähehüpe',
    },
    mySky: 'Minu taevas',
    close: 'Sulge',
    next: 'Edasi',
    nameQuestion: 'Mis tähtkuju see on?',
    found: 'Leitud',
    wellDrawn: 'Hästi joonistatud!',
    bestSeen: 'Kõige paremini paistab {month} õhtul.',
    bestSeenAlways: 'Paistab Eestis igal selgel ööl.',
    source: 'Allikas: {title}',
    starLabel: 'Täht {name}',
    starNumber: 'Täht {n}',
    selected: 'valitud',
    seasons: {
      winter: 'Talvetaevas',
      spring: 'Kevadtaevas',
      summer: 'Suvetaevas',
      autumn: 'Sügistaevas',
    },
    clockLabel: 'Aeg koiduni',
    seasonDone: {
      winter: 'Kõik talvetähtkujud leitud!',
      spring: 'Kõik kevadtähtkujud leitud!',
      summer: 'Kõik suvetähtkujud leitud!',
      autumn: 'Kõik sügistähtkujud leitud!',
    },
    treasure: 'Aare',
    treasureLabel: 'Peidetud aare',
    meteorLabel: 'Meteoor',
    owl: {
      label: 'Huu, ütle uuesti',
      draw: 'Ühenda rõngaga tähed.',
      memory: 'Nüüd ilma rõngasteta!',
      find: 'Liiguta taevast ja otsi.',
      foundInSky: 'Leidsid! Nüüd joonista.',
      name: 'Kas tead, kes see on?',
      shape: 'Vaata kuju hästi.',
      nextLine: 'Selle joone tõmbasin sulle.',
      hop: 'Mine noole järgi.',
      hopPolaris: 'Vankri kaks tähte näitavad Põhjanaela poole.',
      dawnNear: 'Kiirusta, koit tuleb!',
    },
    treasures: {
      pleiades: {
        name: 'Sõelatähed',
        folk: 'Rahvasuus Sõel',
        desc: 'Tihe täheparv Sõnni tähtkujus. Palja silmaga on näha kuus või seitse tähte.',
      },
      andromeda_galaxy: {
        name: 'Andromeeda galaktika',
        desc: 'Meie naabergalaktika, kõige kaugem asi, mida palja silmaga näeb.',
      },
      mizar_alcor: {
        name: 'Miitsar ja Alkor',
        folk: 'Rahvasuus Härg ja Hunt',
        desc: 'Suure Vankri aisa keskmise tähe kõrval on pisike täheke.',
      },
      orion_nebula: {
        name: 'Orioni udukogu',
        desc: 'Suur gaasipilv, kus sünnivad uued tähed.',
      },
      double_cluster: {
        name: 'Perseuse kaksikparv',
        desc: 'Kaks täheparve kõrvuti Kassiopeia lähedal.',
      },
      albireo: {
        name: 'Albireo',
        desc: 'Luige noka täht. Teleskoobiga on näha kaks tähte, kuldne ja sinine.',
      },
      meteor: {
        name: 'Meteoor',
        desc: 'Kosmosest tulnud kivike põleb õhus ja jätab hetkeks valgusjälje.',
      },
    },
    directions: { north: 'põhi', east: 'ida', south: 'lõuna', west: 'lääs' },
    starNames: {
      '11767': 'Põhjanael',
      '91262': 'Vega',
      '102098': 'Deneb',
      '97649': 'Altair',
      '24436': 'Rigel',
      '27989': 'Betelgeuse',
      '21421': 'Aldebaran',
      '49669': 'Regulus',
      '37826': 'Pollux',
      '69673': 'Arktuurus',
      '24608': 'Kapella',
      '65378': 'Miitsar',
    },
    constellations: {
      ursa_major: {
        name: 'Suur Vanker',
        desc: 'Seitse heledat tähte: neli on vankri kast ja kolm selle aisad.',
        folk: 'Odamus, Taeva Vanker, Eelija vanker, Sandivanker',
        story:
          'Peedu sõitis härjavankriga läbi metsa, kui hunt kargas härjale kallale. Vanaisa tõstis nad kõik taevasse ja pani hundi karistuseks härja kõrvale vankrit vedama. Aisa keskmise tähe kõrval on pisike täheke: see on hunt, kes kisub ikka metsa poole.',
      },
      ursa_minor: {
        name: 'Väike Vanker',
        desc: 'Väikese vankri aisa otsas on Põhjanael, mis näitab põhja.',
        folk: 'Vaese mehe rattad',
        story:
          'Vana jutu järgi on väike vanker vaese rändaja oma. Tal pole raha ega leiba, nii et suurt vankrit pole tal vaja: temale piisab väikesest.',
      },
      cassiopeia: { name: 'Kassiopeia', desc: 'Viis heledat tähte moodustavad W- või M-tähe.' },
      orion: {
        name: 'Orion',
        desc: 'Neli heledat nurka ja keskel kolm tähte reas nagu vöö.',
        folk: 'Koot ja Reha; vöö: Oda, Sandisauad, Moosese kepp',
        story:
          'Vanad eestlased nägid Orionis viljapeksu tööriistu, koodi ja reha. Kui Koodid ja Rehad mardipäeva ajal hommikuks looja läksid, oodati head viljaaastat.',
      },
      cygnus: {
        name: 'Luik',
        desc: 'Suur rist Linnutee sees, ülemises otsas hele Deneb.',
        folk: 'Suur Rist',
        story:
          'Linnutee on lindude tee. Vanaisa tegi selle taevasse, et rändlinnud leiaksid öösel tee soojale maale ja kevadel koju tagasi. Linde juhib üks valge lind, luige sarnane.',
      },
      lyra: {
        name: 'Lüüra',
        desc: 'Väga hele Vega ja tema kõrval väike tähtedest rööpkülik.',
        folk: 'Kaarikud; Vega on Voorimees',
        story:
          'Vaesel voorimehel olid hobuste asemel ainult kaks kitse. Ta ehitas kaks kaarikut, rakendas kitsed ette ja vedas usinalt koormaid. Usinuse eest pani Vanaisa ta täheks taevasse.',
      },
      pegasus: {
        name: 'Pegasus',
        desc: 'Neli tähte suure ruudu nurkades, sügisõhtul kõrgel lõunas.',
        folk: 'Nelikand',
      },
      leo: { name: 'Lõvi', desc: 'Tagurpidi küsimärk on lakk ja kolmnurk on saba.' },
      corona_borealis: { name: 'Põhjakroon', desc: 'Väike tähtede poolring nagu kroon.' },
      gemini: {
        name: 'Kaksikud',
        desc: 'Kaks heledat tähte, Kastor ja Pollux, on kaksikute pead.',
      },
      cepheus: {
        name: 'Kefeus',
        desc: 'Tähtedest maja, mille katusetipp osutab Põhjanaela poole.',
      },
      aquila: { name: 'Kotkas', desc: 'Hele Altair kahe tuhmima tähe vahel Linnutee ääres.' },
      taurus: { name: 'Sõnn', desc: 'Punakas Aldebaran on sõnni silm, sarved ulatuvad kaugele.' },
      auriga: { name: 'Veomees', desc: 'Viisnurk, mille nurgas on hele Kapella.' },
      andromeda: {
        name: 'Andromeeda',
        desc: 'Pikk tähtede rida, mis algab Pegasuse ruudu nurgast.',
      },
      bootes: { name: 'Karjane', desc: 'Jäätisekoonuse kuju, mille otsas on oranž Arktuurus.' },
      canis_minor: { name: 'Väike Peni', desc: 'Ainult kaks tähte, neist hele Prokyon.' },
      aries: { name: 'Jäär', desc: 'Lühike kõver rida kolmest tähest Plejaadide kõrval.' },
      delphinus: {
        name: 'Delfiin',
        desc: 'Väike teemandikujuline tähtede salk Linnutee ääres.',
        folk: 'Väike Rist',
      },
      triangulum: { name: 'Kolmnurk', desc: 'Kolm tähte väikese kolmnurgana Andromeeda all.' },
      sagitta: { name: 'Nool', desc: 'Väike nool Linnutee sees, Kotka kohal.' },
      cancer: { name: 'Vähk', desc: 'Tuhm Y-kujuline tähtkuju Kaksikute ja Lõvi vahel.' },
      virgo: { name: 'Neitsi', desc: 'Suur kevadine tähtkuju heleda Spicaga.' },
      draco: { name: 'Lohe', desc: 'Pikk looklev saba Suure ja Väikese Vankri vahel.' },
      camelopardalis: { name: 'Kaelkirjak', desc: 'Väga tuhm tähtkuju Põhjanaela lähedal.' },
      canes_venatici: { name: 'Jahipenid', desc: 'Kaks tähte Suure Vankri aisa all.' },
      coma_berenices: { name: 'Berenike Juuksed', desc: 'Tuhm tähtede parv Lõvi saba taga.' },
      equuleus: { name: 'Hobu', desc: 'Pisike tähtkuju Pegasuse ja Delfiini vahel.' },
      lacerta: { name: 'Sisalik', desc: 'Siksakiline tähtede rida Luige ja Kassiopeia vahel.' },
      leo_minor: { name: 'Väike Lõvi', desc: 'Mõni tuhm täht Lõvi pea kohal.' },
      lynx: { name: 'Ilves', desc: 'Pikk tuhm tähtede rida Suure Vankri ja Kaksikute vahel.' },
      monoceros: { name: 'Ükssarvik', desc: 'Tuhm tähtkuju Orioni kõrval talvises Linnuteel.' },
      serpens: { name: 'Madu', desc: 'Mao pea on Põhjakrooni all, keha looklev rida.' },
      sextans: { name: 'Sekstant', desc: 'Väga tuhm tähtkuju Lõvi all.' },
      vulpecula: { name: 'Rebane', desc: 'Tuhm tähtkuju Luige ja Noole vahel.' },
      cetus: { name: 'Vaal', desc: 'Suur sügisene tähtkuju madalal lõunataevas.' },
      scutum: { name: 'Kilp', desc: 'Väike tähtkuju Linnutee heledas kohas, madalal lõunas.' },
      aquarius: { name: 'Veevalaja', desc: 'Sügisene tähtkuju madalal lõunataevas Pegasuse all.' },
    },
  },

  // BattleLearn game
  battlelearn: {
    aim: 'Kuhu lased?',
    shipsSunk: 'Uputatud',
    board: 'Järv. Laevu udu sees: {count}',
    cell: '{cell}, udu',
    shipsToCount: '{count} laeva',
    conesLeft: 'Käbisid alles: {count}',
    wrong: 'Vale vastus. Proovi teist.',
    won: 'Kõik laevad on põhjas!',
    shots: {
      miss: '{cell}: vesi',
      hit: '{cell}: tabamus',
      sunk: '{cell}: laev on põhjas',
      star: '{cell}: täht',
      heart: '{cell}: süda',
    },
    questions: {
      // Counting questions
      countShips: 'Mitu laeva?',
      // Arithmetic questions
      simpleAddition: '{a} + {b} = ?',
      simpleSubtraction: '{a} - {b} = ?',
      ammunition: 'Oli {total} käbi, ära on lastud {fired}. Mitu on alles?',
      missingNumber: '{a} + ? = {result}',
      missingNumberSub: '{a} - ? = {result}',
      // Comparison questions
      greaterThan: 'Kumb on suurem: {a} või {b}?',
      lessThan: 'Kumb on väiksem: {a} või {b}?',
      // Coordinate questions
      navigate: 'Laev on ruudus {start} ja liigub {moves} sammu paremale. Kuhu ta jõuab?',
      navigateLeft: 'Laev on ruudus {start} ja liigub {moves} sammu vasakule. Kuhu ta jõuab?',
      navigateUp: 'Laev on ruudus {start} ja liigub {moves} sammu üles. Kuhu ta jõuab?',
      navigateDown: 'Laev on ruudus {start} ja liigub {moves} sammu alla. Kuhu ta jõuab?',
      // Pattern questions
      patternNext: 'Järgmine arv: {pattern}, __',
      sequenceNext: 'Järgmine arv: {sequence}, __',
      // Word problems
      wordProblem1: 'Kapten nägi hommikul {a} ja õhtul {b} laeva. Mitu kokku?',
      wordProblem2: 'Laeval oli {total} meremeest, {left} läks maale. Mitu jäi laevale?',
      wordProblem3: 'Igal laeval on {perShip} purje. Mitu purje on {ships} laeval?',
      // Time-based
      timeProblem: 'Reis algas kell {start} ja kestis {duration} tundi. Mis kell see lõppes?',
      // Money counting
      coinProblem: 'Sul on {count} münti, igaüks {value} €. Mitu eurot on kokku?',
      // Multi-step
      twoStep: 'Sadamas oli {initial} laeva. {a} tuli, {b} läks. Mitu on nüüd?',
      // Logic puzzles
      logicPuzzle: 'Kui {a} > {b} ja {b} > {c}, siis {a} ? {c}',
      // Area/perimeter
      areaProblem: 'Võrk on {width} × {height} ruutu. Mitu ruutu selles on?',
      perimeterProblem: 'Võrk on {width} × {height} ruutu. Kui pikk on ümbermõõt?',
      // Advanced coordinate
      multiMove:
        'Laev on ruudus {start} ja liigub {right} sammu paremale, {up} üles. Kuhu ta jõuab?',
      // Vector addition
      vectorAdd:
        'Laev liigub {right1} sammu paremale, {up1} üles, {right2} paremale, {up2} üles. Mitu kokku?',
      // Distance
      distance: 'Laev on ruudus {coord1}, sadam ruudus {coord2}. Mitu sammu on sadamani?',
      // Multiplication
      multiplicationFact: '{a} × {b} = ?',
      fleetMultiply: 'Ühel laeval on {cannons} lippu. Mitu lippu on {ships} laeval?',
      // Formation problems
      formationCount: 'Ridades on {row1}, {row2} ja {row3} laeva. Mitu on kokku?',
    },
  },

  // Level label
  level: 'Tase',
} as const;

export type TranslationKey = typeof et;
