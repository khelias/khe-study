/**
 * Estonian translations
 * Eesti keele tõlked
 */
export const et = {
  // Common
  snakeSpeed: {
    label: 'Ussi kiirus',
    slow: 'aeglane',
    normal: 'keskmine',
    fast: 'kiire',
  },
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

  // KHE site header
  siteHeader: {
    homeLabel: 'KHE.ee avaleht',
    languageLabel: 'Keel',
    darkTheme: 'Tume teema',
  },

  // The site footer (@khelias/ui)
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
    confirmReset: 'Kas kustutada kõik salvestatud tulemused?',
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

  // Menu
  menu: {
    title: 'Tarkade mängud',
    stats: 'Statistika',
    achievements: 'Saavutused',
    tutorial: 'Õpetus',
    settings: 'Seaded',
    reset: 'Kustuta tulemused',
    sound: 'Heli',
    score: 'Skoor',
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
    timeUp: 'Aeg läbi!',
    returnToMenu: 'Tagasi menüüsse',
    highScore: 'Parim tulemus',
    newRecord: 'Uus rekord!',
    snakeSummary: {
      title: 'Selle ringi kokkuvõte',
      maxLength: 'Pikim uss',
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
    title: 'Statistika',
    gamesPlayed: 'Mängitud mänge',
    accuracy: 'Täpsus',
    bestStreak: 'Parim seeria',
    highestLevel: 'Kõrgeim tase',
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
    title: 'Saavutused',
    unlocked: 'Avatud',
    locked: 'Lukus',
    progress: 'Edenemine',
    modalTitle: 'Saavutused',
    collectedLabel: 'saavutust kogutud',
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
        desc: 'Jõua Matemaatikamälu tasemele 5',
      },
      pattern_pro: {
        title: 'Mustriproff',
        desc: 'Jõua Mustrirongi tasemele 5',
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
        desc: 'Kasvata madu vähemalt 11 lüli pikkuseks',
      },
      snake_growth_30: {
        title: 'Väga pikk madu',
        desc: 'Kasvata madu vähemalt 13 lüli pikkuseks',
      },
      snake_growth_max: {
        title: 'Maksimaalne madu',
        desc: 'Kasvata madu vähemalt 15 lüli pikkuseks',
      },
      syllable_master: {
        title: 'Silbimeister',
        desc: 'Jõua Silbimeistri tasemele 5',
      },
      sentence_detective: {
        title: 'Lausedetektiiv',
        desc: 'Jõua Lausedetektiivi tasemele 5',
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
        desc: 'Jõua Mõõtühikute tasemele 5',
      },
      compare_master: {
        title: 'Võrdlusmeister',
        desc: 'Jõua Arvude võrdlemise tasemele 5',
      },
      scale_master: {
        title: 'Kaalumeister',
        desc: 'Jõua Kaalude tasemele 5',
      },
      clock_master: {
        title: 'Kellameister',
        desc: 'Jõua Kellamängu tasemele 5',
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
    heading: 'Vali ise',
    starsLabel: 'tähte',
    showAchievements: 'Näita saavutusi',
    showStats: 'Näita statistikat',
    toggleSoundOn: 'Lülita heli sisse',
    toggleSoundOff: 'Lülita heli välja',
    demoStars: 'Tasuta tähed poes',
    deleteProgress: 'Kustuta salvestatud tulemused',
    showTutorial: 'Näita juhendit',
    tutorial: 'Juhend',
    starCollector: 'Tähtede koguja',
    newGame: 'Uus',
    language: 'Keel',
    editFavourites: 'Muuda lemmikuid',
    editFavouritesTitle: 'Vali mängud lemmikute sektsiooni',
    save: 'Salvesta',
    allFilter: 'Kõik',
    subjects: 'Valdkonnad',
    choosePack: 'Vali harjutus',
    packCount_one: '{count} harjutus',
    packCount_other: '{count} harjutust',
    picturePairsVariantLabel: 'Pildipaaride režiim',
    picturePairsVariantEmojiOnly: 'Emoji ↔ emoji',
    picturePairsVariantEmojiWord: 'Sõna ↔ emoji',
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
    sectionProfile: 'Profiil',
    sectionGame: 'Mäng',
    sectionProgress: 'Edenemine',
    sectionPreferences: 'Eelistused',
    sectionSystem: 'Süsteem',
    settingsTitle: 'Seaded',
  },

  // Mechanics — one entry per shared engine. The menu groups bindings by
  // mechanic and shows the title/desc here on the aggregate card.
  mechanics: {
    math_snake: {
      title: 'Numbrimadu',
      desc: 'Söö õun, mille peal on õige vastus',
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
    welcome: {
      title: 'Tere tulemast!',
      content: 'See on õppemäng, kus saad harjutada lugemist, matemaatikat ja loogikat!',
    },
    selectAge: {
      title: 'Tase kohandub',
      content:
        'Alusta sobivast mängust. Iga oskuse tase liigub edasi eraldi ja menüü näitab sinu praegust harjutustaset.',
    },
    selectGame: {
      title: 'Vali mäng',
      content: 'Vali mäng, mida soovid mängida. Igal mängul on oma teema ja raskusaste.',
    },
    answerCorrectly: {
      title: 'Vasta õigesti',
      content:
        'Mäng käib ringidena. Iga õnnestunud ring annab tähti ja kolm ringi tõstavad taseme.',
    },
    beCareful: {
      title: 'Ole ettevaatlik',
      content:
        'Igas ringis on kolm elu ja vale vastus võtab ühe. Uus ring algab jälle kolme eluga.',
    },
    collectAchievements: {
      title: 'Kogu saavutusi',
      content: 'Kogu medaleid ja jälgi oma statistikat menüü ülevalt!',
    },
    close: 'Sulge juhend',
    back: 'Tagasi',
    next: 'Järgmine',
    startGame: 'Alusta mängu!',
  },

  // Game screen
  gameScreen: {
    returnToMenu: 'Tagasi menüüsse',
    tipsLabel: 'Näpunäited',
    roundLabel: 'Ring',
    roundLives: 'Elusid alles: {count}',
    changeLevel: 'Muuda taset',
    gameDescriptionTitle: 'Kuidas mängida',
    starProgress: {
      one: '1/5 tähte',
      two: '2/5 tähte',
      three: '3/5 tähte',
      four: '4/5 tähte',
      last: 'Viimane täht!',
    },
    sentenceLogic: {
      selectCorrectPicture: 'Vali õige pilt',
      scene: 'Stseen',
      positions: {
        NEXT_TO: 'kõrval',
        ON: 'kohal',
        UNDER: 'all',
        IN_FRONT: 'ees',
        BEHIND: 'taga',
        INSIDE: 'sees',
      },
    },
    syllableBuilder: {
      instruction: 'Pane silbid õigesse järjekorda, et saada sõna',
      correct: 'Õige:',
    },
    letterMatch: {
      instruction: 'Leia sama täht väikese tähena',
    },
    wordBuilder: {
      instruction: 'Vaata pilti ja pane tähtedest sõna kokku',
      preFilled: 'Vihje: mõned tähed on juba õiges kohas!',
    },
    wordCascade: {
      triesLeft_one: '{count} katse jäänud',
      triesLeft_other: '{count} katset jäänud',
      outOfTries: 'Katsed otsas',
      letterLabel: 'Täht {letter}',
      tapThisLetter: 'Täht {letter}, puuduta seda',
    },
    pattern: {
      instruction: 'Jätka mustrit',
      feedbackReason: 'Muster kordub {pattern}. Järgmine peab olema {answer}.',
    },
    memoryMath: {
      pairsLabel: 'Paarid',
    },
    picturePairs: {
      pairsLabel: 'Paarid',
      movesLabel: 'Käigud',
      peekLabel: 'Jäta meelde!',
    },
    timeMatch: {
      oClock: 'kell {hour}',
      halfPast: 'pool {nextHour}',
      quarterPast: 'veerand {nextHour}',
      quarterTo: 'kolmveerand {nextHour}',
    },
    factDrill: {
      instruction: 'Vasta võimalikult kiiresti',
      keyboardHint: 'Kasuta numbriklahve ja vajuta Enter; Backspace kustutab.',
      timeLeftLabel: 'Aega',
      correctLabel: 'Õigeid',
      streakLabel: 'Seeria',
      bestStreakLabel: 'Parim seeria',
      submitLabel: 'Kinnita',
      clearLabel: 'Kustuta',
      placeholder: 'Vastus',
      feedbackCorrect: 'Õige!',
      feedbackWrong: 'Õige vastus oli {answer}',
      finalAccuracyLabel: 'Täpsus',
      restartLabel: 'Alusta uuesti',
    },
    selectLevel: 'Vali tase',
    currentLevel: 'Praegune tase',
    selectNewLevel: 'Vali uus tase',
    game: 'Mäng',
    hints: {
      wordBuilder: 'Sõna algab tähega',
      syllableBuilder: 'Sõna algab silbiga',
      balanceScale: 'Vasak pool on',
      balanceScaleRight: 'parem pool on',
      pattern: 'Vaata, mis mustrit järgib rong!',
      memoryMath: 'Pööra kaardid ümber ja leia paarid!',
      picturePairs: 'Leia pildi ja sõna paar!',
      sentenceLogic: 'Vaata, kus asub',
      sentenceLogicScene: 'stseenis!',
      roboPath: 'Robot peab jõudma rohelise aknaga lahtrisse!',
      mathSnake: 'Söö õun, mille peal on õige vastus!',
      timeMatch: 'Vaata kella osuteid!',
      unitConversion: 'Arvuta ümber!',
      compare_sizes: 'Võrdle suurusi hoolikalt!',
      shape_dash: 'Hüppa tühikuklahviga või puudutades; vali kujundiväravas õige vastus!',
      default: 'Proovi veel!',
    },
    hintButton: {
      show: 'Näita vihjet',
      used: 'Vihje on juba kasutatud',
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
        'Ütle pildid valjusti: õun, pirn, õun, pirn. Mis tuleb järgmisena?',
        'Otsi kohta, kus muster hakkab otsast peale.',
        'Vaata viimast vagunit ja mõtle, mis tuli selle järel eelmine kord.',
      ],
      sentence_logic: [
        'Loe lauset hoolikalt läbi!',
        'Vaata, kus objektid stseenis asuvad!',
        'Mõtle, mis on loogiline!',
      ],
      memory_math: [
        'Pööra kaardid ümber ja leia paarid!',
        'Mõtle, mis arvud kokku annavad tehte vastuse!',
        'Proovi meelde jätta, kus mis kaart on!',
      ],
      picture_pairs: [
        'Pööra kaardid ümber ja leia pildi ning sõna paar!',
        'Meenuta, kus pilt või sõna oli.',
        'Alusta vähemate paaridega ja lisa hiljem juurde.',
      ],
      balance_scale: [
        'Liida kokku täis kausi kaalud.',
        'Mõtle, kui palju on teisel kausil puudu.',
        'Suure arvu saad laduda mitmest kaalust: 5 ja 2 on kokku 7.',
      ],
      robo_path: [
        'Mõtle, kuidas robot peab liikuma!',
        'Vaata, kus on takistused!',
        'Proovi sammhaaval!',
      ],
      addition_snake: [
        'Mõtle enne, kuhu keerad: kivi või oma saba vastu põrgates kaotad elu. Serv viib teisele poole.',
        '6 + 7: tee enne kümme täis. 6 + 4 = 10, siis veel 3, kokku 13.',
        'Telefonis pühi sõrmega või puuduta nooli, arvutis kasuta nooleklahve.',
      ],
      addition_big_snake: [
        'Liida enne kümned, siis ühed: 37 + 25 on 30 + 20 = 50 ja 7 + 5 = 12, kokku 62.',
        'Mida pikem uss, seda rohkem tuleb ette mõelda, kuhu keerata.',
        'Telefonis pühi sõrmega või puuduta nooli, arvutis kasuta nooleklahve.',
      ],
      subtraction_snake: [
        'Kontrolli liitmisega: 12 − 5 = 7, sest 5 + 7 = 12.',
        'Küsimärk tähendab puuduvat arvu. Mõtle, mis arv sinna sobib.',
        'Telefonis pühi sõrmega või puuduta nooli, arvutis kasuta nooleklahve.',
      ],
      subtraction_big_snake: [
        'Lahuta enne kümned, siis ühed: 63 − 20 = 43, siis 43 − 8 = 35.',
        'Kontrolli liitmisega: 35 + 28 = 63.',
        'Telefonis pühi sõrmega või puuduta nooli, arvutis kasuta nooleklahve.',
      ],
      multiplication_snake: [
        '3 × 4 on kolm rida, igas reas neli tähte.',
        'Kui ei mäleta, liida: 4 × 3 = 3 + 3 + 3 + 3 = 12.',
        'Telefonis pühi sõrmega või puuduta nooli, arvutis kasuta nooleklahve.',
      ],
      multiplication_big_snake: [
        '7 × 8 ununeb kergesti: 7 × 10 = 70, võta ära 7 × 2 = 14, saad 56.',
        'Kahekordista: 6 × 8 on kaks korda 3 × 8, see on 24 + 24 = 48.',
        'Telefonis pühi sõrmega või puuduta nooli, arvutis kasuta nooleklahve.',
      ],
      multiplication_fact_drill_1_5: [
        'Proovi vastata peast, ilma sõrmedel lugemata.',
        'Vale vastus ei võta elu, seeria lihtsalt algab otsast.',
        'Mängi mitu korda järjest: vastused tulevad iga korraga kiiremini.',
      ],
      multiplication_fact_drill_1_10: [
        '7 × 8 ja 6 × 9 on kõige raskemad. Võta hetk ja mõtle rahulikult.',
        'Kui ununeb, mõtle lähedasele tehtele: 6 × 9 on 6 × 10 miinus 6, see on 54.',
        'Vale vastus ei võta elu, seeria lihtsalt algab otsast.',
      ],
      addition_fact_drill_within_20: [
        'Tee kümme täis: 7 + 6 = 7 + 3 + 3 = 13.',
        'Proovi vastata peast, ilma sõrmedel lugemata.',
        'Vale vastus ei võta elu, seeria lihtsalt algab otsast.',
      ],
      addition_fact_drill_within_100: [
        'Liida kümned ja ühed eraldi: 37 + 25 on 50 ja 12, kokku 62.',
        '29 + 16: liida 30 + 16 = 46 ja võta 1 ära, saad 45.',
        'Vale vastus ei võta elu, seeria lihtsalt algab otsast.',
      ],
      subtraction_fact_drill_within_20: [
        'Suurem arv on alati ees, nii et vastus ei lähe alla nulli.',
        'Kontrolli liitmisega: 12 − 5 = 7, sest 5 + 7 = 12.',
        'Proovi vastata peast, ilma sõrmedel lugemata.',
      ],
      subtraction_fact_drill_within_100: [
        'Lahuta enne kümned, siis ühed: 63 − 20 = 43, siis 43 − 8 = 35.',
        'Kontrolli liitmisega: 35 + 28 = 63.',
        'Mängi mitu korda järjest: vastused tulevad iga korraga kiiremini.',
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
        'Kui pikk osuti näitab kaheteistkümmet, on kell täpselt see tund, näiteks kell 3.',
        'Kui pikk osuti näitab kuut, ütle „pool“ ja järgmine tund, näiteks pool 4.',
      ],
      letter_match: [
        'Vaata suurt tähte ja leia väike!',
        'Mõtle, mis täht sobib!',
        'Suur ja väike täht on sama!',
      ],
      unit_conversion: [
        'Loe küsimust hoolikalt!',
        'Mõtle ühikute vahekordadele!',
        'Kontrolli vastust väikese näitega!',
      ],
      compare_sizes: [
        'Vali õige võrdlussümbol: < (väiksem), = (võrdne) või > (suurem)',
        'Vaata mõlemat poolt hoolikalt!',
        'Loe või võrdle suurusi!',
        'Mõtle, kumb on suurem!',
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
        'Otsi ainult seda tähte, mida sõna järgmisena vajab.',
        'Ütle sõna enne valjusti ja kuula, mis täht tuleb järgmisena.',
        'Kui jääd kinni, näitab vihje järgmist tähte.',
      ],
      word_cascade_long: [
        'Pikk sõna on sama reegel: otsi ainult järgmist tähte ja liigu vasakult paremale.',
        'Kui sõna on pikk, kasuta vihjet järgmise tähe näitamiseks.',
        'Ütle sõna enne alustamist valjusti läbi ja püüa siis tähed järjekorras kinni.',
      ],
      shape_dash: [
        'Vajuta tühikuklahvi või puuduta ekraani, et hüpata!',
        'Vältida tuleb kolmnurkseid okkaid ja kollaseid plokke.',
        'Kujundiväravas vali hüppe kõrgusega õige vastus.',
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
    yourStarBalance: 'Sinu tähed',
    starBalanceDescription:
      'Iga õnnestunud ring annab vähemalt viis tähte. Nende eest saad vihjeid ja teemasid.',
    lifetimeStars: 'Kokku teenitud',
    notEnoughStars: 'Pole piisavalt tähti',
    buyStars: 'Tasuta tähed',
    buyStarsDescription: 'Mängu näitamiseks. Need tähed ei lähe saavutuste alla.',
    buy50Stars: 'Lisa {count} tähte',
    themes: 'Teemad',
    themesDescription:
      'Teema muudab menüü ja mängude tausta. Ostetud teema jääb sulle ja teemat saad vahetada igal ajal.',
    tierCommon: 'Tavaline',
    tierRare: 'Haruldane',
    tierSpecial: 'Eriline',
    buyTheme: 'Osta',
    useTheme: 'Kasuta',
    themeInUse: 'Kasutusel',
    buyThemeLabel: 'Osta teema {name}, hind {cost} tähte',
    useThemeLabel: 'Kasuta teemat {name}',
    themeInUseLabel: 'Teema {name} on kasutusel',
  },

  // Robo path game
  roboPath: {
    removeCommand: 'Eemalda viimane käsk',
    runRobot: 'Käivita robot',
    addCommands: 'Lisa käsud...',
    youUsed: 'Sul kulus',
    commands: 'käsku',
    optimalIs: 'Lühim tee:',
    tryAgainButton: 'Proovi uuesti',
    continueButton: 'Jätka',
    greatJob: 'Tubli töö!',
    tryAgainForBetter: 'Kas proovid lühemat teed?',
    legendStart: 'Start',
    legendObstacle: 'Keelatud',
    legendGoal: 'Eesmärk',
    legendHint: 'Vihje',
    commandCount: 'Käsud',
    oneCommandLeft: 'Veel üks käsk',
  },

  // Unit conversion game
  unitConversion: {
    question: 'Mitu {to} on {value} {from}?',
    instruction: 'Arvuta ja vali õige vastus',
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
    done: 'Tehtud',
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
    count_one: '{count} kleeps',
    count_other: '{count} kleepsu',
    pathStickers: 'Raja kleepsud',
    achievementStickers: 'Saavutuste kleepsud',
    today: 'täna',
    yesterday: 'eile',
    back: 'Tagasi menüüsse',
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
  roundEnd: {
    reachedTitle: 'Ring tehtud!',
    lostTitle: 'Elud said otsa',
    levelUp: 'Uus tase: {level}!',
    newAchievement: 'Uus saavutus',
    levelPassed: 'Selle taseme oled juba läbinud.',
    roundsToLevel_one: 'Veel {count} ring ja tuleb tase {level}.',
    roundsToLevel_other: 'Veel {count} ringi ja tuleb tase {level}.',
    timedGoal: 'Ring läheb arvesse, kui vastad vähemalt 10 korda ja peaaegu kõik õigesti.',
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
        'Näed pilti ja segamini tähti. Vali tähed õiges järjekorras, alustades esimesest tähest.',
      hintRevealNextCost: 'Näita järgmist tähte',
      hintEliminateCost: 'Eemalda üks vale täht',
    },
    word_cascade: {
      title: 'Sõnakosk',
      desc: 'Tavalised sõnad',
      gameDescription:
        'Tähed langevad tulpades. Puuduta tähte, mida sõna järgmisena vajab, ja kirjuta sõna valmis. Kolm valet puudutust järjest võtavad ühe elu ja sõna algab otsast.',
      hintRevealNextCost: 'Näita järgmist tähte',
    },
    word_cascade_long: {
      title: 'Pikad sõnad',
      desc: 'Pikemad Sõnakose sõnad',
      gameDescription:
        'See on Sõnakose pikemate sõnade pakk. Puuduta langevaid tähti õiges järjekorras ja ehita 8-11 tähega sõna lõpuni valmis. Kui läheb keeruliseks, kasuta järgmise tähe vihjet.',
    },
    syllable_builder: {
      title: 'Silbimeister',
      desc: 'Pane silbid sõnaks kokku',
      gameDescription:
        'Näed pilti ja silpe. Puuduta silpe õiges järjekorras, nii et neist saab pildil oleva asja nimi. Kui eksid, puuduta sõnas olevat silpi ja see läheb tagasi.',
    },
    pattern: {
      title: 'Mustrirong',
      desc: 'Jätka mustrit',
      gameDescription:
        'Rongi vagunitel on pildid, mis korduvad kindlas järjekorras. Vali kolmest vagunist see, mis tuleb rongi lõppu järgmisena.',
      hintEliminateCost: 'Eemalda üks vale',
    },
    sentence_logic: {
      title: 'Lausedetektiiv',
      desc: 'Kus asub ese?',
      gameDescription:
        'Loe lauset, näiteks „Kass on diivani peal“. Vali pilt, kus ese on täpselt seal, kus lause ütleb.',
    },
    memory_math: {
      title: 'Matemaatikamälu',
      desc: 'Leia tehe ja vastus',
      gameDescription:
        'Pööra kaardid ümber ja leia paarid: üks kaart on tehe (nt 3+4) ja teine on vastus (7). Jäta meelde, kus kumb kaart on, et paarid kiiresti leida.',
      hintRevealPairCost: 'Näita üht paari',
    },
    picture_pairs: {
      title: 'Pildipaarid',
      desc: 'Leia pildi ja sõna paar',
      gameDescription:
        'Klassikaline mälumäng: pööra kaardid ümber ja leia pildi ja sõna paar. Alguses näed kaarte korraks, jäta nende kohad meelde.',
      hintRevealPairCost: 'Näita üht paari',
    },
    robo_path: {
      title: 'Roborada',
      desc: 'Juhi robotit käskudega',
      gameDescription:
        'Pane nooltega kirja, kuidas robot liigub, et ta jõuaks akuni. Kivist ei saa läbi minna. Kui käsud on valmis, vajuta „Käivita robot“.',
    },
    letter_match: {
      title: 'Tähedetektiiv',
      desc: 'Leia õige täht',
      gameDescription:
        'Näed suurt tähte. Leia valikutest sama täht väikese tähena. Alguses on valikus kolm tähte, hiljem neli.',
    },
    unit_conversion: {
      title: 'Mõõtühikud',
      desc: 'Muunda ühikuid',
      gameDescription:
        'Teisenda ühest mõõtühikust teise (nt meetrid sentimeetriteks, kilogrammid grammideks). Loe ülesannet hoolikalt ja vali õige vastus.',
      hintEliminateCost: 'Eemalda üks vale',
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
      title: 'Kellamäng',
      desc: 'Määra kellaaeg',
      gameDescription:
        'Vaata kella osuteid: lühike näitab tundi, pikk minuteid. Vali õige kellaaeg. Alguses on vastused sõnadega, näiteks „kell 3“ või „pool 4“, hiljem numbritega, näiteks 3:05.',
      hintEliminateCost: 'Eemalda üks vale aeg',
    },
    addition_snake: {
      title: 'Liitmisuss',
      desc: 'Liitmine kuni 20',
      gameDescription:
        'Uss roomab ise, sina juhid teda. Vastused on kuni 20: söö õun, mille peal on õige vastus.',
      hintEliminateCost: 'Eemalda üks vale',
    },
    addition_big_snake: {
      title: 'Suur liitmisuss',
      desc: 'Liitmine kuni 100',
      gameDescription:
        'Uss roomab ise, sina juhid teda. Vastused on kuni 100: söö õun, mille peal on õige vastus.',
      hintEliminateCost: 'Eemalda üks vale',
    },
    subtraction_snake: {
      title: 'Lahutususs',
      desc: 'Lahutamine kuni 20',
      gameDescription:
        'Uss roomab ise, sina juhid teda. Vastused on kuni 20: söö õun, mille peal on õige vastus.',
      hintEliminateCost: 'Eemalda üks vale',
    },
    subtraction_big_snake: {
      title: 'Suur lahutususs',
      desc: 'Lahutamine kuni 100',
      gameDescription:
        'Uss roomab ise, sina juhid teda. Vastused on kuni 100: söö õun, mille peal on õige vastus.',
      hintEliminateCost: 'Eemalda üks vale',
    },
    multiplication_snake: {
      title: 'Korrutususs',
      desc: 'Korrutustabel 1–5',
      gameDescription:
        'Uss roomab ise, sina juhid teda. Tehtes on arvud 2 kuni 5: söö õun, mille peal on õige vastus.',
      hintEliminateCost: 'Eemalda üks vale',
    },
    multiplication_big_snake: {
      title: 'Suur korrutususs',
      desc: 'Korrutustabel 1–10',
      gameDescription:
        'Uss roomab ise, sina juhid teda. Tehtes on arvud 2 kuni 10: söö õun, mille peal on õige vastus.',
      hintEliminateCost: 'Eemalda üks vale',
    },
    multiplication_fact_drill_1_5: {
      title: 'Korrutussprint 1–5',
      desc: 'Korrutustabel 1–5 kiires tempos',
      gameDescription:
        'Lahenda 60 sekundi jooksul nii palju korrutustehteid kui jõuad (arvud 2–5). Vale vastus katkestab seeria, aga elu ei võta.',
    },
    multiplication_fact_drill_1_10: {
      title: 'Korrutussprint 1–10',
      desc: 'Korrutustabel 1–10 kiires tempos',
      gameDescription:
        'Kogu korrutustabel (arvud 2–10) 60-sekundilises sprindis. Sobib kiiruse harjutamiseks, kui korrutustabel on juba tuttav.',
    },
    addition_fact_drill_within_20: {
      title: 'Liitmissprint 20',
      desc: 'Liitmine kuni 20 kiires tempos',
      gameDescription:
        '60-sekundiline liitmissprint arvudega 1–10 (summad kuni 20). Harjuta kiireid vastuseid peast.',
    },
    addition_fact_drill_within_100: {
      title: 'Liitmissprint 100',
      desc: 'Liitmine kuni 100 kiires tempos',
      gameDescription: 'Liitmissprint suuremate arvudega (summad kuni 100). Sobib 2.–3. klassile.',
    },
    subtraction_fact_drill_within_20: {
      title: 'Lahutussprint 20',
      desc: 'Lahutamine kuni 20 kiires tempos',
      gameDescription:
        '60-sekundiline lahutussprint arvudega kuni 20. Lahutame alati suuremast väiksema, nii jääb vastus nullist suuremaks.',
    },
    subtraction_fact_drill_within_100: {
      title: 'Lahutussprint 100',
      desc: 'Lahutamine kuni 100 kiires tempos',
      gameDescription: 'Lahutussprint arvudega kuni 100. Sobib 3. klassile.',
    },
    division_fact_drill_1_5: {
      title: 'Jagamissprint 1–5',
      desc: 'Jagamine 1–5 kiires tempos',
      gameDescription:
        'Jagamissprint korrutustabeli 1–5 põhjal. Iga tehe annab täisarvulise vastuse (12 ÷ 3 = 4). Sobib 3. klassile, kui korrutustabel on juba selge.',
    },
    division_fact_drill_1_10: {
      title: 'Jagamissprint 1–10',
      desc: 'Jagamine 1–10 kiires tempos',
      gameDescription:
        'Kogu korrutustabeli jagamine 60-sekundilises sprindis. Vastused on alati täisarvud. Sobib 3.–4. klassile.',
    },
    compare_sizes: {
      title: 'Arvude võrdlemine',
      desc: 'Võrdle arve',
      gameDescription:
        'Võrdle kaht arvu või kogust. Vali õige sümbol: < (väiksem), = (võrdne) või > (suurem). Vaata mõlemat poolt hoolikalt.',
      instruction: 'Võrdle pooli ja vali õige märk',
      leftBigger: 'Vasak on suurem',
      rightBigger: 'Parem on suurem',
      equal: 'Nad on võrdsed',
      leftItem: 'Vasak arv',
      rightItem: 'Parem arv',
      hintEliminateCost: 'Eemalda üks vale',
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
      desc: 'Hüppa, põigi ja vali õige kujund',
      gameDescription:
        'Tegelane jookseb ise edasi. Hüppamiseks vajuta tühikut või puuduta ekraani. Läbi õige kujundivärava joostes vastad küsimusele. Vale värav katkestab seeria, kaks valet järjest või kokkupõrge takistusega võtab elu.',
      tapToRetry: 'Vajuta uuesti proovimiseks',
      jumpLabel: 'Hüppa',
      playAreaLabel: 'Kujundite jooksu mänguala',
      completeLabel: 'Tase läbitud!',
      jumpHint: 'või puuduta hüppamiseks • Topelthüpe on olemas!',
      attemptLabel: 'Katse',
      scoreLabel: 'Skoor',
      starsLabel: 'Tähed',
      shieldLabel: 'Kilp',
      hintRevealGateCost: 'Näita õiget väravat',
      hintSlowTimeCost: 'Aeglusta aega väravate juures',
      gateApproaching: 'Kujundi värav ees!',
      gateCorrect: 'Õige värav! +200',
      gateWrong: 'Vale värav!',
      consecutiveWrongWarning: 'Hoiatus: Veel üks vale värav = kokkupõrge!',
      oneMoreWrongWarning: 'Veel üks vale ja põrkad kokku!',
      wrongGateNextWarning: 'Vale värav! Järgmine eksimus võtab elu.',
      shieldLost: 'Kilp kadus!',
      shapeNames: {
        Triangle: 'Kolmnurk',
        Square: 'Ruut',
        Pentagon: 'Viisnurk',
        Hexagon: 'Kuusnurk',
        Circle: 'Ring',
        Rectangle: 'Ristkülik',
        Rhombus: 'Romb',
        Oval: 'Ovaal',
      },
      questions: {
        triangleSides: 'Mitu külge on kolmnurgal?',
        squareSides: 'Mitu külge on ruudul?',
        pentagonSides: 'Mitu külge on viisnurgal?',
        hexagonSides: 'Mitu külge on kuusnurgal?',
        circleSides: 'Mitu külge on ringil?',
        rectangleSides: 'Mitu külge on ristkülikul?',
        triangleName: 'Kolmnurk – mitu külge?',
        squareName: 'Ruut – mitu külge?',
        triangleVertices: 'Mitu tippu on kolmnurgal?',
        squareVertices: 'Mitu tippu on ruudul?',
        rectangleCorners: 'Mitu nurka on ristkülikul?',
        hexagonSidesAlt: 'Mitu külge on kuusnurgal?',
        whichThree: 'Millisel kujul on 3 külge?',
        whichFour: 'Millisel kujul on 4 külge?',
        whichSix: 'Millisel kujul on 6 külge?',
        circleEdges: 'Mitu serva on ringil?',
        whichFive: 'Millisel kujul on 5 külge?',
        whichZero: 'Millisel kujul on 0 külge?',
        octagonSides: 'Mitu külge on kaheksanurgal?',
        triangleCorners: 'Mitu nurka on kolmnurgal?',
        squareCorners: 'Mitu nurka on ruudul?',
        pentagonVertices: 'Mitu tippu on viisnurgal?',
        hexagonVertices: 'Mitu tippu on kuusnurgal?',
        rectangleSidesCount: 'Mitu külge on ristkülikul?',
        rhombusSides: 'Mitu külge on rombil?',
        ovalSides: 'Mitu külge on ovaalil?',
        starPoints: 'Mitu tippu on viisnurksel tähel?',
      },
    },
    battlelearn: {
      title: 'Laevade uputamine',
      desc: 'Uputa laevad ja õpi matemaatikat',
      gameDescription:
        'Vali ruut ruudustikul: kui seal on laev, saad tabamuse; kui tühi, läks mööda. Mõnel ruudul tuleb vastata matemaatika- või loogikaküsimusele. Võiduks uputa kõik laevad.',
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
    title: 'Laevade uputamine',
    desc: 'Uputa laevad ja õpi matemaatikat',
    instructions: 'Vali ruut! Küsimusele vastad siis, kui tabad ülesanderuutu.',
    answerToContinue: 'Vasta küsimusele, et jätkata tulistamist:',
    shipsSunk: 'Uputatud',
    strikesAriaLabel: '{count} vee tabamust enne elu kaotamist',
    hit: 'Tabamus!',
    miss: 'Mööda! Vasta küsimusele.',
    alreadyShot: 'Sinna oled juba lasknud!',
    questions: {
      // Counting questions
      countShips: 'Mitu laeva?',
      countObjects: 'Mitu {item}?',
      // Arithmetic questions
      simpleAddition: '{a} laeva + {b} laeva = ?',
      simpleSubtraction: '{a} laeva - {b} laeva = ?',
      ammunition: 'Oli {total} torpeedot, tulistatud on {fired}. Kui palju on alles?',
      missingNumber: '{a} + ? = {result}',
      missingNumberSub: '{a} - ? = {result}',
      // Comparison questions
      greaterThan: 'Kumb on suurem: {a} või {b}?',
      lessThan: 'Kumb on väiksem: {a} või {b}?',
      // Coordinate questions
      navigate: 'Alguspositsioon {start}. Liigu {moves} sammu paremale. Uus koordinaat?',
      navigateLeft: 'Alguspositsioon {start}. Liigu {moves} sammu vasakule. Uus koordinaat?',
      navigateUp: 'Alguspositsioon {start}. Liigu {moves} sammu üles. Uus koordinaat?',
      navigateDown: 'Alguspositsioon {start}. Liigu {moves} sammu alla. Uus koordinaat?',
      // Pattern questions
      patternNext: 'Signaali muster: {pattern}, __',
      sequenceNext: 'Järgmine arv: {sequence}, __',
      // Word problems
      wordProblem1: 'Kapten nägi hommikul {a} laeva ja õhtul {b} laeva. Mitu laeva ta kokku nägi?',
      wordProblem2:
        'Laeval oli {total} meremeest. Seejärel lahkus {left} meremeest. Mitu jäi laevale?',
      wordProblem3:
        'Igal laeval on {perShip} kahurit. Kui laevu on {ships}, mitu kahurit on kokku?',
      // Time-based
      timeProblem:
        'Reis algas kell {start}:00 ja kestis {duration} tundi. Millal reis lõppes? (anna vastuseks tunninumber)',
      // Money counting
      coinProblem: 'Sul on {count} münti, igaüks {value}€ väärt. Kui palju raha kokku?',
      // Multi-step
      twoStep:
        'Sadamasse saabus {a} laeva ja lahkus {b} laeva. Algselt oli seal {initial} laeva. Mitu laeva on nüüd sadamas?',
      // Logic puzzles
      logicPuzzle: 'Kui {a} > {b} ja {b} > {c}, siis {a} ? {c} (vali: >, < või =)',
      // Area/perimeter
      areaProblem:
        'Laeva võrk on {width} × {height} ruutu suur. Kui suur on pindala (ruutühikutes)?',
      perimeterProblem: 'Doki võrk on {width} × {height} ruutu. Kui pikk on ümbermõõt (ühikutes)?',
      // Direction sequences
      // Advanced coordinate
      multiMove:
        'Alguspunkt on {start}. Liigu {right} sammu paremale ja {up} sammu üles. Mis on uus koordinaat?',
      // Vector addition
      vectorAdd:
        'Laev liigub {right1} sammu paremale ja {up1} sammu üles, siis {right2} sammu paremale ja {up2} sammu üles. Mitu sammu kokku?',
      // Distance
      distance: 'Laev asub {coord1}, sihtmärk on {coord2}. Mitu ühikut kaugusel?',
      // Multiplication
      multiplicationFact: '{a} × {b} = ?',
      fleetMultiply:
        'Ühel hävitajal on {cannons} kahurit. Hävitajaid on {ships}. Mitu kahurit on kokku?',
      // Formation problems
      formationCount:
        'Esimeses reas on {row1} laeva, teises reas {row2} laeva ja kolmandas reas {row3} laeva. Mitu laeva on kokku?',
      // Strategic positioning
    },
  },

  // Level label
  level: 'Tase',
} as const;

export type TranslationKey = typeof et;
