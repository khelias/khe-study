/**
 * English translations
 * Inglise keele tõlked
 */
export const en = {
  // Common
  controlPad: {
    up: 'Up',
    down: 'Down',
    left: 'Left',
    right: 'Right',
  },

  common: {
    yes: 'Yes',
    no: 'No',
    ok: 'OK',
    cancel: 'Cancel',
    confirm: 'Confirm',
    close: 'Close',
    save: 'Save',
    delete: 'Delete',
    edit: 'Edit',
    back: 'Back',
    next: 'Next',
    previous: 'Previous',
    refresh: 'Refresh',
    loading: 'Loading...',
    forStars_one: 'for {count} star',
    forStars_other: 'for {count} stars',
  },

  // Accessibility
  accessibility: {
    skipToContent: 'Skip to main content',
  },

  // The links at a page's foot
  siteFooter: {
    linksLabel: 'Page links',
    privacy: 'Privacy',
    hosting: 'Runs on a home server in Estonia',
  },

  // Error messages
  errors: {
    somethingWentWrong: 'Something went wrong',
    gameError: 'An error occurred in the game. Try refreshing the page.',
    refreshPage: 'Refresh page',
    unknownGameType: 'Unknown game type',
  },

  // Feedback messages
  feedback: {
    correct: [
      'Correct!',
      'Great!',
      'Very good!',
      'Fantastic!',
      'Wonderful!',
      'Good job!',
      'Perfect!',
      'Amazing!',
      'Wow!',
      'Well done!',
      'That was easy for you!',
      'Like a pro!',
    ],
    correctAnswerIs: 'The correct answer was {answer}',
    streakLine: '{count} in a row',
  },

  // Notification labels
  notifications: {
    hintTitle: 'Hint',
    tipTitle: 'Tip',
    infoTitle: 'Notice',
    closeTip: 'Close tip',
    closeHint: 'Close hint',
  },

  // Game categories
  categories: {
    language: {
      name: 'Language Games',
      description: 'Words, letters and sentences',
    },
    math: {
      name: 'Math',
      description: 'Calculations and measurements',
    },
    logic: {
      name: 'Logic',
      description: 'Patterns and programming',
    },
    memory: {
      name: 'Memory',
      description: 'Memory games',
    },
  },

  // Profiles
  profiles: {
    starter: {
      label: '5+',
      desc: 'Preschooler',
    },
    advanced: {
      label: '7+',
      desc: 'School child',
    },
  },

  // Home, the picker and the game's own menu
  home: {
    howOld: 'How old are you?',
    age: 'Age',
    whoPlays: 'Who is playing?',
    choose: 'Choose a game',
  },
  gameMenu: {
    playOn: 'Keep playing',
    home: 'Home',
    pairsWithWords: 'Pictures and words',
  },
  // Where a narrow tile may break a game's name
  tileBreaks: 'plication',

  // Menu
  menu: {
    title: 'Nupukas',
    stats: 'Statistics',
    settings: 'Settings',
    sound: 'Sound',
    stars: 'Stars',
    favourites: 'Favourites',
  },

  // Game
  game: {
    stars: 'Stars',
    score: 'Score',
    level: 'Level',
    hint: 'Hint',
    skip: 'Skip',
    submit: 'Submit',
    correct: 'Correct',
    wrong: 'Wrong',
    raceOver: 'The race is over!',
    highScore: 'High score',
    newRecord: 'New Record!',
    snakeSummary: {
      title: 'Round summary',
      maxLength: 'Longest snake',
      accuracy: 'Accuracy',
      bestStreak: 'Best streak',
      factsAttempted: 'Facts',
      hardestFacts: 'Practice these next time',
      noMistakes: 'No mistakes, well done!',
      noFactsAttempted: "You didn't reach any facts this run. Try again!",
    },
  },

  // Stats
  stats: {
    gamesPlayed: 'Games played',
    accuracy: 'Accuracy',
    bestStreak: 'Best streak',
    totalStars: 'Lifetime stars earned',
    spendableStars: 'Star balance',
    spendableStarsHint: 'Use these for hints and themes.',
    lifetimeStarsHint: 'Does not go down when you spend stars in the shop.',
    totalScore: 'Total score',
    playTime: 'Play time',
    achievements: 'Achievements',
    streakSuffix: 'correct in a row',
    perGame: 'per game',
    noGamesPlayed: 'No game types played yet',
    mostPlayedGames: 'Most played games',
    gamesLabel: 'games',
  },

  // Achievements
  achievements: {
    progress: 'Progress',
    items: {
      first_game: {
        title: 'First Step',
        desc: 'Play your first game',
      },
      perfect_5: {
        title: 'Perfect Streak',
        desc: 'Answer 5 tasks correctly in a row',
      },
      word_master: {
        title: 'Word Master',
        desc: 'Reach Word Master level 5',
      },
      math_whiz: {
        title: 'Math Whiz',
        desc: 'Reach level 5 in Magpie Sums',
      },
      pattern_pro: {
        title: 'Pattern Pro',
        desc: 'Reach level 5 in Song Train',
      },
      score_100: {
        title: '100 Points',
        desc: 'Collect 100 points',
      },
      score_500: {
        title: '500 Points',
        desc: 'Collect 500 points',
      },
      persistent: {
        title: 'Persistent',
        desc: 'Play 10 games',
      },
      all_games: {
        title: 'All Games',
        desc: 'Try every game type',
      },
      star_collector_50: {
        title: 'Star Collector',
        desc: 'Collect 50 stars',
      },
      star_collector_100: {
        title: 'Star Master',
        desc: 'Collect 100 stars',
      },
      star_collector_250: {
        title: 'Star Legend',
        desc: 'Collect 250 stars',
      },
      snake_master: {
        title: 'Snake Master',
        desc: 'Reach Number Snake level 5',
      },
      snake_growth_20: {
        title: 'Long Snake',
        desc: 'Grow the snake to at least 25 segments',
      },
      snake_growth_30: {
        title: 'Very Long Snake',
        desc: 'Grow the snake to at least 40 segments',
      },
      snake_growth_max: {
        title: 'Maximum Snake',
        desc: 'Grow the snake to at least 55 segments',
      },
      syllable_master: {
        title: 'Syllable Master',
        desc: 'Reach Syllable Master level 5',
      },
      sentence_detective: {
        title: 'Hide and seek master',
        desc: 'Reach Hide and seek level 5',
      },
      robo_master: {
        title: 'Robo Master',
        desc: 'Reach Robo Path level 5',
      },
      letter_detective: {
        title: 'Letter Detective',
        desc: 'Reach Letter Detective level 5',
      },
      unit_master: {
        title: 'Unit Master',
        desc: 'Reach level 5 in The Bridge',
      },
      compare_master: {
        title: 'Compare Master',
        desc: 'Reach level 5 in Faster than the magpie',
      },
      scale_master: {
        title: 'Scale Master',
        desc: 'Reach Scales level 5',
      },
      clock_master: {
        title: 'Clock master',
        desc: 'Reach level 5 in A day by the clock',
      },
      cascade_master: {
        title: 'Cascade Master',
        desc: 'Reach Word Cascade level 5',
      },
      cascade_perfect_10: {
        title: 'Cascade Champion',
        desc: 'Complete 10 Word Cascade games',
      },
      battlelearn_first_win: {
        title: 'First Fleet Sunk',
        desc: 'Win your first BattleLearn game',
      },
      battlelearn_captain: {
        title: 'BattleLearn Captain',
        desc: 'Reach BattleLearn level 5',
      },
      battlelearn_admiral: {
        title: 'BattleLearn Admiral',
        desc: 'Reach BattleLearn level 10',
      },
    },
  },

  // Menu specific
  menuSpecific: {
    demoStars: 'Free stars in the shop',
    deleteProgress: 'Delete saved progress',
    newGame: 'New',
    language: 'Language',
    editFavourites: 'Edit favourites',
    editFavouritesTitle: 'Choose favourites',
    save: 'Save',
    choosePack: 'Choose pack',
    packCount_one: '{count} pack',
    packCount_other: '{count} packs',
    learnersHeading: 'Learner',
    addLearner: 'Add a new learner',
    addLearnerTitle: 'Add learner',
    addLearnerNamePrompt: 'Learner name:',
    addLearnerNamePlaceholder: 'E.g. Alex',
    removeLearner: 'Delete learner',
    removeLearnerTitle: 'Delete learner',
    removeLearnerConfirm: 'Delete learner {name}?',
    deleteProgressTitle: 'Delete progress',
    deleteProgressConfirm: 'Delete all saved progress? This action cannot be undone.',
  },

  // Mechanics — one entry per shared engine. The menu groups bindings by
  // mechanic and shows the title/desc here on the aggregate card.
  mechanics: {
    math_snake: {
      title: 'Number snake',
      desc: 'Eat the apple with the right answer',
    },
    word_cascade: {
      title: 'Word cascade',
      desc: 'Catch letters and build words',
    },
    fact_drill: {
      title: 'Fact sprint',
      desc: 'Answer facts at speed',
    },
    battlelearn: {
      title: 'BattleLearn',
      desc: 'Sink ships with answers',
    },
  },

  // Tutorial
  tutorial: {
    path: {
      title: "Today's path",
      content:
        'Three games wait on the home page each day: the ones that need the most practice, or what you choose on this page.',
    },
    rounds: {
      title: 'Three lives',
      content: 'A wrong answer costs a life. A new round starts with three again.',
    },
    levels: {
      title: 'Levels go up',
      content:
        "Three successful rounds raise a game's level. Each game has its own, shown in the game's menu.",
    },
    rewards: {
      title: 'Stickers and stars',
      content:
        'A round on the path adds a sticker to the album, and every successful round gives stars. Stars buy a new background in the shop and hints in the games.',
    },
  },

  // Game screen
  gameScreen: {
    returnToMenu: 'Return to menu',
    tipsLabel: 'Tips',
    roundLabel: 'Round',
    roundLives: 'Lives left: {count}',
    changeLevel: 'Change level',
    gameDescriptionTitle: 'How to play',
    syllableBuilder: {
      instruction: 'Put the syllables in order',
    },
    letterMatch: {
      instruction: 'Find the small letter',
    },
    wordBuilder: {
      instruction: 'Build the word',
    },
    oak: {
      block: 'Block {text}',
      laid: 'Block {text}, on the log in place {place}',
      right: 'Right: {word}',
      wrong: 'In the wrong place: {texts}',
    },
    wordCascade: {
      byFinger: 'Show with your finger where the squirrel runs.',
      byMouse: 'Click, and the squirrel follows the mouse.',
      look: 'Remember the word.',
      inOrder: 'Catch the letters of the word in order.',
      byPicture: 'What is in the picture? Catch its letters in order.',
      backwards: 'Catch this word from its end.',
      wrong: 'The letter {letter} does not go here.',
      prick: 'Ouch, a prickly chestnut!',
      steal: 'The magpie took the letter. Another one will come.',
      done: 'Done: {word}!',
      place: 'Letter {n} is missing',
    },
    mathSnake: {
      byFinger: 'Show the snake where to go with a finger.',
      byMouse: 'Click, and the snake follows the mouse.',
      answer: 'Eat the right number.',
      two: 'Eat two apples.',
      three: 'Eat three apples.',
      difference: 'Eat the larger number first.',
      up: 'Eat from the smallest to the largest.',
      down: 'Eat from the largest to the smallest.',
      count: 'Count by {step} from {first}.',
      countBack: 'Count back by {step} from {first}.',
      right: 'Right!',
      wrong: '{n} does not fit.',
      prick: 'Ouch, a hedgehog!',
    },
    magpieMemory: {
      start: 'Find the pairs!',
      rule: 'Look under two heaps.',
      newBoard: 'New heaps, another try.',
      yourTurn: 'Your turn!',
      goOn: 'Go again!',
      noPair: 'These are not a pair.',
      yours: 'The pair is yours!',
      magpieTurn: "The magpie's turn!",
      magpieNoPair: 'The magpie missed!',
      magpieFound: 'The magpie found a pair!',
      watch: 'Watch!',
      swaps: 'The magpie swaps two heaps.',
      won: 'You won!',
      draw: 'A draw!',
      lost: 'The magpie won!',
      result: 'You {child}, the magpie {magpie}',
      heap: 'Heap {n}',
    },
    factDrill: {
      start: 'You race the {rival}. Type the answer and off you go!',
      ahead: 'You are ahead!',
      behind: 'The {rival} is ahead.',
      nearly: 'The finish is near!',
      stumble: 'You stumbled! Look at the right answer.',
      won: 'You won the race!',
      lost: 'This time the {rival} was faster.',
      clearLabel: 'Clear',
      bestStreakLabel: 'Best streak',
      finalAccuracyLabel: 'Accuracy',
      rivals: {
        snail: 'snail',
        duck: 'duck',
        hedgehog: 'hedgehog',
        frog: 'frog',
        owl: 'owl',
        mouse: 'mouse',
        rooster: 'rooster',
        rabbit: 'rabbit',
        fox: 'fox',
      },
    },
    selectLevel: 'Select level',
    moreLevels: 'Playing opens more levels.',
    hints: {
      default: 'Try again!',
    },
    hintOffer: {
      youHave: 'You have {count}',
      take: 'Take the hint',
      tooFew_one: 'It costs {count} star. Finish a round to get stars.',
      tooFew_other: 'It costs {count} stars. Finish a round to get stars.',
    },
    tipButton: {
      show: 'Open tip',
      unavailable: 'Tip not available yet',
    },
    tips: {
      word_builder: [
        'Look at the picture and think what the word is.',
        'Look at the first letter: it helps you start!',
        'Think about which letters go together!',
      ],
      syllable_builder: [
        'Syllables are parts of a word. Put them together!',
        'See how the syllables fit together!',
        'Say the word out loud as you build it!',
      ],
      pattern: [
        'Sing along: bear, frog, bear, frog. Who sings next?',
        'Find the place where the song starts over.',
        'The button with the speaker sings the train to you again.',
      ],
      sentence_logic: [
        'The little word matters: behind the rock and on the rock are two places.',
        'When someone else was in the heap, remember where. You may be asked for it soon.',
        'The fox looks only in the places it said.',
        'Find each place in the picture before you hide the squirrel.',
      ],
      memory_math: [
        'Watch what the magpie turns over too. It helps you.',
        'When you see a sum, work out the answer at once. Then you know what to look for.',
        'When the magpie swaps two heaps, follow them with your eyes to the end.',
        'When you find a pair, you go again.',
      ],
      picture_pairs: [
        'Watch what the magpie turns over too. It helps you.',
        'Remember what lies side by side. Two things together are easier to keep in mind.',
        'When the magpie swaps two heaps, follow them with your eyes to the end.',
        'In the menu you choose whether to match pictures with words or two of the same picture.',
      ],
      balance_scale: [
        'Add up the weights on the full pan.',
        'Think how much the other pan still needs.',
        'Build a big number from several weights: 5 and 2 make 7.',
      ],
      robo_path: [
        "Trace the robot's way with your finger, then lay the cards along it.",
        'If the robot bumped, remember where, and mend only that part.',
      ],
      addition_snake: [
        'The snake can crawl over its own tail. Only a wrong apple costs a life.',
        '6 + 7: make ten first. 6 + 4 = 10, then 3 more, 13 in all.',
        'The snake follows your finger or the mouse. On a computer the arrow keys work too.',
      ],
      addition_big_snake: [
        'Add the tens first, then the ones: 37 + 25 is 30 + 20 = 50 and 7 + 5 = 12, 62 in all.',
        'Berries make the snake longer. A hedgehog takes some of its tail.',
        'The snake follows your finger or the mouse. On a computer the arrow keys work too.',
      ],
      subtraction_snake: [
        'Check with adding: 12 − 5 = 7, because 5 + 7 = 12.',
        'A question mark is a missing number. Think which number fits there.',
        'The snake follows your finger or the mouse. On a computer the arrow keys work too.',
      ],
      subtraction_big_snake: [
        'Take away the tens first, then the ones: 63 − 20 = 43, then 43 − 8 = 35.',
        'Check with adding: 35 + 28 = 63.',
        'The snake follows your finger or the mouse. On a computer the arrow keys work too.',
      ],
      multiplication_snake: [
        '3 × 4 is three rows with four stars in each row.',
        'If you forget, add: 4 × 3 = 3 + 3 + 3 + 3 = 12.',
        'The snake follows your finger or the mouse. On a computer the arrow keys work too.',
      ],
      multiplication_big_snake: [
        '7 × 8 is easy to forget: 7 × 10 = 70, take away 7 × 2 = 14, you get 56.',
        'Double it: 6 × 8 is two times 3 × 8, that is 24 + 24 = 48.',
        'The snake follows your finger or the mouse. On a computer the arrow keys work too.',
      ],
      multiplication_fact_drill_1_5: [
        'Try to answer from memory, without counting on your fingers.',
        'A wrong answer costs time, not a life. Better to think for a moment.',
        'Leave your rival far behind, and a much faster one comes next.',
      ],
      multiplication_fact_drill_1_10: [
        '7 × 8 and 6 × 9 are the hardest. Take a moment and think calmly.',
        'If you forget, use a nearby fact: 6 × 9 is 6 × 10 minus 6, that is 54.',
        'A wrong answer costs time, not a life. Better to think for a moment.',
      ],
      addition_fact_drill_within_20: [
        'Make ten: 7 + 6 = 7 + 3 + 3 = 13.',
        'Try to answer from memory, without counting on your fingers.',
        'A wrong answer costs time, not a life. Better to think for a moment.',
      ],
      addition_fact_drill_within_100: [
        'Add the tens and the ones apart: 37 + 25 is 50 and 12, 62 in all.',
        '29 + 16: add 30 + 16 = 46 and take 1 away, you get 45.',
        'A wrong answer costs time, not a life. Better to think for a moment.',
      ],
      subtraction_fact_drill_within_20: [
        'The bigger number always comes first, so the answer never goes below zero.',
        'Check with adding: 12 − 5 = 7, because 5 + 7 = 12.',
        'Try to answer from memory, without counting on your fingers.',
      ],
      subtraction_fact_drill_within_100: [
        'Take away the tens first, then the ones: 63 − 20 = 43, then 43 − 8 = 35.',
        'Check with adding: 35 + 28 = 63.',
        'Leave your rival far behind, and a much faster one comes next.',
      ],
      division_fact_drill_1_5: [
        'Dividing is multiplying backwards: 12 ÷ 3 = 4, because 3 × 4 = 12.',
        'Here the division always comes out exactly.',
        'If you forget, think of the times table.',
      ],
      division_fact_drill_1_10: [
        '56 ÷ 8: what number times 8 makes 56? 7 × 8 = 56, so the answer is 7.',
        'One times fact gives two divisions: 7 × 8 = 56, so 56 ÷ 8 = 7 and 56 ÷ 7 = 8.',
        'Here the division always comes out exactly.',
      ],
      time_match: [
        'The short hand shows the hour, the long hand the minutes.',
        'When the long hand points at 6, it is half past the hour, like half past three.',
        'A day is two rounds of the clock. Look at the wood to see if it is day or night.',
        'To stop the running clock, look where the long hand has to get to.',
      ],
      letter_match: [
        'Look at the capital letter and find the small one!',
        'Think which letter fits!',
        'A capital and a small letter can be the same letter!',
      ],
      unit_conversion: [
        'Look at the unit, not only the number: 2 m is much longer than 2 cm.',
        '1 m is 100 cm, and 1 kg is 1000 g.',
        'Tap a log you have laid once more to take it back.',
        'Before you send the animals over, work out whether the rest fit on the second trip.',
      ],
      compare_sizes: [
        'The magpie shows only at the last moment which heap it wants. Be there first!',
        'With two-digit numbers, look at the tens first.',
        'The more you get right, the faster the magpie flies.',
        'You lose no life when the magpie is faster.',
      ],
      shape_shift: [
        'Drag shapes to match the image',
        'Tap a shape to rotate it 90°',
        'Try different combinations!',
        'Think how shapes fit together',
      ],
      star_mapper: [
        'Tap one star and then another, or drag from star to star.',
        'Drag the sky to look around and pinch to zoom.',
        'You can undo a wrong line.',
        'My sky shows every constellation you have found.',
      ],
      word_cascade: [
        'Say the word out loud first and listen for the next letter.',
        'A wrong leaf goes by if the squirrel runs out of its way.',
        'The right letter always comes again. Waiting costs no life.',
      ],
      word_cascade_long: [
        'Read the long word in parts, then the next letter is easier to find.',
        'A wrong leaf goes by if the squirrel runs out of its way.',
        'The right letter always comes again. Waiting costs no life.',
      ],
      shape_dash: [
        'Run under a branch, do not jump.',
        'A dark leaf goes under the water. Wait until it comes up.',
        'Let go of the rope when it swings forward.',
        'On the slide, let go before the top and you fly far.',
      ],
      battlelearn: [
        'A ship is at least two squares long, so shoot at every other square.',
        'After a hit, shoot at the square next to it.',
        'A cone is used up only when you miss.',
      ],
      battlelearn_multiplication: [
        'A ship is at least two squares long, so shoot at every other square.',
        'After a hit, shoot at the square next to it.',
        'A cone is used up only when you miss.',
      ],
      battlelearn_multiplication_1_5: [
        'A ship is at least two squares long, so shoot at every other square.',
        'After a hit, shoot at the square next to it.',
        'A cone is used up only when you miss.',
      ],
    },
  },

  // Stats modal
  statsModal: {
    title: 'Statistics',
    close: 'Close statistics',
    highestLevels: 'Highest levels',
  },

  // Shop
  shop: {
    starsBadge: 'Stars {value}, open the shop',
    title: 'Shop',
    notEnoughStars: 'Not enough stars',
    buy50Stars: 'Add {count} stars',
    themes: 'Themes',
    useTheme: 'Use',
    themeInUse: 'In use',
    buyThemeLabel: 'Buy the {name} theme for {cost} stars',
    useThemeLabel: 'Use the {name} theme',
    themeInUseLabel: 'The {name} theme is in use',
  },

  // Robo path game
  // Unit conversion game
  unitConversion: {
    units: {
      m: 'meters',
      km: 'kilometers',
      cm: 'centimeters',
      mm: 'millimeters',
      kg: 'kilograms',
      g: 'grams',
      t: 'tons',
      l: 'liters',
      ml: 'milliliters',
      dl: 'deciliters',
    },
    unitsOne: {
      m: 'meter',
      km: 'kilometer',
      cm: 'centimeter',
      mm: 'millimeter',
      kg: 'kilogram',
      g: 'gram',
      t: 'ton',
      l: 'liter',
      ml: 'milliliter',
      dl: 'deciliter',
    },
  },

  // Round end screen
  // Today's path, the album and the parent's focus
  path: {
    title: "Today's path",
    dayDone: "Today's path is done!",
    streak_one: '{count} day in a row',
    streak_other: '{count} days in a row',
    play: 'Play',
    playGame: 'Play: {game}',
    round: 'Round {n}',
    roundDone: 'Round {n}, done',
    newSticker: 'New sticker for the album: {sticker}',
    nextRound: 'Path round {n}',
    tomorrow: 'A new path waits tomorrow.',
    showAlbum: 'See the album',
    focusLine: 'Practising today: {topic}',
  },
  album: {
    title: 'My album',
    pathStickers: 'Path stickers',
    achievementStickers: 'Achievement stickers',
    today: 'today',
    yesterday: 'yesterday',
    stickers: {
      fox: 'Fox',
      hedgehog: 'Hedgehog',
      owl: 'Owl',
      bear: 'Bear',
      hare: 'Hare',
      fish: 'Fish',
      frog: 'Frog',
      ladybird: 'Ladybird',
      squirrel: 'Squirrel',
    },
  },
  parent: {
    focus: 'What the path practises',
    howItWorks: 'How Nupukas works',
    entry: 'For parents',
    title: 'What does {name} practise?',
    intro: "Two rounds of today's path come from the chosen topic.",
    auto: 'The path chooses',
    autoHint: 'The weaker skills',
    preview: '{name} sees on the path',
    close: 'Close',
    pinEnter: 'Enter the PIN',
    pinSet: 'Choose a new PIN',
    pinRepeat: 'Enter the PIN again',
    pinMismatch: 'The PINs were not the same. Try again.',
    pinWrong: 'Wrong PIN',
    pinEntered_one: '{count} of four digits entered',
    pinEntered_other: '{count} of four digits entered',
    pinErase: 'Delete a digit',
    forgot: 'Forgot the PIN?',
    forgotBody:
      "A PIN can't be recovered. You can set a new one by deleting the old PIN and the practice focus. The children's progress stays.",
    forgotConfirm: 'Delete the PIN and focus',
    forgotCancel: 'Try again',
  },
  // What a level brings that the one before had not, by mechanic; the round's end shows the next.
  news: {
    robo_path: {
      2: 'more stones and a longer way',
      3: 'nuts to pick up on the way',
      4: 'several steps with one card',
      5: 'you mend cards laid wrong',
      6: 'you say where the robot ends up',
      8: 'a key and a gate',
      9: 'only as many cards as you need',
      11: 'slippery ice',
      13: 'a robot that turns by itself',
      15: 'cards done several times over',
      17: 'two wrong cards',
      19: 'all the tricks together',
    },
    word_cascade: {
      2: 'words of four letters',
      3: 'wind that carries the leaves aside',
      4: 'the word shows only at the start',
      5: 'letters that look alike, and longer words',
      7: 'only the picture, no word to see',
      8: 'prickly chestnuts',
      9: 'a magpie that steals letters',
      11: 'some words are caught from their end',
      13: 'you have to know how many letters a word has',
      15: 'a storm',
      17: 'leaves that swing as they fall',
      19: 'more chestnuts, and the magpie comes more often',
    },
    word_cascade_long: {
      2: 'one more letter to catch',
      3: 'wind that carries the leaves aside',
      4: 'the word shows only at the start',
      5: 'letters that look alike, and longer words',
      7: 'only the picture, no word to see',
      8: 'prickly chestnuts',
      9: 'a magpie that steals letters',
      11: 'some words are caught from their end',
      13: 'you catch every letter, and have to know how many there are',
      15: 'a storm',
      17: 'leaves that swing as they fall',
      19: 'more chestnuts, and the magpie comes more often',
    },
    math_snake: {
      2: 'two apples that make the answer together',
      3: 'missing numbers',
      4: 'apples in a set order',
      5: 'a hedgehog on the meadow',
      6: 'stones',
      7: 'burrows to crawl through',
      8: 'three apples in one sum',
      9: 'a magpie that moves apples',
      11: 'two hedgehogs',
      13: 'a sum on both sides of the equals sign',
      15: 'two steps in one sum',
      17: 'six apples in order',
      19: 'the magpie comes far more often',
    },
    balance_scale: {
      3: 'bigger numbers',
      5: 'a weight of ten',
      6: 'the unknown on the left too',
      8: 'three weights on one pan',
      12: 'two equal unknowns',
    },
    time_match: {
      2: 'half hours',
      3: 'quarter hours',
      5: 'ten minutes at a time',
      6: 'five minutes at a time',
      8: 'just before and after the hour',
      10: 'the 24-hour clock',
      13: 'all times mixed',
    },
    compare_sizes: {
      4: 'numbers on the heaps',
      6: 'heaps nearly the same size',
      10: 'sums on the heaps',
      12: 'numbers up to a hundred',
    },
    unit_conversion: {
      4: 'a trough to fill with jugs',
      11: 'loaded carts, kilometres and tonnes',
      15: 'four logs in one bridge',
    },
    pattern: {
      3: 'four empty cars',
      5: 'empty cars in the middle of the train',
      9: 'five empty cars',
    },
    memory_math: {
      4: 'the magpie swaps heaps more often',
      5: 'sixteen heaps',
      12: 'twenty heaps',
      13: 'the magpie swaps every time',
    },
    picture_pairs: {
      4: 'the magpie swaps heaps more often',
      5: 'sixteen heaps',
      12: 'twenty heaps',
      13: 'the magpie swaps every time',
    },
    sentence_logic: {
      3: 'eight heaps',
      6: 'a hiding place between two things',
      8: 'sentences with “not”',
    },
    letter_match: {
      3: 'letters that look alike',
    },
    word_builder: {
      3: 'one letter too many',
      5: 'two letters too many',
      7: 'small letters',
      8: 'three letters too many',
    },
    star_mapper: {
      3: 'the names of constellations',
      5: 'drawing from memory',
      9: 'finding the constellation in the sky yourself',
    },
  },

  roundEnd: {
    reachedTitle: 'Round done!',
    lostTitle: 'Out of lives',
    levelUp: 'New level: {level}!',
    easier: 'Easier: level {level}',
    ahead: 'At level {level}: {news}',
    brings: 'New now: {news}',
    newAchievement: 'New achievement',
    levelPassed: 'You have passed this level already.',
    roundsToLevel_one: '{count} more round to level {level}.',
    roundsToLevel_other: '{count} more rounds to level {level}.',
    raceNext: 'Next you race the {rival}.',
    raceFaster: 'The fox is coming back, faster still.',
    raceLost: 'Try again!',
    starsEarned_one: 'You earned {count} star',
    starsEarned_other: 'You earned {count} stars',
    nextRound: 'Next round',
  },

  // Game names and descriptions
  games: {
    word_builder: {
      title: 'Word master',
      desc: 'Build a word from letters',
      gameDescription:
        'Lay the letters on the log so they name what is in the picture. Tap a letter or drag it into place. If the word is not right, the right letters stay and you try the others again. The squirrel climbs closer to its nest with each right word.',
      hintRevealNextCost: 'Reveal next letter',
      hintEliminateCost: 'Remove one wrong letter',
    },
    word_cascade: {
      title: 'Word cascade',
      desc: 'Core words',
      gameDescription:
        'Leaves with letters fall from the oak. Lead the squirrel with a finger, the mouse or the arrow keys and catch the letters of the pictured word in its basket, in order. A round is five words. Only a wrong letter costs a life, not a missed leaf or a chestnut.',
      hintRevealNextCost: 'Reveal next letter',
    },
    word_cascade_long: {
      title: 'Long words',
      desc: 'Longer Word Cascade words',
      gameDescription:
        'Word cascade with words of 8-11 letters. Some letters are in place already; catch the missing ones in order. Only a wrong letter costs a life, not a missed leaf or a chestnut.',
    },
    syllable_builder: {
      title: 'Syllable master',
      desc: 'Put syllables together into a word',
      gameDescription:
        'Lay the syllables on the log so they name what is in the picture. Tap a syllable or drag it into place. If the word is not right, the right syllables stay and you try the others again. The squirrel climbs closer to its nest with each right word.',
    },
    pattern: {
      title: 'Song Train',
      desc: 'Get the train to sing in order',
      gameDescription:
        'The animals in the train sing one after another, and the song repeats. Listen to it, put the missing animals in the empty cars and press "Go!". Later a magpie swaps one animal, and you find who is in the wrong car.',
      hintPlace: 'Show a right place',
      listen: 'Listen to the song!',
      repeats: 'Notice how it repeats.',
      whoGoes: 'Who is missing?',
      rides: 'The train is off!',
      muddled: 'The song got mixed up!',
      fits: 'The song fits!',
      own: 'Make your own song!',
      trick: 'The magpie is up to something!',
      find: 'Who is in the wrong car?',
      rightPlace: 'The {who} is in the right place.',
      belongs: 'The {who} goes here!',
      car: 'Car {n}: {who}',
      emptyCar: 'Car {n} is empty',
      hear: 'Hear it again',
      go: 'Go!',
      goOn: 'Next',
    },
    sentence_logic: {
      title: 'Hide and seek',
      desc: 'Find who hides, then hide the squirrel',
      gameDescription:
        'Read the sentence, for example “The hedgehog is behind the rock”, and look in the right heap of leaves. When five animals are found, you hide the squirrel. Read where the fox looks, and choose another heap.',
      is: 'the {who} is {where}.',
      isNot: 'the {who} is behind something, but not {where}.',
      and: ' and ',
      found: 'Here I am!',
      other: 'I am the {who}!',
      yourTurn: 'Now you hide the squirrel!',
      again: 'Hide the squirrel again!',
      foxLooks: 'The fox looks {where}.',
      hideElsewhere: 'Hide the squirrel somewhere else.',
      caught: 'The fox found the squirrel!',
      foxLooked: 'It looked {where}.',
      safe: 'The fox did not find the squirrel!',
      blown: 'The wind took some heaps away.',
      hintBlowLeavesCost: 'The wind takes half of the wrong ones',
    },
    memory_math: {
      title: 'Magpie Sums',
      desc: 'Find the sum and its answer before the magpie',
      gameDescription:
        "Sums and answers lie under the heaps of leaves. Look under two heaps. When the sum and the answer go together, the pair is yours and you go again. When they don't, it is the magpie's turn. You win when you find at least as many pairs as the magpie.",
      hintRevealPairCost: 'Show one pair',
    },
    picture_pairs: {
      title: 'Magpie Pairs',
      desc: 'Find the pairs before the magpie',
      gameDescription:
        "Pictures and words lie under the heaps of leaves. Look under two heaps. When the picture and the word go together, the pair is yours and you go again. When they don't, it is the magpie's turn. You win when you find at least as many pairs as the magpie.",
      hintRevealPairCost: 'Show one pair',
    },
    robo_path: {
      title: 'Robo path',
      desc: 'Guide the robot with cards',
      gameDescription:
        'Lay arrow cards in a row and press the start button: the robot does them one after another. If it runs into a stone, your cards stay. Tap the wrong card and pick a new arrow. On some boards you say where the laid cards lead the robot. Only a bump or a wrong place costs a life.',
      hintNextCard: 'Lay the next right card',
      lead: 'Bring the robot to its charger.',
      numbers: 'The same arrow again: one more step.',
      nuts: 'Pick up every nut on the way.',
      keyFirst: 'The key opens the gate.',
      ice: 'On ice the robot slides on.',
      turns: 'The robot goes the way it looks.',
      laps: 'The robot does the cards {n} times over.',
      mend: 'One card is wrong.',
      mendTwo: 'Two cards are wrong.',
      tapCard: 'Tap a card and pick the right arrow.',
      where: 'Where does the robot end up?',
      tapSlab: 'Follow the cards in your head and tap that place.',
      shown: 'The yellow cards bring it this far.',
      runs: 'The robot is off!',
      home: 'Charged!',
      right: 'Right here!',
      bump: 'Bump! Look at this card.',
      stillWrong: 'Bump! Some card is still wrong.',
      nutLeft: 'A nut was left behind.',
      short: 'Out of cards, and the charger is further.',
      notHere: 'It does not get here.',
      ways: ['Right', 'Down', 'Left', 'Up'],
      ahead: 'Ahead',
      turnRight: 'Turn right',
      turnLeft: 'Turn left',
      erase: 'Remove a card',
      go: 'Start the robot',
      slab: 'Row {row}, slab {n}',
    },
    letter_match: {
      title: 'Letter detective',
      desc: 'Find the correct letter',
      gameDescription:
        'A capital letter stands on the stump. Lay the same small letter on the log. There are three choices at first, later four. The squirrel climbs closer to its nest with each right letter.',
    },
    unit_conversion: {
      title: 'The Bridge',
      desc: 'Build a bridge that fits exactly',
      gameDescription:
        'The sign says how long the bridge has to be. Choose the logs that come to exactly that much. Some are in metres, some in centimetres. Some bridges are weak: then work out which animals can cross together.',
      hintRest: 'Show how much is missing',
      gap: 'Build a bridge exactly this long!',
      gapHow: 'Put the logs over the river.',
      boardwalk: 'Build a boardwalk exactly this long!',
      trough: 'Fill the trough right to the line!',
      missing: '{much} still missing.',
      tooLong: '{much} too long!',
      ranOver: '{much} ran over the edge!',
      fits: 'A perfect fit!',
      full: 'Exactly full!',
      herd: 'Take all the animals over in two trips!',
      herdHow: 'It holds no more than that.',
      herdRest: 'Now all the rest!',
      holdsMore: 'The bridge holds {much} more.',
      tooHeavy: '{much} too heavy!',
      leftBehind: 'Somebody was left behind. Start again!',
      allOver: 'Everyone is over!',
      go: "Let's go!",
      sign: 'The sign says',
      upTo: 'up to',
      fox: 'fox',
    },
    balance_scale: {
      title: 'Scales',
      desc: 'Balance the scales',
      gameDescription:
        'The squirrel holds the scale still. Work out how much one pan is missing and load it until both sides are the same. Then press "Let go!". If the scale tips, take something off or add more.',
      hintSum: 'Show the full pan’s sum',
      prompt: 'Make both sides equal',
      inPairs: 'Each weight goes on twice',
      letGo: 'Let go!',
      tooLight: 'Too light',
      tooHeavy: 'Too heavy',
      level: 'Balanced!',
      layWeight: 'Put {weight} on the pan',
      takeWeight: 'Take {weight} off',
      pan: 'On the pan: {weights}',
      emptyPan: 'The pan is empty',
      sum: 'Total {sum}',
    },
    time_match: {
      title: 'A day by the clock',
      desc: 'Turn the hands, and the wood follows',
      gameDescription:
        'Read what happens in the wood, and when. Turn the hands of the clock and let go: the short one shows the hour, the long one the minutes. When the time is right, it really happens. At the end the clock runs by itself, and you stop it in time.',
      hours: [
        'twelve',
        'one',
        'two',
        'three',
        'four',
        'five',
        'six',
        'seven',
        'eight',
        'nine',
        'ten',
        'eleven',
      ],
      oClock: '{hour} o’clock',
      quarterPast: 'quarter past {hour}',
      halfPast: 'half past {hour}',
      quarterTo: 'quarter to {nextHour}',
      at: 'at {time}',
      atPart: 'at {time} {part}',
      parts: {
        night: 'at night',
        morning: 'in the morning',
        day: 'in the daytime',
        evening: 'in the evening',
      },
      nowParts: { night: 'night', morning: 'morning', day: 'day', evening: 'evening' },
      events: {
        rooster: 'The rooster crows',
        duck: 'The duck goes for a swim',
        soup: 'The soup is ready',
        train: 'The train crosses the bridge',
        frog: 'The frog jumps on the raft',
        bear: 'The bear goes to sleep in the tent',
        owl: 'The owl wakes up',
        bat: 'The bat goes flying',
        hedgehog: 'The hedgehog goes for a walk',
      },
      clock: 'Clock: turn the hands with the arrow keys and press Enter',
      stopIt: 'Stop the clock',
      turnHands: 'Turn the hands of the clock.',
      half: 'The hands are right, but now it is {now}. Keep turning!',
      now: 'Now it is {time}.',
      yourDay: 'Look, your day!',
      skip: 'Tap to go on.',
      goOn: 'Go on',
      runs: 'Now the clock runs by itself!',
      stopAt: 'Stop the clock at {time}!',
      tapClock: 'Tap the clock.',
      exact: 'Exactly!',
      near: ['Missed!', 'Almost!', 'Very close!', 'Very precise!'],
      early: 'You stopped it {count} minutes too early.',
      lateBy: 'You stopped it {count} minutes too late.',
      hintSetHourCost: 'The short hand finds its place',
    },
    addition_snake: {
      title: 'Addition snake',
      desc: 'Addition within 20',
      gameDescription:
        'The snake follows your finger. Eat the apples that make the sum true or that go in the right order. Numbers go up to 20. A wrong apple costs a life, berries make the snake longer.',
      hintEliminateCost: 'Remove one wrong',
    },
    addition_big_snake: {
      title: 'Big addition snake',
      desc: 'Addition within 100',
      gameDescription:
        'The snake follows your finger. Eat the apples that make the sum true or that go in the right order. Numbers go up to 100. A wrong apple costs a life, berries make the snake longer.',
      hintEliminateCost: 'Remove one wrong',
    },
    subtraction_snake: {
      title: 'Subtraction snake',
      desc: 'Subtraction within 20',
      gameDescription:
        'The snake follows your finger. Eat the apples that make the sum true or that go in the right order. Numbers go up to 20. A wrong apple costs a life, berries make the snake longer.',
      hintEliminateCost: 'Remove one wrong',
    },
    subtraction_big_snake: {
      title: 'Big subtraction snake',
      desc: 'Subtraction within 100',
      gameDescription:
        'The snake follows your finger. Eat the apples that make the sum true or that go in the right order. Numbers go up to 100. A wrong apple costs a life, berries make the snake longer.',
      hintEliminateCost: 'Remove one wrong',
    },
    multiplication_snake: {
      title: 'Multiplication snake',
      desc: 'Times table 1–5',
      gameDescription:
        'The snake follows your finger. Eat the apples that make the sum true or that go in the right order. You multiply 2 to 5. A wrong apple costs a life, berries make the snake longer.',
      hintEliminateCost: 'Remove one wrong',
    },
    multiplication_big_snake: {
      title: 'Big multiplication snake',
      desc: 'Times table 1–10',
      gameDescription:
        'The snake follows your finger. Eat the apples that make the sum true or that go in the right order. You multiply 2 to 10. A wrong apple costs a life, berries make the snake longer.',
      hintEliminateCost: 'Remove one wrong',
    },
    multiplication_fact_drill_1_5: {
      title: 'Times sprint 1–5',
      desc: 'Times table 1–5 at speed',
      gameDescription:
        'A race with the times tables 2-5. Every right answer is a leap for the squirrel, a wrong one makes it stumble. Reach the finish before your rival, and a faster animal comes next.',
    },
    multiplication_fact_drill_1_10: {
      title: 'Times sprint 1–10',
      desc: 'Times table 1–10 at speed',
      gameDescription:
        'A race with the whole times table. Every right answer is a leap for the squirrel, a wrong one makes it stumble. Reach the finish before your rival, and a faster animal comes next.',
    },
    addition_fact_drill_within_20: {
      title: 'Plus sprint 20',
      desc: 'Addition within 20 at speed',
      gameDescription:
        'A race with adding up to 20. Every right answer is a leap for the squirrel, a wrong one makes it stumble. Reach the finish before your rival, and a faster animal comes next.',
    },
    addition_fact_drill_within_100: {
      title: 'Plus sprint 100',
      desc: 'Addition within 100 at speed',
      gameDescription:
        'A race with adding up to 100. Every right answer is a leap for the squirrel, a wrong one makes it stumble. Reach the finish before your rival, and a faster animal comes next.',
    },
    subtraction_fact_drill_within_20: {
      title: 'Minus sprint 20',
      desc: 'Subtraction within 20 at speed',
      gameDescription:
        'A race with taking away within 20. Every right answer is a leap for the squirrel, a wrong one makes it stumble. Reach the finish before your rival, and a faster animal comes next.',
    },
    subtraction_fact_drill_within_100: {
      title: 'Minus sprint 100',
      desc: 'Subtraction within 100 at speed',
      gameDescription:
        'A race with taking away within 100. Every right answer is a leap for the squirrel, a wrong one makes it stumble. Reach the finish before your rival, and a faster animal comes next.',
    },
    division_fact_drill_1_5: {
      title: 'Divide sprint 1–5',
      desc: 'Division 1–5 at speed',
      gameDescription:
        'A race with dividing, times tables 2-5. Every right answer is a leap for the squirrel, a wrong one makes it stumble. Reach the finish before your rival, and a faster animal comes next.',
    },
    division_fact_drill_1_10: {
      title: 'Divide sprint 1–10',
      desc: 'Division 1–10 at speed',
      gameDescription:
        'A race with dividing, the whole times table. Every right answer is a leap for the squirrel, a wrong one makes it stumble. Reach the finish before your rival, and a faster animal comes next.',
    },
    compare_sizes: {
      title: 'Faster than the magpie',
      desc: 'Take the bigger heap before the magpie',
      gameDescription:
        'There is a heap of nuts on each of two stumps. Take the bigger one before the magpie flies off with it. If the heaps are the same size, press “Equal”. At the end you and the magpie count your nuts.',
      start: 'Take the bigger heap before the magpie!',
      leftHeap: 'Left heap',
      rightHeap: 'Right heap',
      nuts_one: '1 nut',
      nuts_other: '{count} nuts',
      equal: 'Equal',
      both: 'Both are yours!',
      magpieGot: 'The magpie got the bigger one.',
      wereEqual: 'They were equal.',
      late: 'The magpie was faster!',
      lateBoth: 'The magpie took both!',
      resting: 'The magpie is resting. Shall we go on?',
      goOn: 'Go on',
      counting: 'Let’s count!',
      result: 'You have {child}, the magpie {magpie}',
      yours: 'Your nuts',
      magpies: 'The magpie’s nuts',
      hintHoldMagpieCost: 'The magpie waits',
    },
    shape_shift: {
      title: 'Shape shift',
      desc: 'Build shapes from pieces',
      gameDescription:
        "Drag the shape pieces onto the board and place them to match the image. Tap a piece to rotate it 90°. In some modes you build the shape yourself or find the piece that doesn't belong.",
      instructions: {
        match: 'Drag pieces to the correct spots',
        rotate: 'Tap to rotate, drag to place',
        build: 'Build the shape from pieces',
        expert: 'One piece is extra!',
      },
      tapToRotate: 'Tap to rotate',
      dragToPlace: 'Drag to place',
      dragHint: 'Drag a shape to the board to start',
      firstMovePrompt: 'Drag a piece onto its matching silhouette',
      remainingCount: '{count} pieces left',
      adjustPlacedPieces: 'Match the pieces to the shadows',
      allPiecesPlaced: 'All pieces are on the board',
      hintOutline: 'Show colors',
      hintPlacePiece: 'Place one piece',
      hintOutlineCost: 'Show colors',
      hintPlacePieceCost: 'Place one piece',
      hintOutlineUsed: 'Outline used',
      hintPlacePieceUsed: 'Place one used',
      hintOutlineDescription: 'Briefly show the colored solution outline',
      hintPlacePieceDescription: 'Put one piece in place for you',
      hintText:
        'Drag shapes onto the matching shadows. Tap to rotate. A hint can briefly reveal the colors.',
      rotateButton: 'Rotate 90°',
      orUse: 'or use',
      piecesRemaining: 'Pieces left',
      complete: 'Excellent!',
      tryAgain: 'Not quite – try again',
      categories: {
        shapes: 'Shapes',
        animals: 'Animals',
        objects: 'Objects',
        letters: 'Letters',
        abstract: 'Abstract',
      },
      puzzleNames: {
        simple_square: 'Square',
        simple_house: 'House',
        simple_tree: 'Tree',
        simple_diamond: 'Diamond',
        ice_cream: 'Ice Cream',
        cat_face: 'Cat',
        fish: 'Fish',
        boat: 'Boat',
        arrow_right: 'Arrow',
        mushroom: 'Mushroom',
        butterfly: 'Butterfly',
        rocket: 'Rocket',
        bird: 'Bird',
        heart: 'Heart',
        star: 'Star',
        castle: 'Castle',
      },
    },
    star_mapper: {
      title: 'Night Sky',
      desc: 'Learn the constellations of the Estonian sky',
      gameDescription:
        'The real night sky over Estonia. Draw a constellation star by star, name it, draw it from memory or find it in the sky. Every constellation you find lights up in My sky.',
    },
    shape_dash: {
      title: 'Shape Dash',
      desc: 'Jump, and pick the right shape at the gate',
      gameDescription:
        'The squirrel is going home to its nest, and there are five stretches on the way: stumps, lily pads, ropes, a slide and a glide. Tap the screen or press Space. On the slide and the glide, hold your finger down. At a gate it waits until you pick the right shape. If you fall, you try again from the same place and lose no life. The nuts stay in the nest and bring new squirrels.',
      how: {
        stumps: 'Tap to jump',
        leaves: 'Tap to hop to the leaf',
        ropes: 'Tap to let go',
        slope: 'Hold going down, let go going up',
        glide: 'Hold to rise',
      },
      nuts: 'Nuts with you:',
      gateRight: 'Right! The gate is open.',
      gateWrong: 'Not that shape. Try another.',
      tripped: 'The squirrel stumbled. Try again.',
      fellIn: 'The squirrel fell in the water. Try again.',
      stung: 'A bee! Some nuts fell.',
      newFriend: 'A new friend moved into the nest!',
      inNest: 'Nuts in the nest: {count}.',
      nextFriend: 'A new friend comes at {count}.',
      hintRevealGateCost: 'Show the right shape',
    },
    battlelearn: {
      title: 'BattleLearn',
      desc: 'Answer and sink ships',
      gameDescription:
        'The ships are in the mist on the lake. Answer the question and you get three cones. Tap a square and a cone flies there. A hit gives the cone back. Sink every ship.',
      hintRevealEmptyCost: 'Reveal one empty cell',
      hintRevealCost: 'Reveal one ship position',
      hintEliminateCost: 'Eliminate one wrong answer',
    },
    battlelearn_multiplication: {
      title: 'BattleLearn: multiplication',
      desc: 'Sink ships with multiplication facts',
      hintRevealEmptyCost: 'Reveal one empty cell',
      hintRevealCost: 'Reveal one ship position',
      hintEliminateCost: 'Eliminate one wrong answer',
    },
    battlelearn_multiplication_1_5: {
      title: 'BattleLearn: multiplication 1-5',
      desc: 'Sink ships with multiplication facts 1-5',
      hintRevealEmptyCost: 'Reveal one empty cell',
      hintRevealCost: 'Reveal one ship position',
      hintEliminateCost: 'Eliminate one wrong answer',
    },
  },

  // Difficulty levels
  difficulty: {
    easy: 'Easy',
    medium: 'Medium',
    hard: 'Hard',
  },

  // Star Mapper game
  starMapper: {
    title: 'Night Sky',
    task: {
      draw: 'Draw {name}',
      memory: 'Draw {name} from memory',
      find: 'Find {name} in the sky',
      drawUnnamed: 'Draw the constellation',
    },
    moment: '{month} evening, {hour}:00',
    momentNight: '{month} night, {hour}:00',
    months: [
      'January',
      'February',
      'March',
      'April',
      'May',
      'June',
      'July',
      'August',
      'September',
      'October',
      'November',
      'December',
    ],
    findTap: 'Tap it when you find it',
    linesLeft: '{count} lines left',
    linesLeftOne: '1 line left',
    undo: 'Undo',
    hint: 'Hint',
    hints: {
      shape: 'Show the shape',
      nextLine: 'Next line',
      hop: 'Star hop',
    },
    mySky: 'My sky',
    close: 'Close',
    next: 'Next',
    nameQuestion: 'Which constellation is this?',
    found: 'Found',
    wellDrawn: 'Well drawn!',
    bestSeen: 'Best seen on a {month} evening.',
    bestSeenAlways: 'Seen from Estonia on every clear night.',
    source: 'Source: {title}',
    starLabel: 'Star {name}',
    starNumber: 'Star {n}',
    selected: 'selected',
    seasons: {
      winter: 'Winter sky',
      spring: 'Spring sky',
      summer: 'Summer sky',
      autumn: 'Autumn sky',
    },
    clockLabel: 'Time until dawn',
    seasonDone: {
      winter: 'All winter constellations found!',
      spring: 'All spring constellations found!',
      summer: 'All summer constellations found!',
      autumn: 'All autumn constellations found!',
    },
    treasure: 'Treasure',
    treasureLabel: 'Hidden treasure',
    meteorLabel: 'Meteor',
    owl: {
      label: 'Huu the owl, say it again',
      draw: 'Connect the ringed stars.',
      memory: 'Now without the rings!',
      find: 'Move the sky and look.',
      foundInSky: 'You found it! Now draw it.',
      name: 'Do you know who this is?',
      shape: 'Look at the shape closely.',
      nextLine: 'I drew this line for you.',
      hop: 'Follow the arrow.',
      hopPolaris: 'Two stars of the Big Dipper point to Polaris.',
      dawnNear: 'Hurry, the dawn is coming!',
    },
    treasures: {
      pleiades: {
        name: 'The Pleiades',
        folk: 'In Estonian folklore the Sieve',
        desc: 'A close cluster of stars in Taurus. With the naked eye you can see six or seven.',
      },
      andromeda_galaxy: {
        name: 'The Andromeda Galaxy',
        desc: 'Our neighbour galaxy, the farthest thing you can see with the naked eye.',
      },
      mizar_alcor: {
        name: 'Mizar and Alcor',
        folk: 'In Estonian folklore the Ox and the Wolf',
        desc: "Beside the middle star of the Big Dipper's handle is a tiny star.",
      },
      orion_nebula: {
        name: 'The Orion Nebula',
        desc: 'A great cloud of gas where new stars are born.',
      },
      double_cluster: {
        name: 'The Double Cluster',
        desc: 'Two star clusters side by side near Cassiopeia.',
      },
      albireo: {
        name: 'Albireo',
        desc: "The star at the swan's beak. A telescope shows two stars, gold and blue.",
      },
      meteor: {
        name: 'A meteor',
        desc: 'A pebble from space burns up in the air and leaves a moment of light.',
      },
    },
    directions: { north: 'north', east: 'east', south: 'south', west: 'west' },
    starNames: {
      '11767': 'Polaris',
      '91262': 'Vega',
      '102098': 'Deneb',
      '97649': 'Altair',
      '24436': 'Rigel',
      '27989': 'Betelgeuse',
      '21421': 'Aldebaran',
      '49669': 'Regulus',
      '37826': 'Pollux',
      '69673': 'Arcturus',
      '24608': 'Capella',
      '65378': 'Mizar',
    },
    constellations: {
      ursa_major: {
        name: 'Big Dipper',
        desc: 'Seven bright stars: four make the wagon and three its shaft.',
        folk: 'Odamus, Taeva Vanker, Eelija vanker, Sandivanker',
        story:
          'Peedu was driving his ox cart through the forest when a wolf leapt at the ox. The Old Father lifted them all into the sky and, as a punishment, made the wolf pull the cart beside the ox. The tiny star next to the middle star of the shaft is the wolf, still pulling towards the forest.',
      },
      ursa_minor: {
        name: 'Little Dipper',
        desc: 'At the end of its shaft is Polaris, which shows north.',
        folk: 'Vaese mehe rattad (the poor man’s wheels)',
        story:
          'An old tale says the little wagon belongs to a poor wanderer. He has no money and no bread, so he needs no big wagon: a small one is enough.',
      },
      cassiopeia: { name: 'Cassiopeia', desc: 'Five bright stars make a W or an M.' },
      orion: {
        name: 'Orion',
        desc: 'Four bright corners with three stars in a row in the middle, like a belt.',
        folk: 'Koot ja Reha (flail and rake); the belt: Oda, Sandisauad, Moosese kepp',
        story:
          'Old Estonians saw threshing tools in Orion, a flail and a rake. When the Flails and Rakes set in the morning around St Martin’s Day, a good harvest year was expected.',
      },
      cygnus: {
        name: 'Swan',
        desc: 'A large cross in the Milky Way, with bright Deneb at the top.',
        folk: 'Suur Rist (the Great Cross)',
        story:
          'The Milky Way is the birds’ road. The Old Father made it so that migrating birds find their way to warm lands at night and back home in spring. The birds are led by a white bird, like a swan.',
      },
      lyra: {
        name: 'Lyre',
        desc: 'Very bright Vega with a small parallelogram of stars beside it.',
        folk: 'Kaarikud (the carts); Vega is Voorimees (the carter)',
        story:
          'A poor carter had only two goats instead of horses. He built two carts, harnessed the goats and hauled loads with them. For his diligence the Old Father made him a star in the sky.',
      },
      pegasus: {
        name: 'Pegasus',
        desc: 'Four stars at the corners of a great square, high in the south on autumn evenings.',
        folk: 'Nelikand (the square)',
      },
      leo: { name: 'Lion', desc: 'A backwards question mark is the mane and a triangle the tail.' },
      corona_borealis: { name: 'Northern Crown', desc: 'A small half-ring of stars like a crown.' },
      gemini: { name: 'Twins', desc: 'Two bright stars, Castor and Pollux, are the twins’ heads.' },
      cepheus: { name: 'Cepheus', desc: 'A house of stars whose roof points towards Polaris.' },
      aquila: { name: 'Eagle', desc: 'Bright Altair between two fainter stars by the Milky Way.' },
      taurus: { name: 'Bull', desc: 'Reddish Aldebaran is the bull’s eye; the horns reach far.' },
      auriga: { name: 'Charioteer', desc: 'A pentagon with bright Capella at one corner.' },
      andromeda: {
        name: 'Andromeda',
        desc: 'A long row of stars starting at a corner of the Square of Pegasus.',
      },
      bootes: { name: 'Herdsman', desc: 'An ice-cream cone with orange Arcturus at its tip.' },
      canis_minor: { name: 'Little Dog', desc: 'Only two stars, one of them bright Procyon.' },
      aries: { name: 'Ram', desc: 'A short bent row of three stars near the Pleiades.' },
      delphinus: {
        name: 'Dolphin',
        desc: 'A small diamond of stars by the Milky Way.',
        folk: 'Väike Rist (the Little Cross)',
      },
      triangulum: { name: 'Triangle', desc: 'Three stars in a small triangle below Andromeda.' },
      sagitta: { name: 'Arrow', desc: 'A small arrow in the Milky Way, above the Eagle.' },
      cancer: { name: 'Crab', desc: 'A faint Y between the Twins and the Lion.' },
      virgo: { name: 'Virgin', desc: 'A large spring constellation with bright Spica.' },
      draco: { name: 'Dragon', desc: 'A long winding tail between the two Dippers.' },
      camelopardalis: { name: 'Giraffe', desc: 'A very faint constellation near Polaris.' },
      canes_venatici: {
        name: 'Hunting Dogs',
        desc: 'Two stars below the shaft of the Big Dipper.',
      },
      coma_berenices: {
        name: 'Berenice’s Hair',
        desc: 'A faint cluster of stars behind the Lion’s tail.',
      },
      equuleus: {
        name: 'Little Horse',
        desc: 'A tiny constellation between Pegasus and the Dolphin.',
      },
      lacerta: { name: 'Lizard', desc: 'A zigzag of stars between the Swan and Cassiopeia.' },
      leo_minor: { name: 'Little Lion', desc: 'A few faint stars above the Lion’s head.' },
      lynx: { name: 'Lynx', desc: 'A long faint row between the Big Dipper and the Twins.' },
      monoceros: {
        name: 'Unicorn',
        desc: 'A faint constellation beside Orion in the winter Milky Way.',
      },
      serpens: {
        name: 'Serpent',
        desc: 'The head is below the Northern Crown, the body a winding row.',
      },
      sextans: { name: 'Sextant', desc: 'A very faint constellation below the Lion.' },
      vulpecula: { name: 'Fox', desc: 'A faint constellation between the Swan and the Arrow.' },
      cetus: { name: 'Whale', desc: 'A large autumn constellation low in the southern sky.' },
      scutum: {
        name: 'Shield',
        desc: 'A small constellation in a bright part of the Milky Way, low in the south.',
      },
      aquarius: {
        name: 'Water Bearer',
        desc: 'An autumn constellation low in the south, below Pegasus.',
      },
    },
  },

  // BattleLearn game
  battlelearn: {
    aim: 'Where do you shoot?',
    shipsSunk: 'Ships sunk',
    board: 'A lake. Ships in the mist: {count}',
    cell: '{cell}, mist',
    shipsToCount: '{count} ships',
    conesLeft: 'Cones left: {count}',
    wrong: 'Not that answer. Try another.',
    won: 'Every ship is sunk!',
    shots: {
      miss: '{cell}: water',
      hit: '{cell}: a hit',
      sunk: '{cell}: the ship is sunk',
      star: '{cell}: a star',
      heart: '{cell}: a heart',
    },
    questions: {
      // Counting questions
      countShips: 'How many ships?',
      // Arithmetic questions
      simpleAddition: '{a} + {b} = ?',
      simpleSubtraction: '{a} - {b} = ?',
      ammunition: 'There were {total} cones and {fired} are shot. How many are left?',
      missingNumber: '{a} + ? = {result}',
      missingNumberSub: '{a} - ? = {result}',
      // Comparison questions
      greaterThan: 'Which is greater: {a} or {b}?',
      lessThan: 'Which is less: {a} or {b}?',
      // Coordinate questions
      navigate: 'The ship is at {start} and moves {moves} right. Where is it now?',
      navigateLeft: 'The ship is at {start} and moves {moves} left. Where is it now?',
      navigateUp: 'The ship is at {start} and moves {moves} up. Where is it now?',
      navigateDown: 'The ship is at {start} and moves {moves} down. Where is it now?',
      // Pattern questions
      patternNext: 'Next number: {pattern}, __',
      sequenceNext: 'Next number: {sequence}, __',
      // Word problems
      wordProblem1: 'The captain saw {a} ships at dawn and {b} at dusk. How many in all?',
      wordProblem2: 'A ship had {total} sailors, {left} went ashore. How many are left?',
      wordProblem3: 'Each ship has {perShip} sails. How many sails do {ships} ships have?',
      // Time-based
      timeProblem: 'A trip began at {start} and took {duration} hours. When did it end?',
      // Money counting
      coinProblem: 'You have {count} coins of {value} € each. How many euros is that?',
      // Multi-step
      twoStep: 'The harbour had {initial} ships. {a} came, {b} left. How many now?',
      // Logic puzzles
      logicPuzzle: 'If {a} > {b} and {b} > {c}, then {a} ? {c}',
      // Area/perimeter
      areaProblem: 'A net is {width} × {height} squares. How many squares is that?',
      perimeterProblem: 'A net is {width} × {height} squares. What is its perimeter?',
      // Advanced coordinate
      multiMove: 'The ship is at {start}. It moves {right} right, {up} up. Where is it now?',
      // Vector addition
      vectorAdd:
        'A ship moves {right1} right, {up1} up, {right2} right, {up2} up. How many steps in all?',
      // Distance
      distance: 'The ship is at {coord1}, the harbour at {coord2}. How many steps apart?',
      // Multiplication
      multiplicationFact: '{a} × {b} = ?',
      fleetMultiply: 'One ship has {cannons} flags. How many flags do {ships} ships have?',
      // Formation problems
      formationCount: 'Rows of ships: {row1}, {row2} and {row3}. How many in all?',
    },
  },

  // Level label
  level: 'Level',
} as const;
