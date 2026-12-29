import type { AppLanguage } from './types';

export interface UiDictionary {
  common: {
    back: string;
    cancel: string;
    close: string;
    confirm: string;
    copy: string;
    copied: string;
    join: string;
    refresh: string;
    save: string;
    loading: string;
    pts: string;
    host: string;
    ready: string;
    waiting: string;
    playing: string;
    private: string;
    public: string;
    rounds: string;
    timer: string;
    visibility: string;
    mode: string;
    category: string;
    all: string;
    you: string;
    bot: string;
    claim: string;
    claimed: string;
    completed: string;
    locked: string;
    play: string;
    questions: string;
    offline: string;
    none: string;
    retry: string;
    language: string;
    reactions: string;
  };
  title: {
    badge: string;
    headlineA: string;
    headlineB: string;
    subtitle: string;
    enterLobby: string;
    continueGuest: string;
    signInGoogle: string;
    signedInAs: string;
    pillars: {
      liveTitle: string;
      liveDesc: string;
      rankedTitle: string;
      rankedDesc: string;
      langTitle: string;
      langDesc: string;
    };
  };
  nav: {
    lobby: string;
    ranked: string;
    tournaments: string;
    packs: string;
    shop: string;
    premium: string;
    leaderboard: string;
    profile: string;
    admin: string;
    more: string;
    signIn: string;
    signOut: string;
    mute: string;
    unmute: string;
    reconnecting: string;
    rewardsReady: string;
  };
  lobby: {
    liveArena: string;
    heroTitle: string;
    heroSubtitle: string;
    selectedPrefix: string;
    classicRace: string;
    turnBased: string;
    classicDesc: string;
    turnDesc: string;
    createRoom: string;
    createPublicRoom: string;
    soloPractice: string;
    quickMatch: string;
    quickMatchFinding: string;
    rankedCta: string;
    joinFriend: string;
    joinSubtitle: string;
    roomCodePlaceholder: string;
    joinMatch: string;
    publicLobbiesTitle: string;
    publicLobbiesSubtitle: string;
    noPublicLobbies: string;
    openSlots: string;
    categoriesTitle: string;
    categoriesSubtitle: string;
    allCategoriesMix: string;
    customDeckActive: string;
    roundsLabel: string;
    timerLabel: string;
    visibilityLabel: string;
    questionsShort: string;
    dailyBonusBadge: string;
    dailyQuestsOpen: string;
    dailyQuestsHide: string;
    hostHint: string;
    roundsPresetHint: string;
  };
  waiting: {
    privateRoom: string;
    publicRoom: string;
    roomCode: string;
    copyCode: string;
    copyLink: string;
    linkCopied: string;
    playersCount: string;
    leaveRoom: string;
    startMatch: string;
    startingIn: string;
    needPlayers: string;
    readyUp: string;
    unready: string;
    waitingHost: string;
    hostControls: string;
    switchClassic: string;
    switchTurn: string;
    categoryLabel: string;
    visibilityToggle: string;
    makePublic: string;
    makePrivate: string;
    allPlayersReady: string;
    challengersHint: string;
    customDeckBadge: string;
    matchSetup: string;
  };
  ranked: {
    title: string;
    subtitle: string;
    findMatch: string;
    cancelQueue: string;
    searching: string;
    forceStartAi: string;
    seasonRewards: string;
    claimReward: string;
    claimed: string;
    yourRating: string;
    peakRating: string;
    winLoss: string;
    divisionLadder: string;
    seasonEnds: string;
    sparringNotice: string;
    queueTime: string;
    ratingBand: string;
    inQueue: string;
    noLifelinesNote: string;
  };
  arena: {
    getReady: string;
    yourTurn: string;
    waitingTurn: string;
    correct: string;
    notQuite: string;
    timesUp: string;
    answerLocked: string;
    nextQuestion: string;
    viewResults: string;
    liveStandings: string;
    antiCheatProtected: string;
    exitMatch: string;
    questionProgress: string;
    streakLabel: string;
    hotStreak: string;
    unstoppable: string;
    legendary: string;
    speedBonus: string;
    basePoints: string;
    lifelines: string;
    fiftyFifty: string;
    extraTime: string;
    rankedNoLifelines: string;
    used: string;
    countdownTitle: string;
    startsIn: string;
    autoAdvancing: string;
    answeredCount: string;
    spotlightOn: string;
    roundScore: string;
  };
  podium: {
    matchComplete: string;
    victoryTitle: string;
    soloComplete: string;
    finalStandings: string;
    score: string;
    accuracy: string;
    avgSpeed: string;
    bestStreak: string;
    correct: string;
    rewardsEarned: string;
    xpEarned: string;
    coinsEarned: string;
    mmrChange: string;
    instantRematch: string;
    rematchCreating: string;
    rematchSent: string;
    rematchInviteTitle: string;
    joinRematch: string;
    playAgain: string;
    backToLobby: string;
    shareSummary: string;
    rankLabel: string;
    waitingRematch: string;
    rematchHint: string;
    breakdownTitle: string;
    viewRankings: string;
    botSparringNote: string;
  };
  leaderboard: {
    title: string;
    subtitle: string;
    globalTab: string;
    weeklyTab: string;
    monthlyTab: string;
    rankedTab: string;
    allDivisions: string;
    rank: string;
    player: string;
    rating: string;
    points: string;
    wins: string;
    accuracy: string;
    noEntries: string;
    yourStanding: string;
    seasonBadge: string;
    signInPrompt: string;
  };
  profile: {
    title: string;
    subtitle: string;
    leagueCardTitle: string;
    statsTitle: string;
    matchesPlayed: string;
    victories: string;
    winRate: string;
    accuracy: string;
    avgSpeed: string;
    bestStreak: string;
    level: string;
    qCoins: string;
    categoryAccuracy: string;
    difficultyBreakdown: string;
    weakestDrill: string;
    drillNow: string;
    matchHistory: string;
    noHistory: string;
    languageTitle: string;
    languageDesc: string;
    themePickerTitle: string;
    themeLockedNote: string;
    editName: string;
    saveName: string;
    achievementsTitle: string;
    questsTab: string;
    statsTab: string;
    historyTab: string;
    signInRequired: string;
    signInGoogle: string;
  };
  shop: {
    title: string;
    subtitle: string;
    balance: string;
    framesTab: string;
    badgesTab: string;
    lifelinesTab: string;
    owned: string;
    equipped: string;
    equip: string;
    buy: string;
    buyBundle: string;
    notEnoughCoins: string;
    inStock: string;
    signInToBuy: string;
    cosmeticsNote: string;
  };
  packs: {
    title: string;
    subtitle: string;
    myPacks: string;
    publicPacks: string;
    createPack: string;
    playPack: string;
    deletePack: string;
    emptyMyPacks: string;
    emptyPublicPacks: string;
    packTitleLabel: string;
    packDescLabel: string;
    publicToggle: string;
    addQuestion: string;
    savePack: string;
    questionsCount: string;
    plays: string;
    signInHint: string;
  };
  tournaments: {
    title: string;
    subtitle: string;
    createTitle: string;
    joinTitle: string;
    activeTitle: string;
    nameLabel: string;
    sizeLabel: string;
    createBtn: string;
    joinBtn: string;
    codePlaceholder: string;
    startBtn: string;
    nextRoundBtn: string;
    leaveBtn: string;
    champion: string;
    runnerUp: string;
    noActive: string;
    bracketTab: string;
    playersTab: string;
    liveMatch: string;
    roundLabel: string;
    waitingPlayers: string;
  };
  premium: {
    title: string;
    subtitle: string;
    activeBadge: string;
    freeBadge: string;
    themesTitle: string;
    perksTitle: string;
    fairPlayNote: string;
    setupPending: string;
    upgradeCta: string;
    selectedTheme: string;
    useTheme: string;
  };
  quests: {
    title: string;
    dailyTitle: string;
    achievementsTitle: string;
    resetIn: string;
    claimAllHint: string;
    claimReward: string;
    claimed: string;
    inProgress: string;
    signInPrompt: string;
  };
  checkIn: {
    title: string;
    streakLabel: string;
    dayPrefix: string;
    claimToday: string;
    claimedToday: string;
    nextReset: string;
    jackpot: string;
    signInPrompt: string;
    modalSubtitle: string;
    collected: string;
    readyNow: string;
    upcoming: string;
    bestStreak: string;
    totalCheckIns: string;
    claiming: string;
    levelUpNote: string;
    openModalBtn: string;
    claimedPill: string;
    signInCta: string;
    done: string;
    errorFallback: string;
    multiplierActive: string;
  };
  spinWheel: {
    title: string;
    subtitle: string;
    spinNow: string;
    spinning: string;
    comeBackTomorrow: string;
    nextSpin: string;
    youWon: string;
    signInPrompt: string;
  };
  share: {
    title: string;
    copyText: string;
    copied: string;
    downloadImage: string;
    close: string;
  };
  friends: {
    title: string;
    onlineCount: string;
    addBtn: string;
    searchPlaceholder: string;
    searching: string;
    noResults: string;
    noFriendsTitle: string;
    noFriendsHint: string;
    guestTitle: string;
    guestHint: string;
    signInCta: string;
    statusOnline: string;
    statusInLobby: string;
    statusInMatch: string;
    statusOffline: string;
    invite: string;
    invited: string;
    inRoom: string;
    roomFull: string;
    joinLobby: string;
    add: string;
    added: string;
    remove: string;
    inviteFriendsBar: string;
    noOnlineFriends: string;
    inviteToastTitle: string;
    inviteToastJoin: string;
    inviteToastDismiss: string;
    inviteOfflineError: string;
    inviteCooldownError: string;
    closeSearch: string;
  };
  audio: {
    openSettings: string;
    title: string;
    subtitle: string;
    masterSound: string;
    soundOn: string;
    soundMuted: string;
    masterVolume: string;
    channelsLabel: string;
    uiClicks: string;
    uiClicksDesc: string;
    timerTicks: string;
    timerTicksDesc: string;
    matchFeedback: string;
    matchFeedbackDesc: string;
    previewLabel: string;
    testChime: string;
    testTick: string;
    resetDefaults: string;
    savedLocally: string;
    close: string;
  };
}

const EN: UiDictionary = {
  common: {
    back: 'Back',
    cancel: 'Cancel',
    close: 'Close',
    confirm: 'Confirm',
    copy: 'Copy',
    copied: 'Copied',
    join: 'Join',
    refresh: 'Refresh',
    save: 'Save',
    loading: 'Loading...',
    pts: 'pts',
    host: 'Host',
    ready: 'Ready',
    waiting: 'Waiting',
    playing: 'In Match',
    private: 'Private',
    public: 'Public',
    rounds: 'Rounds',
    timer: 'Timer',
    visibility: 'Visibility',
    mode: 'Mode',
    category: 'Category',
    all: 'All',
    you: 'You',
    bot: 'AI',
    claim: 'Claim',
    claimed: 'Claimed',
    completed: 'Completed',
    locked: 'Locked',
    play: 'Play',
    questions: 'questions',
    offline: 'Offline',
    none: 'None',
    retry: 'Retry',
    language: 'Language',
    reactions: 'React',
  },
  title: {
    badge: 'Real-Time Competitive Trivia',
    headlineA: 'Outthink the room.',
    headlineB: 'Own every second.',
    subtitle:
      'Compete live in classic speed races, turn-based duels, ranked leagues, and knockout brackets across 1,248 bilingual EN/RO questions.',
    enterLobby: 'Enter Arena',
    continueGuest: 'Play as Guest',
    signInGoogle: 'Sign In with Google',
    signedInAs: 'Signed in as',
    pillars: {
      liveTitle: 'Live Multiplayer',
      liveDesc: 'Private or public rooms with custom rounds, timer presets, and instant rematches.',
      rankedTitle: 'Ranked Leagues',
      rankedDesc: 'Server-verified Elo matchmaking across Bronze, Silver, Gold, Diamond, and Elite.',
      langTitle: 'Bilingual EN & RO',
      langDesc: 'Switch interface and question bank seamlessly between English and Romanian.',
    },
  },
  nav: {
    lobby: 'Lobby',
    ranked: 'Ranked',
    tournaments: 'Tournaments',
    packs: 'Packs',
    shop: 'Shop',
    premium: 'Premium',
    leaderboard: 'Rankings',
    profile: 'Profile',
    admin: 'Admin',
    more: 'More',
    signIn: 'Sign In',
    signOut: 'Sign Out',
    mute: 'Mute Audio',
    unmute: 'Unmute Audio',
    reconnecting: 'Reconnecting to arena...',
    rewardsReady: 'rewards ready',
  },
  lobby: {
    liveArena: 'Live Arena',
    heroTitle: 'Choose your battleground and play live.',
    heroSubtitle:
      'Pick your round count, question pace, and visibility — then launch a solo run, private duel, or open public lobby.',
    selectedPrefix: 'Selected',
    classicRace: 'Classic Race',
    turnBased: 'Turn-Based',
    classicDesc: 'All players answer together. Fastest correct locks earn bonus points.',
    turnDesc: 'Take turns under the spotlight with live pressure on every pick.',
    createRoom: 'Create Room',
    createPublicRoom: 'Open Public Room',
    soloPractice: 'Solo Practice',
    quickMatch: 'Quick Match',
    quickMatchFinding: 'Matching...',
    rankedCta: 'Ranked Arena',
    joinFriend: 'Join with Code',
    joinSubtitle: 'Enter a 6-character invite code to jump straight into a friend’s waiting room.',
    roomCodePlaceholder: 'E.G. QZ7K2M',
    joinMatch: 'Join Match',
    publicLobbiesTitle: 'Open Public Lobbies',
    publicLobbiesSubtitle: 'Jump straight into live rooms waiting for challengers.',
    noPublicLobbies: 'No public lobbies open right now. Create one above to host the room.',
    openSlots: 'players',
    categoriesTitle: 'Trivia Categories',
    categoriesSubtitle: 'Pick a focused category or mix all 12 built-in decks.',
    allCategoriesMix: 'All Categories Mix',
    customDeckActive: 'Custom deck active',
    roundsLabel: 'Rounds',
    timerLabel: 'Pace',
    visibilityLabel: 'Room',
    questionsShort: 'Q',
    dailyBonusBadge: 'Daily Rewards',
    dailyQuestsOpen: 'Daily Rewards & Spin',
    dailyQuestsHide: 'Hide Rewards',
    hostHint: 'Host can still tweak category, rounds, timer, and visibility inside the waiting room.',
    roundsPresetHint: 'Easy → Expert scaling',
  },
  waiting: {
    privateRoom: 'Private Lobby',
    publicRoom: 'Public Lobby',
    roomCode: 'Room Code',
    copyCode: 'Copy Code',
    copyLink: 'Copy Invite Link',
    linkCopied: 'Invite link copied',
    playersCount: 'Players',
    leaveRoom: 'Leave Room',
    startMatch: 'Start Match',
    startingIn: 'Starting...',
    needPlayers: 'Waiting for another player or switch to Solo.',
    readyUp: 'Ready Up',
    unready: 'Cancel Ready',
    waitingHost: 'Waiting for the host to launch the match...',
    hostControls: 'Host Match Settings',
    switchClassic: 'Classic Race',
    switchTurn: 'Turn-Based',
    categoryLabel: 'Category',
    visibilityToggle: 'Lobby Visibility',
    makePublic: 'Listed in Public Browser',
    makePrivate: 'Invite Code Only',
    allPlayersReady: 'Everyone is ready!',
    challengersHint: 'Share the code or make the room public so challengers can drop in.',
    customDeckBadge: 'Custom Deck',
    matchSetup: 'Match Format',
  },
  ranked: {
    title: 'Global Ranked Arena',
    subtitle: 'Compete across 5 seasonal divisions with skill-based matchmaking and Elo rating.',
    findMatch: 'Find Ranked Match',
    cancelQueue: 'Cancel Queue',
    searching: 'Searching for an opponent in your rating band...',
    forceStartAi: 'Play Rated Sparring AI Now',
    seasonRewards: 'Seasonal Division Reward',
    claimReward: 'Claim Reward',
    claimed: 'Claimed',
    yourRating: 'Current Rating',
    peakRating: 'Peak Rating',
    winLoss: 'Record',
    divisionLadder: 'Divisions & Thresholds',
    seasonEnds: 'Season',
    sparringNotice: 'AI sparring matches award 0.45× Elo K-factor and are clearly labeled.',
    queueTime: 'Wait time',
    ratingBand: 'Rating band',
    inQueue: 'In Queue',
    noLifelinesNote: 'Ranked duels run standard 10Q pace with lifelines disabled.',
  },
  arena: {
    getReady: 'Get ready — faster correct answers earn speed bonuses.',
    yourTurn: 'Your turn to answer — spotlight is on you.',
    waitingTurn: 'Waiting for active player to lock in...',
    correct: 'Correct Answer!',
    notQuite: 'Not quite — 0 pts',
    timesUp: "Time's up — 0 pts",
    answerLocked: 'Answer locked — waiting for reveal',
    nextQuestion: 'Next Question',
    viewResults: 'View Results',
    liveStandings: 'Live Standings',
    antiCheatProtected: 'Server Verified',
    exitMatch: 'Exit',
    questionProgress: 'Question',
    streakLabel: 'Streak',
    hotStreak: 'Hot Streak!',
    unstoppable: 'Unstoppable!',
    legendary: 'On Fire!',
    speedBonus: 'Speed Bonus',
    basePoints: 'Base',
    lifelines: 'Lifelines',
    fiftyFifty: '50/50',
    extraTime: '+5s',
    rankedNoLifelines: 'Lifelines disabled in ranked play',
    used: 'Used',
    countdownTitle: 'Match Starting',
    startsIn: 'Starts in',
    autoAdvancing: 'Auto-advancing',
    answeredCount: 'answered',
    spotlightOn: 'Spotlight',
    roundScore: 'pts',
  },
  podium: {
    matchComplete: 'Match Complete',
    victoryTitle: 'Victory!',
    soloComplete: 'Run Complete',
    finalStandings: 'Final Standings',
    score: 'Score',
    accuracy: 'Accuracy',
    avgSpeed: 'Avg Speed',
    bestStreak: 'Best Streak',
    correct: 'Correct',
    rewardsEarned: 'Rewards Earned',
    xpEarned: 'XP',
    coinsEarned: 'Q-Coins',
    mmrChange: 'Rating Change',
    instantRematch: 'Instant Rematch',
    rematchCreating: 'Creating rematch...',
    rematchSent: 'Rematch invite sent!',
    rematchInviteTitle: 'Rematch invite ready',
    joinRematch: 'Join Rematch',
    playAgain: 'Play Again',
    backToLobby: 'Back to Lobby',
    shareSummary: 'Share Results',
    rankLabel: 'Rank',
    waitingRematch: 'Waiting for players to join...',
    rematchHint: 'Creates a fresh lobby keeping this category, pace, and rounds.',
    breakdownTitle: 'Category Breakdown',
    viewRankings: 'View Rankings',
    botSparringNote: 'AI sparring duel — reduced Elo factor applied.',
  },
  leaderboard: {
    title: 'Global Leaderboards',
    subtitle: 'Top performers across lifetime points, seasonal leagues, and live sprints.',
    globalTab: 'All-Time',
    weeklyTab: 'Weekly',
    monthlyTab: 'Monthly',
    rankedTab: 'Ranked Elo',
    allDivisions: 'All Divisions',
    rank: 'Rank',
    player: 'Player',
    rating: 'Rating',
    points: 'Points',
    wins: 'Wins',
    accuracy: 'Accuracy',
    noEntries: 'No ranked entries found yet. Play a match to claim the board.',
    yourStanding: 'Your standing',
    seasonBadge: 'Active Season',
    signInPrompt: 'Sign in with Google to save your score on the global leaderboard.',
  },
  profile: {
    title: 'Player Profile',
    subtitle: 'Track competitive ratings, category mastery, quests, and appearance.',
    leagueCardTitle: 'Competitive League',
    statsTitle: 'Lifetime Stats',
    matchesPlayed: 'Matches',
    victories: 'Victories',
    winRate: 'Win Rate',
    accuracy: 'Accuracy',
    avgSpeed: 'Avg Speed',
    bestStreak: 'Best Streak',
    level: 'Level',
    qCoins: 'Q-Coins',
    categoryAccuracy: 'Category Mastery',
    difficultyBreakdown: 'Difficulty Breakdown',
    weakestDrill: 'Weakest Category Drill',
    drillNow: 'Drill Category',
    matchHistory: 'Recent Matches',
    noHistory: 'Play your first match to populate your history.',
    languageTitle: 'Language',
    languageDesc: 'Applies to menus, game controls, and built-in question bank.',
    themePickerTitle: 'Premium Arena Themes',
    themeLockedNote: 'Cosmetic only — zero gameplay advantage.',
    editName: 'Edit',
    saveName: 'Save',
    achievementsTitle: 'Achievements',
    questsTab: 'Quests & Goals',
    statsTab: 'Stats & League',
    historyTab: 'Match History',
    signInRequired: 'Sign in to keep your stats, coins, quests, and rank synced.',
    signInGoogle: 'Sign In with Google',
  },
  shop: {
    title: 'Q-Coin Shop',
    subtitle: 'Customize your presence with avatar frames, prestige badges, and match lifelines.',
    balance: 'Balance',
    framesTab: 'Avatar Frames',
    badgesTab: 'Prestige Badges',
    lifelinesTab: 'Lifelines',
    owned: 'Owned',
    equipped: 'Equipped',
    equip: 'Equip',
    buy: 'Buy',
    buyBundle: 'Buy Pack',
    notEnoughCoins: 'Need more Q-Coins',
    inStock: 'Owned',
    signInToBuy: 'Sign in to purchase and equip shop items.',
    cosmeticsNote: 'Frames and badges are purely cosmetic. Lifelines are disabled in Ranked.',
  },
  packs: {
    title: 'Custom Trivia Packs',
    subtitle: 'Build themed decks for friends, classrooms, or streams and launch them live.',
    myPacks: 'My Packs',
    publicPacks: 'Community Packs',
    createPack: 'Create Pack',
    playPack: 'Play Pack',
    deletePack: 'Delete',
    emptyMyPacks: 'You have not created any packs yet.',
    emptyPublicPacks: 'No public community packs yet.',
    packTitleLabel: 'Pack Title',
    packDescLabel: 'Description',
    publicToggle: 'Share publicly',
    addQuestion: 'Add Question',
    savePack: 'Save Pack',
    questionsCount: 'questions',
    plays: 'plays',
    signInHint: 'Sign in to create, edit, and share your own trivia packs.',
  },
  tournaments: {
    title: 'Knockout Tournaments',
    subtitle: 'Host 8- or 16-player single-elimination brackets with live finals.',
    createTitle: 'Create Tournament',
    joinTitle: 'Join Bracket',
    activeTitle: 'Live Tournaments',
    nameLabel: 'Tournament Name',
    sizeLabel: 'Bracket Size',
    createBtn: 'Create Tournament',
    joinBtn: 'Join Tournament',
    codePlaceholder: 'TOURNAMENT CODE',
    startBtn: 'Start Bracket',
    nextRoundBtn: 'Start Next Round',
    leaveBtn: 'Leave',
    champion: 'Champion',
    runnerUp: 'Runner-Up',
    noActive: 'No live tournaments right now. Create one to start a bracket.',
    bracketTab: 'Bracket',
    playersTab: 'Players',
    liveMatch: 'Live Duel',
    roundLabel: 'Round',
    waitingPlayers: 'Waiting for players',
  },
  premium: {
    title: 'QVIZORA Premium',
    subtitle: 'Exclusive cosmetic themes and supporter status — strictly fair-play, zero pay-to-win.',
    activeBadge: 'Premium Active',
    freeBadge: 'Free Tier',
    themesTitle: 'Cosmetic Arena Themes',
    perksTitle: 'Included Perks',
    fairPlayNote: 'Ranked matchmaking, scoring, and lifelines remain 100% fair for every player.',
    setupPending: 'Live billing setup required',
    upgradeCta: 'View Upgrade Status',
    selectedTheme: 'Active',
    useTheme: 'Apply Theme',
  },
  quests: {
    title: 'Quests & Achievements',
    dailyTitle: 'Daily Quests',
    achievementsTitle: 'Lifetime Achievements',
    resetIn: 'Resets in',
    claimAllHint: 'Complete goals to earn bonus XP and Q-Coins.',
    claimReward: 'Claim',
    claimed: 'Claimed',
    inProgress: 'In progress',
    signInPrompt: 'Sign in to track daily quests and claim rewards.',
  },
  checkIn: {
    title: 'Daily Check-In',
    streakLabel: 'Day Streak',
    dayPrefix: 'Day',
    claimToday: 'Claim Today',
    claimedToday: 'Claimed Today',
    nextReset: 'Next reset',
    jackpot: 'Jackpot',
    signInPrompt: 'Sign in to claim daily check-in streaks.',
    modalSubtitle: 'Log in on consecutive days (UTC) to earn escalating Q-Coins and XP.',
    collected: 'Collected',
    readyNow: 'Ready now',
    upcoming: 'Upcoming',
    bestStreak: 'Best streak',
    totalCheckIns: 'Total check-ins',
    claiming: 'Claiming...',
    levelUpNote: 'Level Up! You reached Level',
    openModalBtn: 'Daily Bonus',
    claimedPill: 'Checked In',
    signInCta: 'Sign In to Claim',
    done: 'Done',
    errorFallback: 'Unable to claim daily reward right now.',
    multiplierActive: 'Match XP & Q-Coins multiplier',
  },
  spinWheel: {
    title: 'Daily Reward Wheel',
    subtitle: 'One free spin every day for Q-Coins, XP boosts, or rare frames.',
    spinNow: 'Spin Wheel',
    spinning: 'Spinning...',
    comeBackTomorrow: 'Next free spin soon',
    nextSpin: 'Resets in',
    youWon: 'You won',
    signInPrompt: 'Sign in to spin the daily reward wheel.',
  },
  share: {
    title: 'Share Match Summary',
    copyText: 'Copy Summary',
    copied: 'Copied!',
    downloadImage: 'Download Card',
    close: 'Close',
  },
  friends: {
    title: 'Friends & Online',
    onlineCount: 'online',
    addBtn: 'Add Friend',
    searchPlaceholder: 'Search player username...',
    searching: 'Searching...',
    noResults: 'No matching players found.',
    noFriendsTitle: 'No friends yet',
    noFriendsHint: 'Search by username to see who is online and send instant match invites.',
    guestTitle: 'Play with Friends',
    guestHint: 'Sign in to save friends, see live online status, and send 1-click room invites.',
    signInCta: 'Sign In',
    statusOnline: 'Online',
    statusInLobby: 'In Lobby',
    statusInMatch: 'In Match',
    statusOffline: 'Offline',
    invite: 'Invite',
    invited: 'Sent',
    inRoom: 'In Room',
    roomFull: 'Full',
    joinLobby: 'Join',
    add: 'Add',
    added: 'Friend',
    remove: 'Remove friend',
    inviteFriendsBar: 'Invite Online Friends',
    noOnlineFriends: 'None online right now — share the code above or invite when friends connect.',
    inviteToastTitle: 'invited you to play',
    inviteToastJoin: 'Join Now',
    inviteToastDismiss: 'Dismiss',
    inviteOfflineError: 'Friend is currently offline.',
    inviteCooldownError: 'Invite already sent — wait a few seconds.',
    closeSearch: 'Done',
  },
  audio: {
    openSettings: 'Audio settings',
    title: 'Audio Settings',
    subtitle: 'Tune sound effects live for this device.',
    masterSound: 'Master Sound',
    soundOn: 'Sound On',
    soundMuted: 'Muted',
    masterVolume: 'Master Volume',
    channelsLabel: 'Sound Channels',
    uiClicks: 'UI Clicks',
    uiClicksDesc: 'Buttons, tabs, and lobby selectors',
    timerTicks: 'Countdown & Timer Ticks',
    timerTicksDesc: 'Pre-match countdown and clock urgency cues',
    matchFeedback: 'Match Feedback & Fanfares',
    matchFeedbackDesc: 'Answers, streaks, lifelines, and victory audio',
    previewLabel: 'Test Audio',
    testChime: 'Test Chime',
    testTick: 'Test Tick',
    resetDefaults: 'Reset Defaults',
    savedLocally: 'Saved on this device',
    close: 'Done',
  },
};

const RO: UiDictionary = {
  common: {
    back: 'Înapoi',
    cancel: 'Anulează',
    close: 'Închide',
    confirm: 'Confirmă',
    copy: 'Copiază',
    copied: 'Copiat',
    join: 'Intră',
    refresh: 'Reîmprospătează',
    save: 'Salvează',
    loading: 'Se încarcă...',
    pts: 'pct',
    host: 'Gazdă',
    ready: 'Pregătit',
    waiting: 'Așteaptă',
    playing: 'În meci',
    private: 'Privată',
    public: 'Publică',
    rounds: 'Runde',
    timer: 'Timp',
    visibility: 'Vizibilitate',
    mode: 'Mod',
    category: 'Categorie',
    all: 'Toate',
    you: 'Tu',
    bot: 'AI',
    claim: 'Revendică',
    claimed: 'Revendicată',
    completed: 'Finalizat',
    locked: 'Blocat',
    play: 'Joacă',
    questions: 'întrebări',
    offline: 'Offline',
    none: 'Niciuna',
    retry: 'Încearcă din nou',
    language: 'Limbă',
    reactions: 'Reacții',
  },
  title: {
    badge: 'Trivia Competitiv în Timp Real',
    headlineA: 'Gândește mai repede.',
    headlineB: 'Câștigă fiecare secundă.',
    subtitle:
      'Concurează live în curse clasice, dueluri pe rând, ligi clasate și turnee eliminatorii cu 1.248 de întrebări bilingve EN/RO.',
    enterLobby: 'Intră în Arenă',
    continueGuest: 'Joacă ca Vizitator',
    signInGoogle: 'Conectare cu Google',
    signedInAs: 'Conectat ca',
    pillars: {
      liveTitle: 'Multiplayer Live',
      liveDesc: 'Camere private sau publice cu runde personalizate, ritm ales și revanșă instant.',
      rankedTitle: 'Ligi Clasate',
      rankedDesc: 'Matchmaking Elo verificat pe server în Bronz, Argint, Aur, Diamant și Elită.',
      langTitle: 'Bilingv EN & RO',
      langDesc: 'Schimbă instant interfața și setul de întrebări între engleză și română.',
    },
  },
  nav: {
    lobby: 'Lobby',
    ranked: 'Clasat',
    tournaments: 'Turnee',
    packs: 'Pachete',
    shop: 'Magazin',
    premium: 'Premium',
    leaderboard: 'Top 100',
    profile: 'Profil',
    admin: 'Admin',
    more: 'Mai mult',
    signIn: 'Conectare',
    signOut: 'Deconectare',
    mute: 'Oprește sunetul',
    unmute: 'Pornește sunetul',
    reconnecting: 'Se reconectează la arenă...',
    rewardsReady: 'recompense',
  },
  lobby: {
    liveArena: 'Arena Live',
    heroTitle: 'Alege arena și joacă în timp real.',
    heroSubtitle:
      'Alege numărul de runde, ritmul și vizibilitatea — apoi pornește un meci solo, privat sau o cameră publică.',
    selectedPrefix: 'Selectat',
    classicRace: 'Cursă Clasică',
    turnBased: 'Pe Rând',
    classicDesc: 'Toți jucătorii răspund simultan. Răspunsurile rapide primesc puncte bonus.',
    turnDesc: 'Răspundeți pe rând sub presiunea cronometrului.',
    createRoom: 'Creează Cameră',
    createPublicRoom: 'Cameră Publică',
    soloPractice: 'Antrenament Solo',
    quickMatch: 'Meci Rapid',
    quickMatchFinding: 'Se caută...',
    rankedCta: 'Arena Clasată',
    joinFriend: 'Intră cu Cod',
    joinSubtitle: 'Introdu codul de 6 caractere pentru a intra direct în camera unui prieten.',
    roomCodePlaceholder: 'EX. QZ7K2M',
    joinMatch: 'Intră în Meci',
    publicLobbiesTitle: 'Camere Publice Deschise',
    publicLobbiesSubtitle: 'Intră rapid într-o cameră live care așteaptă jucători.',
    noPublicLobbies: 'Nu există camere publice deschise acum. Creează una mai sus pentru a fi gazdă.',
    openSlots: 'jucători',
    categoriesTitle: 'Categorii Trivia',
    categoriesSubtitle: 'Alege o singură categorie sau mixul din toate cele 12 seturi.',
    allCategoriesMix: 'Mix Toate Categoriile',
    customDeckActive: 'Pachet personalizat activ',
    roundsLabel: 'Runde',
    timerLabel: 'Ritm',
    visibilityLabel: 'Cameră',
    questionsShort: 'Î',
    dailyBonusBadge: 'Recompense Zilnice',
    dailyQuestsOpen: 'Recompense și Roată',
    dailyQuestsHide: 'Ascunde Recompense',
    hostHint: 'Gazda poate ajusta categoria, rundele, ritmul și vizibilitatea în camera de așteptare.',
    roundsPresetHint: 'Scalare Ușor → Expert',
  },
  waiting: {
    privateRoom: 'Cameră Privată',
    publicRoom: 'Cameră Publică',
    roomCode: 'Cod Cameră',
    copyCode: 'Copiază Codul',
    copyLink: 'Copiază Link',
    linkCopied: 'Link copiat',
    playersCount: 'Jucători',
    leaveRoom: 'Părăsește Camera',
    startMatch: 'Începe Meciul',
    startingIn: 'Începe...',
    needPlayers: 'Așteaptă încă un jucător sau comută pe Solo.',
    readyUp: 'Sunt Pregătit',
    unready: 'Anulează Pregătirea',
    waitingHost: 'Se așteaptă ca gazda să înceapă meciul...',
    hostControls: 'Setări Meci (Gazdă)',
    switchClassic: 'Cursă Clasică',
    switchTurn: 'Pe Rând',
    categoryLabel: 'Categorie',
    visibilityToggle: 'Vizibilitate Cameră',
    makePublic: 'Afișată în Lista Publică',
    makePrivate: 'Doar cu Cod de Invitație',
    allPlayersReady: 'Toți jucătorii sunt pregătiți!',
    challengersHint: 'Trimite codul sau fă camera publică ca să intre adversari.',
    customDeckBadge: 'Pachet Personalizat',
    matchSetup: 'Format Meci',
  },
  ranked: {
    title: 'Arena Globală Clasată',
    subtitle: 'Concurează în 5 divizii sezoniere cu matchmaking bazat pe rating Elo.',
    findMatch: 'Caută Meci Clasat',
    cancelQueue: 'Anulează Căutarea',
    searching: 'Căutăm un adversar cu rating apropiat...',
    forceStartAi: 'Joacă Acum cu AI de Antrenament',
    seasonRewards: 'Recompensă de Divizie',
    claimReward: 'Revendică',
    claimed: 'Revendicată',
    yourRating: 'Rating Curent',
    peakRating: 'Rating Maxim',
    winLoss: 'Bilanț',
    divisionLadder: 'Divizii și Praguri',
    seasonEnds: 'Sezon',
    sparringNotice: 'Meciurile cu AI aplică factor Elo 0.45× și sunt etichetate clar.',
    queueTime: 'Timp așteptare',
    ratingBand: 'Plajă rating',
    inQueue: 'În coadă',
    noLifelinesNote: 'Duelurile clasate rulează format 10Î fără ajutoare.',
  },
  arena: {
    getReady: 'Pregătește-te — răspunsurile rapide aduc puncte bonus.',
    yourTurn: 'Este rândul tău să răspunzi.',
    waitingTurn: 'Așteptăm jucătorul activ...',
    correct: 'Răspuns Corect!',
    notQuite: 'Incorect — 0 pct',
    timesUp: 'Timpul a expirat — 0 pct',
    answerLocked: 'Răspuns blocat — așteptăm dezvăluirea',
    nextQuestion: 'Întrebarea Următoare',
    viewResults: 'Vezi Rezultatele',
    liveStandings: 'Clasament Live',
    antiCheatProtected: 'Verificat Server',
    exitMatch: 'Ieși',
    questionProgress: 'Întrebarea',
    streakLabel: 'Serie',
    hotStreak: 'Serie Fierbinte!',
    unstoppable: 'De Neoprit!',
    legendary: 'În Flăcări!',
    speedBonus: 'Bonus Viteză',
    basePoints: 'Bază',
    lifelines: 'Ajutoare',
    fiftyFifty: '50/50',
    extraTime: '+5s',
    rankedNoLifelines: 'Ajutoarele sunt dezactivate în clasat',
    used: 'Folosit',
    countdownTitle: 'Meciul Începe',
    startsIn: 'Începe în',
    autoAdvancing: 'Avans automat',
    answeredCount: 'au răspuns',
    spotlightOn: 'Rândul lui',
    roundScore: 'pct',
  },
  podium: {
    matchComplete: 'Meci Finalizat',
    victoryTitle: 'Victorie!',
    soloComplete: 'Rundă Încheiată',
    finalStandings: 'Clasament Final',
    score: 'Scor',
    accuracy: 'Acuratețe',
    avgSpeed: 'Viteză Medie',
    bestStreak: 'Cea Mai Bună Serie',
    correct: 'Corecte',
    rewardsEarned: 'Recompense Câștigate',
    xpEarned: 'XP',
    coinsEarned: 'Q-Coins',
    mmrChange: 'Variație Rating',
    instantRematch: 'Revanșă Instant',
    rematchCreating: 'Se creează revanșa...',
    rematchSent: 'Invitație trimisă!',
    rematchInviteTitle: 'Invitație de revanșă',
    joinRematch: 'Intră la Revanșă',
    playAgain: 'Joacă Din Nou',
    backToLobby: 'Înapoi în Lobby',
    shareSummary: 'Distribuie Rezultatul',
    rankLabel: 'Loc',
    waitingRematch: 'Așteptăm jucătorii...',
    rematchHint: 'Creează o cameră nouă păstrând categoria, ritmul și rundele.',
    breakdownTitle: 'Statistici pe Categorii',
    viewRankings: 'Vezi Top 100',
    botSparringNote: 'Duel cu AI — factor Elo redus aplicat.',
  },
  leaderboard: {
    title: 'Clasamente Globale',
    subtitle: 'Cei mai buni jucători la puncte totale, ligi sezoniere și sprinturi.',
    globalTab: 'All-Time',
    weeklyTab: 'Săptămânal',
    monthlyTab: 'Lunar',
    rankedTab: 'Elo Clasat',
    allDivisions: 'Toate Diviziile',
    rank: 'Loc',
    player: 'Jucător',
    rating: 'Rating',
    points: 'Puncte',
    wins: 'Victorii',
    accuracy: 'Acuratețe',
    noEntries: 'Nu există încă rezultate. Joacă un meci pentru a intra în clasament.',
    yourStanding: 'Poziția ta',
    seasonBadge: 'Sezon Activ',
    signInPrompt: 'Conectează-te cu Google pentru a salva scorul în clasament.',
  },
  profile: {
    title: 'Profil Jucător',
    subtitle: 'Urmărește ratingul competitiv, categoriile, misiunile și aspectul.',
    leagueCardTitle: 'Liga Competitivă',
    statsTitle: 'Statistici Totale',
    matchesPlayed: 'Meciuri',
    victories: 'Victorii',
    winRate: 'Rată Victorii',
    accuracy: 'Acuratețe',
    avgSpeed: 'Viteză Medie',
    bestStreak: 'Serie Maximă',
    level: 'Nivel',
    qCoins: 'Q-Coins',
    categoryAccuracy: 'Performanță pe Categorii',
    difficultyBreakdown: 'Pe Dificultate',
    weakestDrill: 'Antrenament Categorie Slabă',
    drillNow: 'Exersează Categoria',
    matchHistory: 'Meciuri Recente',
    noHistory: 'Joacă primul meci pentru a-ți vedea istoricul.',
    languageTitle: 'Limbă',
    languageDesc: 'Se aplică meniurilor, controalelor și setului de întrebări.',
    themePickerTitle: 'Teme Arena Premium',
    themeLockedNote: 'Doar cosmetic — niciun avantaj în joc.',
    editName: 'Editează',
    saveName: 'Salvează',
    achievementsTitle: 'Realizări',
    questsTab: 'Misiuni și Obiective',
    statsTab: 'Statistici și Ligă',
    historyTab: 'Istoric Meciuri',
    signInRequired: 'Conectează-te pentru a sincroniza statisticile, monedele și rangul.',
    signInGoogle: 'Conectare cu Google',
  },
  shop: {
    title: 'Magazin Q-Coins',
    subtitle: 'Personalizează-ți profilul cu rame, insigne de prestigiu și ajutoare.',
    balance: 'Sold',
    framesTab: 'Rame Avatar',
    badgesTab: 'Insigne Prestigiu',
    lifelinesTab: 'Ajutoare',
    owned: 'Deținut',
    equipped: 'Echipat',
    equip: 'Echipează',
    buy: 'Cumpără',
    buyBundle: 'Cumpără Pachet',
    notEnoughCoins: 'Q-Coins insuficienți',
    inStock: 'În stoc',
    signInToBuy: 'Conectează-te pentru a cumpăra și echipa obiecte.',
    cosmeticsNote: 'Ramele și insignele sunt pur cosmetice. Ajutoarele sunt dezactivate în Clasat.',
  },
  packs: {
    title: 'Pachete Trivia Personalizate',
    subtitle: 'Creează seturi tematice pentru prieteni, clasă sau stream și joacă-le live.',
    myPacks: 'Pachetele Mele',
    publicPacks: 'Pachete Comunitate',
    createPack: 'Creează Pachet',
    playPack: 'Joacă Pachetul',
    deletePack: 'Șterge',
    emptyMyPacks: 'Nu ai creat încă niciun pachet.',
    emptyPublicPacks: 'Nu există pachete publice momentan.',
    packTitleLabel: 'Titlu Pachet',
    packDescLabel: 'Descriere',
    publicToggle: 'Partajează public',
    addQuestion: 'Adaugă Întrebare',
    savePack: 'Salvează Pachetul',
    questionsCount: 'întrebări',
    plays: 'jucate',
    signInHint: 'Conectează-te pentru a crea, edita și distribui pachete.',
  },
  tournaments: {
    title: 'Turnee Eliminatorii',
    subtitle: 'Organizează tablouri de 8 sau 16 jucători cu finale live.',
    createTitle: 'Creează Turneu',
    joinTitle: 'Intră în Turneu',
    activeTitle: 'Turnee Live',
    nameLabel: 'Nume Turneu',
    sizeLabel: 'Dimensiune Tablou',
    createBtn: 'Creează Turneu',
    joinBtn: 'Intră',
    codePlaceholder: 'COD TURNEU',
    startBtn: 'Începe Turneul',
    nextRoundBtn: 'Pornește Runda Următoare',
    leaveBtn: 'Părăsește',
    champion: 'Campion',
    runnerUp: 'Finalist',
    noActive: 'Nu există turnee live acum. Creează unul pentru a începe.',
    bracketTab: 'Tablou',
    playersTab: 'Jucători',
    liveMatch: 'Duel Live',
    roundLabel: 'Runda',
    waitingPlayers: 'Așteaptă jucători',
  },
  premium: {
    title: 'QVIZORA Premium',
    subtitle: 'Teme cosmetice exclusive și statut de susținător — corectitudine 100%, fără pay-to-win.',
    activeBadge: 'Premium Activ',
    freeBadge: 'Plan Gratuit',
    themesTitle: 'Teme Cosmetice Arena',
    perksTitle: 'Beneficii Incluse',
    fairPlayNote: 'Matchmaking-ul clasat, scorul și ajutoarele rămân 100% egale pentru toți.',
    setupPending: 'Configurare plată externă necesară',
    upgradeCta: 'Vezi Status Plan',
    selectedTheme: 'Activă',
    useTheme: 'Aplică Tema',
  },
  quests: {
    title: 'Misiuni și Realizări',
    dailyTitle: 'Misiuni Zilnice',
    achievementsTitle: 'Realizări Totale',
    resetIn: 'Se resetează în',
    claimAllHint: 'Finalizează obiective pentru XP și Q-Coins bonus.',
    claimReward: 'Revendică',
    claimed: 'Revendicată',
    inProgress: 'În curs',
    signInPrompt: 'Conectează-te pentru a urmări misiunile zilnice.',
  },
  checkIn: {
    title: 'Bonus Zilnic',
    streakLabel: 'Zile Consecutive',
    dayPrefix: 'Ziua',
    claimToday: 'Revendică Azi',
    claimedToday: 'Revendicat Azi',
    nextReset: 'Resetare în',
    jackpot: 'Jackpot',
    signInPrompt: 'Conectează-te pentru a revendica seriile zilnice.',
    modalSubtitle: 'Intră în zile consecutive (UTC) pentru Q-Coins și XP tot mai mari.',
    collected: 'Colectat',
    readyNow: 'Disponibil acum',
    upcoming: 'Urmează',
    bestStreak: 'Cea mai bună serie',
    totalCheckIns: 'Total prezențe',
    claiming: 'Se revendică...',
    levelUpNote: 'Nivel Nou! Ai ajuns la Nivelul',
    openModalBtn: 'Bonus Zilnic',
    claimedPill: 'Revendicat',
    signInCta: 'Conectează-te pentru Bonus',
    done: 'Gata',
    errorFallback: 'Nu s-a putut revendica bonusul zilnic acum.',
    multiplierActive: 'Multiplicator XP și Q-Coins per meci',
  },
  spinWheel: {
    title: 'Roata Recompenselor Zilnice',
    subtitle: 'O rotire gratuită în fiecare zi pentru Q-Coins, XP sau rame rare.',
    spinNow: 'Învârte Roata',
    spinning: 'Se învârte...',
    comeBackTomorrow: 'Revino mâine',
    nextSpin: 'Se resetează în',
    youWon: 'Ai câștigat',
    signInPrompt: 'Conectează-te pentru a învârti roata zilnică.',
  },
  share: {
    title: 'Distribuie Rezultatul',
    copyText: 'Copiază Rezumatul',
    copied: 'Copiat!',
    downloadImage: 'Descarcă Imaginea',
    close: 'Închide',
  },
  friends: {
    title: 'Prieteni și Online',
    onlineCount: 'online',
    addBtn: 'Adaugă Prieten',
    searchPlaceholder: 'Caută nume de jucător...',
    searching: 'Se caută...',
    noResults: 'Niciun jucător găsit.',
    noFriendsTitle: 'Niciun prieten încă',
    noFriendsHint: 'Caută după nume pentru a vedea cine este online și a trimite invitații rapide.',
    guestTitle: 'Joacă cu Prietenii',
    guestHint: 'Conectează-te pentru a salva prieteni, a vedea statusul live și a trimite invitații instant.',
    signInCta: 'Conectare',
    statusOnline: 'Online',
    statusInLobby: 'În Lobby',
    statusInMatch: 'În Meci',
    statusOffline: 'Offline',
    invite: 'Invită',
    invited: 'Trimis',
    inRoom: 'În Cameră',
    roomFull: 'Plină',
    joinLobby: 'Intră',
    add: 'Adaugă',
    added: 'Prieten',
    remove: 'Șterge prieten',
    inviteFriendsBar: 'Invită Prieteni Online',
    noOnlineFriends: 'Nimeni nu este online acum — distribuie codul de mai sus.',
    inviteToastTitle: 'te-a invitat să jucați',
    inviteToastJoin: 'Intră Acum',
    inviteToastDismiss: 'Respinge',
    inviteOfflineError: 'Prietenul este momentan offline.',
    inviteCooldownError: 'Invitație deja trimisă — așteaptă câteva secunde.',
    closeSearch: 'Gata',
  },
  audio: {
    openSettings: 'Setări audio',
    title: 'Setări Audio',
    subtitle: 'Ajustează efectele sonore live pentru acest dispozitiv.',
    masterSound: 'Sunet Principal',
    soundOn: 'Sunet Activat',
    soundMuted: 'Dezactivat',
    masterVolume: 'Volum Principal',
    channelsLabel: 'Canale Audio',
    uiClicks: 'Click-uri Interfață',
    uiClicksDesc: 'Butoane, taburi și selecții din lobby',
    timerTicks: 'Numărătoare și Tic-Tac',
    timerTicksDesc: 'Semnale pentru cronometru și ultimele secunde',
    matchFeedback: 'Feedback Meci și Fanfare',
    matchFeedbackDesc: 'Răspunsuri, serii, ajutoare și sunet de victorie',
    previewLabel: 'Testează Sunetul',
    testChime: 'Test Clopoțel',
    testTick: 'Test Tic-Tac',
    resetDefaults: 'Resetează',
    savedLocally: 'Salvat pe acest dispozitiv',
    close: 'Gata',
  },
};

export function getUiDict(lang: AppLanguage = 'en'): UiDictionary {
  return lang === 'ro' ? RO : EN;
}
