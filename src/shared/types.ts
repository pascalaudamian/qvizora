export type DifficultyLevel = 'easy' | 'medium' | 'hard' | 'expert';

export type GameMode = 'solo' | 'multiplayer_classic' | 'multiplayer_turn';

export type RoomStatus =
  | 'waiting'
  | 'countdown'
  | 'question'
  | 'reveal'
  | 'finished';

export type AppLanguage = 'en' | 'ro';

export type LeagueId = 'bronze' | 'silver' | 'gold' | 'diamond' | 'elite';

export type PremiumTier = 'free' | 'premium';

export type PremiumThemeId =
  | 'default'
  | 'midnight-obsidian'
  | 'emerald-cyber'
  | 'royal-amethyst'
  | 'solar-eclipse';

export type RoundCount = 5 | 10 | 15;

export type TimerPreset = 'relaxed' | 'standard' | 'turbo';

export type ReactionId = 'fire' | 'clap' | 'laugh' | 'mindblown' | 'gg' | 'crown';

export type AvatarGlowId =
  | 'none'
  | 'pulse-cyan'
  | 'aura-violet'
  | 'solar-gold'
  | 'emerald-wave'
  | 'crimson-flare'
  | 'aurora-prism';

export type VictoryEmoteId =
  | 'crown'
  | 'fireworks'
  | 'rocket'
  | 'lightning'
  | 'starburst'
  | 'champ';

export interface RoomReactionEvent {
  id: string;
  roomCode: string;
  playerId: string;
  username: string;
  reactionId: ReactionId;
  sentAt: number;
}

export interface PublicLobbyListing {
  roomCode: string;
  hostName: string;
  mode: GameMode;
  category: string;
  language: AppLanguage;
  questionCount: RoundCount;
  timerPreset: TimerPreset;
  playerCount: number;
  maxPlayers: number;
  packTitle?: string | null;
  createdAt: number;
}

export interface TriviaQuestion {
  id: string;
  text: string;
  normalizedHash: string;
  category: string;
  difficulty: DifficultyLevel;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
  status: 'approved' | 'pending' | 'flagged';
  language?: AppLanguage;
  createdBy: string;
  createdAt?: string | number;
  updatedAt?: string | number;
}

export interface SanitizedQuestion {
  id: string;
  text: string;
  category: string;
  difficulty: DifficultyLevel;
  options: [string, string, string, string];
  basePoints: number;
  timeLimitMs: number;
  language?: AppLanguage;
  questionToken?: string;
}

export interface PlayerAnswerRecord {
  questionIndex: number;
  selectedIndex: number;
  isCorrect: boolean;
  responseMs: number;
  pointsAwarded: number;
  speedBonus: number;
  basePoints: number;
  suspiciousSpeed?: boolean;
}

export interface RoomPlayer {
  playerId: string;
  username: string;
  avatarId: string;
  avatarColor: string;
  equippedFrame?: string;
  avatarGlow?: AvatarGlowId;
  victoryEmote?: VictoryEmoteId;
  isHost: boolean;
  isReady: boolean;
  connected: boolean;
  isBot?: boolean;
  rating?: number;
  league?: LeagueId;
  score: number;
  streak: number;
  bestStreak: number;
  correctCount: number;
  totalResponseMs: number;
  answeredCount: number;
  hasAnsweredCurrent: boolean;
  lastPointsDelta: number;
  lastAnswerCorrect: boolean | null;
  usedLifelines?: Array<'fiftyFifty' | 'extraTime'>;
  suspiciousFlags?: number;
}

export interface RevealSummary {
  questionIndex: number;
  correctIndex: number;
  explanation: string;
  optionCounts: [number, number, number, number];
  playerResults: Record<
    string,
    {
      selectedIndex: number;
      isCorrect: boolean;
      responseMs: number;
      pointsAwarded: number;
      speedBonus: number;
      basePoints: number;
    }
  >;
}

export interface StatBucket {
  points: number;
  correct: number;
  total: number;
}

export interface MatchBreakdown {
  byCategory: Record<string, StatBucket>;
  byDifficulty: Partial<Record<DifficultyLevel, StatBucket>>;
  byCombo: Record<string, StatBucket>;
}

export interface RoomStanding {
  rank: number;
  playerId: string;
  username: string;
  avatarId: string;
  avatarColor: string;
  equippedFrame?: string;
  avatarGlow?: AvatarGlowId;
  victoryEmote?: VictoryEmoteId;
  score: number;
  correctCount: number;
  totalQuestions: number;
  accuracyPct: number;
  avgResponseMs: number;
  bestStreak: number;
  isBot?: boolean;
  rating?: number;
  league?: LeagueId;
  ratingDelta?: number;
  ratingAfter?: number;
  suspiciousFlags?: number;
  breakdown?: MatchBreakdown;
}

export interface LifelineNotice {
  playerId: string;
  username: string;
  lifeline: 'fiftyFifty' | 'extraTime';
  at: number;
}

export interface RewardReceipt {
  receiptId: string;
  roomCode: string;
  playerId: string;
  issuedAt: number;
  signature: string;
  keyVersion?: string;
  matchId?: string;
  score?: number;
  xpAwarded?: number;
  qCoinsAwarded?: number;
  ratingDelta?: number;
  expiresAt?: number;
}

export interface RematchInvite {
  newRoomCode: string;
  sourceRoomCode: string;
  createdById: string;
  createdByName: string;
  mode: GameMode;
  category: string;
  language: AppLanguage;
  invitedPlayerIds: string[];
  joinedPlayerIds: string[];
  createdAt: number;
}

export interface PublicRoomSnapshot {
  roomCode: string;
  hostId: string;
  mode: GameMode;
  category: string;
  language?: AppLanguage;
  isPublic?: boolean;
  questionCount?: RoundCount;
  timerPreset?: TimerPreset;
  isRanked?: boolean;
  isBotMatch?: boolean;
  seasonKey?: string;
  maxPlayers: number;
  status: RoomStatus;
  totalQuestions: number;
  currentQuestionIndex: number;
  currentTurnPlayerId: string | null;
  countdownEndsAt: number | null;
  questionStartedAt: number | null;
  questionEndsAt: number | null;
  revealEndsAt: number | null;
  serverNow: number;
  players: RoomPlayer[];
  currentQuestion: SanitizedQuestion | null;
  reveal: RevealSummary | null;
  standings: RoomStanding[];
  lastLifelineNotice?: LifelineNotice | null;
  packTitle?: string | null;
  rewardReceipts?: Record<string, RewardReceipt>;
  rematchInvite?: RematchInvite | null;
  startedAt?: number | null;
  finishedAt?: number | null;
  createdAt: number;
}

export interface DailyQuestState {
  dateKey: string;
  matchesPlayed: number;
  matchesWon: number;
  correctAnswers: number;
  highAccuracyMatches: number;
  categoriesPlayed: string[];
  claimedIds: string[];
}

export interface UserPublicProfile {
  uid: string;
  username: string;
  avatarId: string;
  avatarColor: string;
  totalPoints: number;
  weeklyPoints: number;
  monthlyPoints: number;
  victories: number;
  gamesPlayed: number;
  correctAnswers: number;
  totalQuestions: number;
  avgResponseMs: number;
  xp: number;
  level: number;
  bestStreak: number;
  badges: string[];
  friends: string[];
  qCoins: number;
  checkInStreak: number;
  longestCheckInStreak: number;
  lastCheckInDate: string;
  totalCheckIns: number;
  lastSpinDate?: string;
  totalSpins?: number;
  ownedFrames?: string[];
  equippedFrame?: string;
  avatarGlow?: AvatarGlowId;
  victoryEmote?: VictoryEmoteId;
  lifelines?: { fiftyFifty: number; extraTime: number };
  tournamentWins?: number;
  tournamentsPlayed?: number;
  dailyQuestState?: DailyQuestState;
  claimedAchievements?: string[];
  categoryStats?: Record<string, StatBucket>;
  categoryWins?: Record<string, number>;
  difficultyStats?: Partial<Record<DifficultyLevel, StatBucket>>;
  comboStats?: Record<string, StatBucket>;
  mmr?: number;
  peakMmr?: number;
  league?: LeagueId;
  seasonKey?: string;
  rankedWins?: number;
  rankedLosses?: number;
  rankedMatches?: number;
  lastSeasonClaimed?: string;
  seasonChampionSeasons?: string[];
  preferredLanguage?: AppLanguage;
  premiumTier?: PremiumTier;
  premiumTheme?: PremiumThemeId;
  suspicionCount?: number;
  isBanned: boolean;
  isFlagged: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserPrivateProfile {
  uid: string;
  email: string;
  role: 'player' | 'admin';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MatchHistoryRecord {
  id?: string;
  roomCode: string;
  ownerId: string;
  participantIds: string[];
  mode: GameMode;
  category: string;
  winnerName: string;
  winnerId: string;
  playerScore: number;
  playerRank: number;
  totalPlayers: number;
  correctCount: number;
  totalQuestions: number;
  accuracyPct: number;
  avgResponseMs: number;
  standings: Array<{
    rank: number;
    playerId: string;
    username: string;
    score: number;
    correctCount: number;
    accuracyPct: number;
  }>;
  isRanked?: boolean;
  ratingBefore?: number;
  ratingAfter?: number;
  ratingDelta?: number;
  league?: LeagueId;
  durationMs?: number;
  language?: AppLanguage;
  receiptId?: string;
  createdAt?: unknown;
}

export interface TriviaCategoryMeta {
  id: string;
  name: string;
  description: string;
  accent: string;
  enabled: boolean;
}

export interface ModerationReport {
  id?: string;
  targetUid: string;
  targetUsername: string;
  reason: string;
  reportedBy: string;
  status: 'open' | 'resolved' | 'dismissed';
  createdAt?: unknown;
}

export interface ActiveRoomSummary {
  roomCode: string;
  mode: GameMode;
  category: string;
  status: RoomStatus;
  playerCount: number;
  maxPlayers: number;
  currentQuestionIndex: number;
  totalQuestions: number;
  createdAt: number;
}

export type TournamentSize = 8 | 16;

export type TournamentStatus =
  | 'waiting'
  | 'in_progress'
  | 'round_complete'
  | 'finished';

export type TournamentMatchStatus =
  | 'pending'
  | 'bye'
  | 'countdown'
  | 'question'
  | 'reveal'
  | 'finished';

export interface TournamentPlayer {
  playerId: string;
  username: string;
  avatarId: string;
  avatarColor: string;
  equippedFrame?: string;
  seed: number;
  isHost: boolean;
  connected: boolean;
  eliminated: boolean;
  totalPoints: number;
  wins: number;
}

export interface TournamentMatchPlayerSummary {
  playerId: string;
  username: string;
  avatarId: string;
  avatarColor: string;
  equippedFrame?: string;
  score: number;
  correctCount: number;
  avgResponseMs: number;
  hasAnsweredCurrent: boolean;
  connected: boolean;
}

export interface TournamentMatchSummary {
  matchId: string;
  roundIndex: number;
  matchIndex: number;
  label: string;
  status: TournamentMatchStatus;
  playerA: TournamentMatchPlayerSummary | null;
  playerB: TournamentMatchPlayerSummary | null;
  winnerId: string | null;
  currentQuestionIndex: number;
  totalQuestions: number;
}

export interface TournamentActiveMatchState {
  matchId: string;
  roundLabel: string;
  status: TournamentMatchStatus;
  currentQuestionIndex: number;
  totalQuestions: number;
  countdownEndsAt: number | null;
  questionEndsAt: number | null;
  revealEndsAt: number | null;
  playerA: TournamentMatchPlayerSummary;
  playerB: TournamentMatchPlayerSummary;
  currentQuestion: SanitizedQuestion | null;
  reveal: RevealSummary | null;
  winnerId: string | null;
}

export interface PublicTournamentSnapshot {
  tournamentCode: string;
  name: string;
  hostId: string;
  size: TournamentSize;
  category: string;
  questionsPerMatch: number;
  status: TournamentStatus;
  currentRoundIndex: number;
  totalRounds: number;
  roundNames: string[];
  players: TournamentPlayer[];
  rounds: TournamentMatchSummary[][];
  championId: string | null;
  runnerUpId: string | null;
  activeMatch: TournamentActiveMatchState | null;
  serverNow: number;
  createdAt: number;
}

export interface ActiveTournamentSummary {
  tournamentCode: string;
  name: string;
  size: TournamentSize;
  category: string;
  status: TournamentStatus;
  playerCount: number;
  currentRoundIndex: number;
  totalRounds: number;
  createdAt: number;
}

export interface TriviaPackQuestion {
  text: string;
  difficulty: DifficultyLevel;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

export interface TriviaPack {
  id?: string;
  ownerId: string;
  ownerName: string;
  title: string;
  description: string;
  category: string;
  isPublic: boolean;
  questions: TriviaPackQuestion[];
  playCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

// WebSocket Client -> Server messages
export type ClientWsMessage =
    | {
        type: 'room:create';
        playerId: string;
        username: string;
        avatarId: string;
        avatarColor: string;
        equippedFrame?: string;
        avatarGlow?: AvatarGlowId;
        victoryEmote?: VictoryEmoteId;
        mode: GameMode;
        category: string;
        language?: AppLanguage;
        isPublic?: boolean;
        questionCount?: RoundCount;
        timerPreset?: TimerPreset;
        maxPlayers?: number;
        customQuestions?: TriviaQuestion[];
        packTitle?: string;
        customPackOnly?: boolean;
      }
    | {
        type: 'room:quick_match';
        playerId: string;
        username: string;
        avatarId: string;
        avatarColor: string;
        equippedFrame?: string;
        avatarGlow?: AvatarGlowId;
        victoryEmote?: VictoryEmoteId;
        category: string;
        language?: AppLanguage;
        questionCount?: RoundCount;
        timerPreset?: TimerPreset;
        rating?: number;
        customQuestions?: TriviaQuestion[];
      }
    | {
        type: 'room:join';
        roomCode: string;
        playerId: string;
        username: string;
        avatarId: string;
        avatarColor: string;
        equippedFrame?: string;
        avatarGlow?: AvatarGlowId;
        victoryEmote?: VictoryEmoteId;
      }
    | {
        type: 'room:leave';
        roomCode: string;
        playerId: string;
      }
    | {
        type: 'room:toggle_ready';
        roomCode: string;
        playerId: string;
      }
    | {
        type: 'room:start';
        roomCode: string;
        playerId: string;
      }
    | {
        type: 'room:restart';
        roomCode: string;
        playerId: string;
      }
    | {
        type: 'room:rematch';
        roomCode: string;
        playerId: string;
      }
    | {
        type: 'room:settings';
        roomCode: string;
        playerId: string;
        category: string;
        mode: GameMode;
        isPublic?: boolean;
        questionCount?: RoundCount;
        timerPreset?: TimerPreset;
      }
    | {
        type: 'room:reaction';
        roomCode: string;
        playerId: string;
        reactionId: ReactionId;
      }
    | {
        type: 'room:customize';
        roomCode: string;
        playerId: string;
        avatarGlow?: AvatarGlowId;
        victoryEmote?: VictoryEmoteId;
      }
    | {
        type: 'presence:register';
        playerId: string;
        username: string;
        avatarId: string;
        avatarColor: string;
        equippedFrame?: string;
        friendIds: string[];
      }
    | {
        type: 'invite:send';
        roomCode: string;
        fromPlayerId: string;
        toPlayerId: string;
      }
    | {
        type: 'answer:submit';
        roomCode: string;
        playerId: string;
        questionIndex: number;
        selectedIndex: number;
        questionToken?: string;
        clientNonce?: string;
      }
    | {
        type: 'question:advance';
        roomCode: string;
        playerId: string;
      }
    | {
        type: 'lifeline:use';
        roomCode: string;
        playerId: string;
        questionIndex: number;
        lifeline: 'fiftyFifty' | 'extraTime';
      }
    | {
        type: 'ranked:queue_join';
        playerId: string;
        username: string;
        avatarId: string;
        avatarColor: string;
        equippedFrame?: string;
        avatarGlow?: AvatarGlowId;
        victoryEmote?: VictoryEmoteId;
        rating: number;
        league: LeagueId;
        category: string;
        language: AppLanguage;
      }
    | {
        type: 'ranked:queue_leave';
        playerId: string;
      }
    | {
        type: 'ranked:force_start';
        playerId: string;
      }
  | {
      type: 'tournament:create';
      playerId: string;
      username: string;
      avatarId: string;
      avatarColor: string;
      equippedFrame?: string;
      name: string;
      size: TournamentSize;
      category: string;
      questionsPerMatch?: number;
    }
  | {
      type: 'tournament:join';
      tournamentCode: string;
      playerId: string;
      username: string;
      avatarId: string;
      avatarColor: string;
      equippedFrame?: string;
    }
  | {
      type: 'tournament:leave';
      tournamentCode: string;
      playerId: string;
    }
  | {
      type: 'tournament:start';
      tournamentCode: string;
      playerId: string;
    }
  | {
      type: 'tournament:next_round';
      tournamentCode: string;
      playerId: string;
    }
  | {
      type: 'tournament:answer';
      tournamentCode: string;
      matchId: string;
      playerId: string;
      questionIndex: number;
      selectedIndex: number;
    }
  | {
      type: 'ping';
      clientTime: number;
    };

// WebSocket Server -> Client messages
export type ServerWsMessage =
  | { type: 'room:state'; room: PublicRoomSnapshot }
  | { type: 'room:left'; roomCode: string }
  | { type: 'room:error'; message: string; code?: string }
  | { type: 'room:rematch_invite'; invite: RematchInvite }
  | { type: 'room:reaction'; reaction: RoomReactionEvent }
  | {
      type: 'answer:ack';
      questionIndex: number;
      selectedIndex: number;
      accepted: boolean;
    }
  | {
      type: 'lifeline:ack';
      lifeline: 'fiftyFifty' | 'extraTime';
      questionIndex: number;
      accepted: boolean;
      eliminatedOptions?: number[];
      reason?: string;
    }
  | { type: 'tournament:state'; tournament: PublicTournamentSnapshot }
  | { type: 'tournament:left'; tournamentCode: string }
  | { type: 'tournament:error'; message: string }
  | {
      type: 'tournament:answer_ack';
      matchId: string;
      questionIndex: number;
      selectedIndex: number;
      accepted: boolean;
    }
  | {
      type: 'ranked:queue_status';
      inQueue: boolean;
      waitMs: number;
      queueSize: number;
      ratingRange: number;
      canForceStart: boolean;
      timeoutAtMs: number;
    }
  | {
      type: 'ranked:matched';
      roomCode: string;
      opponentName: string;
      opponentRating: number;
      opponentLeague: LeagueId;
      isBotFallback: boolean;
      waitMs: number;
    }
  | {
      type: 'ranked:error';
      message: string;
    }
  | { type: 'presence:snapshot'; entries: FriendPresenceEntry[] }
  | { type: 'presence:update'; entry: FriendPresenceEntry }
  | { type: 'invite:received'; invite: DirectRoomInvite }
  | {
      type: 'invite:ack';
      toPlayerId: string;
      roomCode: string;
      delivered: boolean;
      reason?: string;
    }
  | { type: 'pong'; clientTime: number; serverNow: number };

export type PresenceStatus = 'offline' | 'online' | 'in_room' | 'in_match';

export interface FriendPresenceEntry {
  playerId: string;
  status: PresenceStatus;
  roomCode: string | null;
  isRoomPublic: boolean;
  updatedAt: number;
}

export interface DirectRoomInvite {
  inviteId: string;
  roomCode: string;
  fromPlayerId: string;
  fromUsername: string;
  fromAvatarId: string;
  fromAvatarColor: string;
  fromFrame?: string;
  category: string;
  mode: GameMode;
  questionCount: RoundCount;
  timerPreset: TimerPreset;
  playerCount: number;
  maxPlayers: number;
  language: AppLanguage;
  sentAt: number;
  expiresAt: number;
}

// ---------- Question Intelligence & Analytics ----------
export interface QuestionTelemetrySummary {
  questionId: string;
  text: string;
  category: string;
  language: AppLanguage;
  difficulty: DifficultyLevel;
  attempts: number;
  correctCount: number;
  accuracyPct: number;
  avgResponseMs: number;
  recommendedDifficulty: DifficultyLevel;
  calibrationNote: string;
}

export interface QuestionDuplicateCluster {
  aId: string;
  aText: string;
  bId: string;
  bText: string;
  similarity: number;
  language: AppLanguage;
}

export interface QuestionIntegrityIssue {
  id: string;
  text: string;
  language: AppLanguage;
  issues: string[];
}

export interface ServerAnalyticsSnapshot {
  generatedAt: number;
  uptimeSec: number;
  dau: number;
  mau: number;
  totalMatchesPlayed: number;
  rankedMatchesPlayed: number;
  avgMatchDurationMs: number;
  matchmaking: {
    currentQueueSize: number;
    totalQueued: number;
    humanMatches: number;
    botFallbacks: number;
    avgWaitMs: number;
  };
  antiCheat: {
    rateLimitedCount: number;
    duplicateRejectedCount: number;
    replayRejectedCount: number;
    suspiciousSpeedCount: number;
    recentEvents: Array<{
      at: number;
      timestamp?: string;
      kind:
        | 'rate_limit'
        | 'duplicate'
        | 'replay'
        | 'suspicious_speed'
        | 'auth_mismatch'
        | 'ws_flood'
        | 'receipt_invalid';
      playerId: string;
      matchId?: string;
      detectionReason?: string;
      detail: string;
      severity?: 'low' | 'medium' | 'high';
      actionTaken?: 'logged' | 'flagged_for_review' | 'rejected' | 'rate_limited';
    }>;
  };
  revenue: {
    configured: boolean;
    webhookConfigured?: boolean;
    priceConfigured?: boolean;
    provider: 'stripe';
    mrrCents: number;
    activeSubscribers: number;
    note: string;
  };
}
