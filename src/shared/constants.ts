import type {
  AppLanguage,
  DailyQuestState,
  DifficultyLevel,
  ReactionId,
  RoundCount,
  TimerPreset,
  TriviaCategoryMeta,
  UserPublicProfile,
} from './types';

export const BOOTSTRAP_ADMIN_EMAIL = 'pascalau.stefan@gmail.com';

export const DIFFICULTY_CONFIG: Record<
  DifficultyLevel,
  { label: string; basePoints: number; timeLimitMs: number; color: string }
> = {
  easy: { label: 'Easy', basePoints: 100, timeLimitMs: 15000, color: '#22D3EE' },
  medium: { label: 'Medium', basePoints: 200, timeLimitMs: 15000, color: '#3B82F6' },
  hard: { label: 'Hard', basePoints: 300, timeLimitMs: 14000, color: '#A855F7' },
  expert: { label: 'Expert', basePoints: 500, timeLimitMs: 13000, color: '#F5B731' },
};

export const DIFFICULTY_LEVELS: DifficultyLevel[] = ['easy', 'medium', 'hard', 'expert'];

export function toCategoryKey(categoryName: string): string {
  return categoryName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

// Exact 10-question difficulty progression: Q1-3 Easy, Q4-6 Medium, Q7-8 Hard, Q9-10 Expert
export const QUESTION_PROGRESSION: DifficultyLevel[] = [
  'easy',
  'easy',
  'easy',
  'medium',
  'medium',
  'medium',
  'hard',
  'hard',
  'expert',
  'expert',
];

export const ROUND_COUNT_OPTIONS: RoundCount[] = [5, 10, 15];

export function getQuestionProgression(count: RoundCount = 10): DifficultyLevel[] {
  if (count === 5) {
    return ['easy', 'easy', 'medium', 'hard', 'expert'];
  }
  if (count === 15) {
    return [
      'easy',
      'easy',
      'easy',
      'easy',
      'medium',
      'medium',
      'medium',
      'medium',
      'medium',
      'hard',
      'hard',
      'hard',
      'expert',
      'expert',
      'expert',
    ];
  }
  return [...QUESTION_PROGRESSION];
}

export const TIMER_PRESETS: Record<
  TimerPreset,
  { id: TimerPreset; labelEn: string; labelRo: string; shortEn: string; shortRo: string }
> = {
  relaxed: {
    id: 'relaxed',
    labelEn: 'Relaxed (20s)',
    labelRo: 'Relaxat (20s)',
    shortEn: '20s',
    shortRo: '20s',
  },
  standard: {
    id: 'standard',
    labelEn: 'Standard (13-15s)',
    labelRo: 'Standard (13-15s)',
    shortEn: 'Std',
    shortRo: 'Std',
  },
  turbo: {
    id: 'turbo',
    labelEn: 'Turbo (8s)',
    labelRo: 'Turbo (8s)',
    shortEn: '8s',
    shortRo: '8s',
  },
};

export const TIMER_PRESET_OPTIONS: TimerPreset[] = ['relaxed', 'standard', 'turbo'];

export function getEffectiveTimeLimitMs(
  difficulty: DifficultyLevel,
  timerPreset: TimerPreset = 'standard'
): number {
  if (timerPreset === 'turbo') return 8000;
  if (timerPreset === 'relaxed') return 20000;
  return DIFFICULTY_CONFIG[difficulty].timeLimitMs;
}

export interface QuickReactionDef {
  id: ReactionId;
  emoji: string;
  labelEn: string;
  labelRo: string;
}

export const QUICK_REACTIONS: QuickReactionDef[] = [
  { id: 'fire', emoji: '🔥', labelEn: 'Fire', labelRo: 'Foc' },
  { id: 'clap', emoji: '👏', labelEn: 'Nice!', labelRo: 'Bravo!' },
  { id: 'laugh', emoji: '😄', labelEn: 'Haha', labelRo: 'Haha' },
  { id: 'mindblown', emoji: '🤯', labelEn: 'Whoa', labelRo: 'Uau' },
  { id: 'gg', emoji: 'GG', labelEn: 'GG', labelRo: 'GG' },
  { id: 'crown', emoji: '👑', labelEn: 'Crown', labelRo: 'Coroană' },
];

export const QUICK_REACTION_MAP: Record<ReactionId, QuickReactionDef> = QUICK_REACTIONS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<ReactionId, QuickReactionDef>
);

export function isValidReactionId(value: unknown): value is ReactionId {
  return typeof value === 'string' && value in QUICK_REACTION_MAP;
}

export const CATEGORY_LABELS_RO: Record<string, { name: string; description: string }> = {
  'General Knowledge': {
    name: 'Cultură Generală',
    description: 'Fapte cotidiene, recorduri mondiale și curiozități surprinzătoare.',
  },
  Geography: {
    name: 'Geografie',
    description: 'Capitale, granițe, oceane și repere remarcabile.',
  },
  History: {
    name: 'Istorie',
    description: 'Imperii, revoluții, momente de cotitură și pionieri.',
  },
  Science: {
    name: 'Știință',
    description: 'Fizică, chimie, biologie și descoperiri cosmice.',
  },
  Technology: {
    name: 'Tehnologie',
    description: 'Repere informatice, AI, rețele și inginerie.',
  },
  'Movies and TV': {
    name: 'Filme și TV',
    description: 'Clasice ale cinematografiei, regizori, seriale și premii.',
  },
  Music: {
    name: 'Muzică',
    description: 'Genuri, compozitori, albume legendare și artiști.',
  },
  Sports: {
    name: 'Sport',
    description: 'Campionate, reguli, atleți și momente olimpice.',
  },
  Gaming: {
    name: 'Gaming',
    description: 'Console, esports, francize emblematice și universuri de joc.',
  },
  Literature: {
    name: 'Literatură',
    description: 'Romane, poeți, dramaturgi și lumi literare.',
  },
  'Art and Culture': {
    name: 'Artă și Cultură',
    description: 'Pictură, arhitectură, mitologie și tradiții.',
  },
  Nature: {
    name: 'Natură',
    description: 'Faună, ecosisteme, climă și minuni ale Pământului.',
  },
};

export function translateCategoryName(categoryName: string, language: AppLanguage = 'en'): string {
  if (categoryName === 'All') {
    return language === 'ro' ? 'Toate categoriile' : 'All Categories';
  }
  if (language === 'ro' && CATEGORY_LABELS_RO[categoryName]) {
    return CATEGORY_LABELS_RO[categoryName].name;
  }
  return categoryName;
}

export function translateCategoryDescription(
  categoryName: string,
  fallback: string,
  language: AppLanguage = 'en'
): string {
  if (language === 'ro' && CATEGORY_LABELS_RO[categoryName]) {
    return CATEGORY_LABELS_RO[categoryName].description;
  }
  return fallback;
}

export function translateDifficulty(difficulty: DifficultyLevel, language: AppLanguage = 'en'): string {
  if (language === 'ro') {
    switch (difficulty) {
      case 'easy':
        return 'Ușor';
      case 'medium':
        return 'Mediu';
      case 'hard':
        return 'Greu';
      case 'expert':
        return 'Expert';
    }
  }
  return DIFFICULTY_CONFIG[difficulty].label;
}

export const DEFAULT_CATEGORIES: TriviaCategoryMeta[] = [
  { id: 'general-knowledge', name: 'General Knowledge', description: 'Everyday facts, world records, and surprising truths.', accent: '#3B82F6', enabled: true },
  { id: 'geography', name: 'Geography', description: 'Capitals, borders, oceans, and remarkable landmarks.', accent: '#22D3EE', enabled: true },
  { id: 'history', name: 'History', description: 'Empires, revolutions, turning points, and pioneers.', accent: '#F5B731', enabled: true },
  { id: 'science', name: 'Science', description: 'Physics, chemistry, biology, and cosmic discoveries.', accent: '#38BDF8', enabled: true },
  { id: 'technology', name: 'Technology', description: 'Computing milestones, AI, networks, and engineering.', accent: '#6366F1', enabled: true },
  { id: 'movies-and-tv', name: 'Movies and TV', description: 'Cinema classics, directors, series, and awards.', accent: '#D946EF', enabled: true },
  { id: 'music', name: 'Music', description: 'Genres, composers, iconic albums, and stage legends.', accent: '#EC4899', enabled: true },
  { id: 'sports', name: 'Sports', description: 'Championships, rules, athletes, and Olympic moments.', accent: '#10B981', enabled: true },
  { id: 'gaming', name: 'Gaming', description: 'Consoles, esports, iconic franchises, and game lore.', accent: '#8B5CF6', enabled: true },
  { id: 'literature', name: 'Literature', description: 'Novels, poets, playwrights, and literary worlds.', accent: '#F97316', enabled: true },
  { id: 'art-and-culture', name: 'Art and Culture', description: 'Painting, architecture, mythology, and traditions.', accent: '#E879F9', enabled: true },
  { id: 'nature', name: 'Nature', description: 'Wildlife, ecosystems, climate, and earth wonders.', accent: '#34D399', enabled: true },
];

export const AVATAR_OPTIONS = [
  { id: 'pulse', label: 'Pulse', color: '#3B82F6', glyph: 'P' },
  { id: 'nova', label: 'Nova', color: '#A855F7', glyph: 'N' },
  { id: 'volt', label: 'Volt', color: '#22D3EE', glyph: 'V' },
  { id: 'crown', label: 'Crown', color: '#F5B731', glyph: 'C' },
  { id: 'flare', label: 'Flare', color: '#D946EF', glyph: 'F' },
  { id: 'apex', label: 'Apex', color: '#10B981', glyph: 'A' },
  { id: 'orbit', label: 'Orbit', color: '#6366F1', glyph: 'O' },
  { id: 'comet', label: 'Comet', color: '#F43F5E', glyph: 'K' },
] as const;

export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
  accent: string;
}

export const ACHIEVEMENT_BADGES: AchievementBadge[] = [
  { id: 'first-win', title: 'First Victory', description: 'Win your first QVIZORA match.', accent: '#F5B731' },
  { id: 'hot-streak-5', title: 'Hot Streak', description: 'Answer 5 consecutive questions correctly.', accent: '#D946EF' },
  { id: 'perfect-round', title: 'Flawless Ten', description: 'Score 10 out of 10 correct answers in a match.', accent: '#22D3EE' },
  { id: 'speed-demon', title: 'Lightning Reflex', description: 'Average under 4 seconds per answer in a match.', accent: '#3B82F6' },
  { id: 'veteran-10', title: 'Arena Regular', description: 'Complete 10 matches across any mode.', accent: '#A855F7' },
  { id: 'grand-scorer', title: 'Point Collector', description: 'Accumulate 5,000 lifetime points.', accent: '#F5B731' },
  { id: 'tournament-champ', title: 'Bracket Champion', description: 'Win a knockout tournament Grand Final.', accent: '#F5B731' },
];

export interface AvatarFrameDef {
  id: string;
  title: string;
  titleRo?: string;
  description: string;
  cost: number;
  ringStyle: string;
  glowColor: string;
  isHolographic?: boolean;
  categoryId?: string;
  categoryName?: string;
  requiredWins?: number;
}

export const CATEGORY_MASTERY_TARGET = 10;

export const AVATAR_FRAMES: AvatarFrameDef[] = [
  {
    id: 'cryo-cyan',
    title: 'Cryo Edge',
    description: 'Icy electric cyan rim.',
    cost: 120,
    ringStyle: 'linear-gradient(135deg, #22D3EE, #3B82F6)',
    glowColor: 'rgba(34, 211, 238, 0.45)',
  },
  {
    id: 'neon-pulse',
    title: 'Electric Pulse',
    description: 'High-voltage blue-violet frame.',
    cost: 150,
    ringStyle: 'linear-gradient(135deg, #3B82F6, #A855F7)',
    glowColor: 'rgba(59, 130, 246, 0.5)',
  },
  {
    id: 'quantum-violet',
    title: 'Quantum Halo',
    description: 'Deep magenta and ultraviolet sheen.',
    cost: 200,
    ringStyle: 'linear-gradient(135deg, #A855F7, #EC4899)',
    glowColor: 'rgba(168, 85, 247, 0.5)',
  },
  {
    id: 'emerald-prism',
    title: 'Emerald Crest',
    description: 'Sharp jade precision ring.',
    cost: 240,
    ringStyle: 'linear-gradient(135deg, #10B981, #22D3EE)',
    glowColor: 'rgba(16, 185, 129, 0.45)',
  },
  {
    id: 'solar-gold',
    title: 'Solar Crown',
    description: 'Championship molten gold trim.',
    cost: 320,
    ringStyle: 'linear-gradient(135deg, #FDE047, #F5B731, #F97316)',
    glowColor: 'rgba(245, 183, 49, 0.55)',
  },
  {
    id: 'nova-inferno',
    title: 'Nova Flare',
    description: 'Cosmic rose, gold, and cyan aura.',
    cost: 400,
    ringStyle: 'linear-gradient(135deg, #F43F5E, #F5B731, #22D3EE)',
    glowColor: 'rgba(244, 63, 94, 0.5)',
  },
];

export const CATEGORY_MASTERY_FRAMES: AvatarFrameDef[] = [
  {
    id: 'holo-general-knowledge',
    categoryId: 'general-knowledge',
    categoryName: 'General Knowledge',
    title: 'Holo Omniscient',
    titleRo: 'Holo Omniscient',
    description: 'Win 10+ General Knowledge matches.',
    cost: 0,
    requiredWins: CATEGORY_MASTERY_TARGET,
    isHolographic: true,
    ringStyle: 'linear-gradient(125deg, #3B82F6, #22D3EE, #F5B731, #A855F7, #3B82F6)',
    glowColor: 'rgba(59, 130, 246, 0.65)',
  },
  {
    id: 'holo-geography',
    categoryId: 'geography',
    categoryName: 'Geography',
    title: 'Holo Cartographer',
    titleRo: 'Holo Cartograf',
    description: 'Win 10+ Geography matches.',
    cost: 0,
    requiredWins: CATEGORY_MASTERY_TARGET,
    isHolographic: true,
    ringStyle: 'linear-gradient(125deg, #22D3EE, #10B981, #38BDF8, #FDE047, #22D3EE)',
    glowColor: 'rgba(34, 211, 238, 0.65)',
  },
  {
    id: 'holo-history',
    categoryId: 'history',
    categoryName: 'History',
    title: 'Holo Archivist',
    titleRo: 'Holo Arhivist',
    description: 'Win 10+ History matches.',
    cost: 0,
    requiredWins: CATEGORY_MASTERY_TARGET,
    isHolographic: true,
    ringStyle: 'linear-gradient(125deg, #F5B731, #FDE047, #F97316, #F472B6, #F5B731)',
    glowColor: 'rgba(245, 183, 49, 0.65)',
  },
  {
    id: 'holo-science',
    categoryId: 'science',
    categoryName: 'Science',
    title: 'Holo Quantum',
    titleRo: 'Holo Cuantic',
    description: 'Win 10+ Science matches.',
    cost: 0,
    requiredWins: CATEGORY_MASTERY_TARGET,
    isHolographic: true,
    ringStyle: 'linear-gradient(125deg, #38BDF8, #818CF8, #22D3EE, #34D399, #38BDF8)',
    glowColor: 'rgba(56, 189, 248, 0.65)',
  },
  {
    id: 'holo-technology',
    categoryId: 'technology',
    categoryName: 'Technology',
    title: 'Holo Cybercore',
    titleRo: 'Holo Ciber',
    description: 'Win 10+ Technology matches.',
    cost: 0,
    requiredWins: CATEGORY_MASTERY_TARGET,
    isHolographic: true,
    ringStyle: 'linear-gradient(125deg, #6366F1, #22D3EE, #D946EF, #3B82F6, #6366F1)',
    glowColor: 'rgba(99, 102, 241, 0.68)',
  },
  {
    id: 'holo-movies-and-tv',
    categoryId: 'movies-and-tv',
    categoryName: 'Movies and TV',
    title: 'Holo Premiere',
    titleRo: 'Holo Premieră',
    description: 'Win 10+ Movies and TV matches.',
    cost: 0,
    requiredWins: CATEGORY_MASTERY_TARGET,
    isHolographic: true,
    ringStyle: 'linear-gradient(125deg, #D946EF, #F5B731, #EC4899, #22D3EE, #D946EF)',
    glowColor: 'rgba(217, 70, 239, 0.68)',
  },
  {
    id: 'holo-music',
    categoryId: 'music',
    categoryName: 'Music',
    title: 'Holo Maestro',
    titleRo: 'Holo Maestru',
    description: 'Win 10+ Music matches.',
    cost: 0,
    requiredWins: CATEGORY_MASTERY_TARGET,
    isHolographic: true,
    ringStyle: 'linear-gradient(125deg, #EC4899, #A855F7, #22D3EE, #FDE047, #EC4899)',
    glowColor: 'rgba(236, 72, 153, 0.68)',
  },
  {
    id: 'holo-sports',
    categoryId: 'sports',
    categoryName: 'Sports',
    title: 'Holo Apex',
    titleRo: 'Holo Campion',
    description: 'Win 10+ Sports matches.',
    cost: 0,
    requiredWins: CATEGORY_MASTERY_TARGET,
    isHolographic: true,
    ringStyle: 'linear-gradient(125deg, #10B981, #FDE047, #22D3EE, #34D399, #10B981)',
    glowColor: 'rgba(16, 185, 129, 0.65)',
  },
  {
    id: 'holo-gaming',
    categoryId: 'gaming',
    categoryName: 'Gaming',
    title: 'Holo Vanguard',
    titleRo: 'Holo Avangardă',
    description: 'Win 10+ Gaming matches.',
    cost: 0,
    requiredWins: CATEGORY_MASTERY_TARGET,
    isHolographic: true,
    ringStyle: 'linear-gradient(125deg, #8B5CF6, #22D3EE, #F43F5E, #A855F7, #8B5CF6)',
    glowColor: 'rgba(139, 92, 246, 0.68)',
  },
  {
    id: 'holo-literature',
    categoryId: 'literature',
    categoryName: 'Literature',
    title: 'Holo Laureate',
    titleRo: 'Holo Laureat',
    description: 'Win 10+ Literature matches.',
    cost: 0,
    requiredWins: CATEGORY_MASTERY_TARGET,
    isHolographic: true,
    ringStyle: 'linear-gradient(125deg, #F97316, #FDE047, #EC4899, #FB923C, #F97316)',
    glowColor: 'rgba(249, 115, 22, 0.65)',
  },
  {
    id: 'holo-art-and-culture',
    categoryId: 'art-and-culture',
    categoryName: 'Art and Culture',
    title: 'Holo Curator',
    titleRo: 'Holo Curator',
    description: 'Win 10+ Art and Culture matches.',
    cost: 0,
    requiredWins: CATEGORY_MASTERY_TARGET,
    isHolographic: true,
    ringStyle: 'linear-gradient(125deg, #E879F9, #22D3EE, #F5B731, #818CF8, #E879F9)',
    glowColor: 'rgba(232, 121, 249, 0.68)',
  },
  {
    id: 'holo-nature',
    categoryId: 'nature',
    categoryName: 'Nature',
    title: 'Holo Wildcraft',
    titleRo: 'Holo Natură',
    description: 'Win 10+ Nature matches.',
    cost: 0,
    requiredWins: CATEGORY_MASTERY_TARGET,
    isHolographic: true,
    ringStyle: 'linear-gradient(125deg, #34D399, #A3E635, #22D3EE, #10B981, #34D399)',
    glowColor: 'rgba(52, 211, 153, 0.65)',
  },
];

export function getMasteryFrameForCategory(categoryIdOrName: string): AvatarFrameDef | undefined {
  const key = toCategoryKey(categoryIdOrName);
  return CATEGORY_MASTERY_FRAMES.find((f) => f.categoryId === key);
}

export function getAvatarFrameDef(frameId?: string): AvatarFrameDef | null {
  if (!frameId || frameId === 'none') return null;
  return (
    AVATAR_FRAMES.find((f) => f.id === frameId) ||
    CATEGORY_MASTERY_FRAMES.find((f) => f.id === frameId) ||
    null
  );
}

export interface ShopBadgeDef {
  id: string;
  title: string;
  description: string;
  cost: number;
  accent: string;
}

export const SHOP_BADGES: ShopBadgeDef[] = [
  { id: 'shop-tactician', title: 'Trivia Tactician', description: 'Sharp strategist of the live arena.', cost: 150, accent: '#22D3EE' },
  { id: 'shop-high-roller', title: 'High Roller', description: 'Collected and spent Q-Coins in style.', cost: 250, accent: '#F5B731' },
  { id: 'shop-grand-scholar', title: 'Grand Scholar', description: 'Dedicated seeker across all 12 categories.', cost: 300, accent: '#A855F7' },
  { id: 'shop-clutch-legend', title: 'Clutch Legend', description: 'Ice-cold prestige mark for fierce contenders.', cost: 450, accent: '#F43F5E' },
];

export type LifelineId = 'fiftyFifty' | 'extraTime';

export interface LifelineDef {
  id: LifelineId;
  title: string;
  shortLabel: string;
  description: string;
  unitCost: number;
  bundleCost: number;
  bundleQty: number;
  accent: string;
}

export const LIFELINE_ITEMS: LifelineDef[] = [
  {
    id: 'fiftyFifty',
    title: '50/50 Split',
    shortLabel: '50/50',
    description: 'Eliminates 2 incorrect answer choices for you on the current question (max 1 per match).',
    unitCost: 45,
    bundleCost: 115,
    bundleQty: 3,
    accent: '#22D3EE',
  },
  {
    id: 'extraTime',
    title: 'Time Freeze +5s',
    shortLabel: '+5s Time',
    description: 'Adds 5 extra seconds to the active question timer (max 1 per match).',
    unitCost: 35,
    bundleCost: 90,
    bundleQty: 3,
    accent: '#A855F7',
  },
];

export const TOURNAMENT_REWARDS = {
  champion: { xp: 350, qCoins: 180 },
  runnerUp: { xp: 200, qCoins: 100 },
  participant: { xp: 100, qCoins: 40 },
} as const;

export const EXPANSION_MODULES = [
  {
    id: 'daily-challenge',
    title: 'Daily Challenge',
    subtitle: '10 curated questions refreshed every 24 hours with a global streak.',
    releasePhase: 'Season 1',
    accent: '#22D3EE',
  },
  {
    id: 'tournaments',
    title: 'Private Tournaments',
    subtitle: 'Multi-round bracket competitions for communities and teams.',
    releasePhase: 'Season 1',
    accent: '#A855F7',
  },
  {
    id: 'global-cups',
    title: 'Global Championships',
    subtitle: 'Scheduled live arena events with gold tier prize pools.',
    releasePhase: 'Season 2',
    accent: '#F5B731',
  },
  {
    id: 'custom-packs',
    title: 'Custom Trivia Packs',
    subtitle: 'Build and share themed decks for classrooms, parties, and streams.',
    releasePhase: 'Season 2',
    accent: '#3B82F6',
  },
] as const;

export function normalizeQuestionText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface DailyCheckInReward {
  day: number;
  xp: number;
  qCoins: number;
  isJackpot?: boolean;
}

export const DAILY_CHECK_IN_REWARDS: DailyCheckInReward[] = [
  { day: 1, xp: 50, qCoins: 25 },
  { day: 2, xp: 75, qCoins: 40 },
  { day: 3, xp: 100, qCoins: 60 },
  { day: 4, xp: 125, qCoins: 80 },
  { day: 5, xp: 150, qCoins: 100 },
  { day: 6, xp: 200, qCoins: 140 },
  { day: 7, xp: 350, qCoins: 250, isJackpot: true },
];

export function getUtcDateKey(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function getYesterdayUtcDateKey(now: Date = new Date()): string {
  const prev = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 1));
  return getUtcDateKey(prev);
}

export function getDailyCheckInStatus(
  lastCheckInDate?: string,
  storedStreak?: number,
  now: Date = new Date()
): {
  canClaim: boolean;
  todayKey: string;
  effectiveStreak: number;
  nextStreak: number;
  cycleDayIndex: number; // 1..7 to highlight as current/next reward day
  reward: DailyCheckInReward;
  msUntilNextReset: number;
} {
  const todayKey = getUtcDateKey(now);
  const yesterdayKey = getYesterdayUtcDateKey(now);
  const safeStreak = Math.max(0, Math.floor(storedStreak || 0));
  const last = (lastCheckInDate || '').trim();

  const claimedToday = last === todayKey;
  const continuedFromYesterday = last === yesterdayKey;

  const effectiveStreak = claimedToday
    ? Math.max(1, safeStreak)
    : continuedFromYesterday
    ? safeStreak
    : 0;

  const nextStreak = claimedToday ? effectiveStreak : effectiveStreak + 1;
  const cycleDayIndex = ((nextStreak - 1) % 7) + 1;
  const reward = DAILY_CHECK_IN_REWARDS[cycleDayIndex - 1];

  const nextMidnightUtc = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate() + 1,
    0,
    0,
    0,
    0
  );
  const msUntilNextReset = Math.max(0, nextMidnightUtc - now.getTime());

  return {
    canClaim: !claimedToday,
    todayKey,
    effectiveStreak,
    nextStreak,
    cycleDayIndex,
    reward,
    msUntilNextReset,
  };
}

export function formatCountdownMs(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function calculateLevelFromXp(xp: number): { level: number; currentLevelXp: number; nextLevelXp: number } {
  const safeXp = Math.max(0, Math.floor(xp));
  const level = Math.floor(safeXp / 500) + 1;
  const currentLevelXp = safeXp % 500;
  return { level, currentLevelXp, nextLevelXp: 500 };
}

export interface DailyQuestDef {
  id: string;
  title: string;
  description: string;
  target: number;
  xp: number;
  qCoins: number;
  accent: string;
  metric: 'matchesPlayed' | 'highAccuracyMatches' | 'correctAnswers' | 'matchesWon' | 'categoriesPlayed';
}

export const DAILY_QUESTS: DailyQuestDef[] = [
  {
    id: 'daily-play-3',
    title: 'Arena Warmup',
    description: 'Play 3 matches across any mode today.',
    target: 3,
    xp: 120,
    qCoins: 60,
    accent: '#3B82F6',
    metric: 'matchesPlayed',
  },
  {
    id: 'daily-accuracy-80',
    title: 'Sharpshooter',
    description: 'Finish a match with 80% or higher accuracy.',
    target: 1,
    xp: 140,
    qCoins: 75,
    accent: '#22D3EE',
    metric: 'highAccuracyMatches',
  },
  {
    id: 'daily-correct-15',
    title: 'Knowledge Sprint',
    description: 'Answer 15 questions correctly today.',
    target: 15,
    xp: 130,
    qCoins: 65,
    accent: '#A855F7',
    metric: 'correctAnswers',
  },
  {
    id: 'daily-win-1',
    title: 'Daily Victor',
    description: 'Win 1 match (or score 7+ correct in Solo).',
    target: 1,
    xp: 150,
    qCoins: 80,
    accent: '#F5B731',
    metric: 'matchesWon',
  },
  {
    id: 'daily-categories-2',
    title: 'Well-Rounded',
    description: 'Play questions from 2 different categories today.',
    target: 2,
    xp: 110,
    qCoins: 55,
    accent: '#10B981',
    metric: 'categoriesPlayed',
  },
];

export interface AchievementChecklistDef {
  id: string;
  title: string;
  description: string;
  target: number;
  xp: number;
  qCoins: number;
  accent: string;
  metric:
    | 'gamesPlayed'
    | 'victories'
    | 'bestStreak'
    | 'totalPoints'
    | 'correctAnswers'
    | 'longestCheckInStreak'
    | 'tournamentWins';
}

export const ACHIEVEMENT_CHECKLIST: AchievementChecklistDef[] = [
  {
    id: 'ach-first-match',
    title: 'First Step',
    description: 'Complete your first trivia match.',
    target: 1,
    xp: 75,
    qCoins: 40,
    accent: '#22D3EE',
    metric: 'gamesPlayed',
  },
  {
    id: 'ach-first-win',
    title: 'First Victory',
    description: 'Win your first solo or multiplayer match.',
    target: 1,
    xp: 100,
    qCoins: 50,
    accent: '#F5B731',
    metric: 'victories',
  },
  {
    id: 'ach-streak-5',
    title: 'Hot Streak',
    description: 'Answer 5 questions in a row correctly.',
    target: 5,
    xp: 125,
    qCoins: 65,
    accent: '#D946EF',
    metric: 'bestStreak',
  },
  {
    id: 'ach-matches-10',
    title: 'Arena Regular',
    description: 'Complete 10 total matches.',
    target: 10,
    xp: 180,
    qCoins: 95,
    accent: '#A855F7',
    metric: 'gamesPlayed',
  },
  {
    id: 'ach-points-5k',
    title: 'Point Collector',
    description: 'Accumulate 5,000 lifetime points.',
    target: 5000,
    xp: 200,
    qCoins: 110,
    accent: '#F5B731',
    metric: 'totalPoints',
  },
  {
    id: 'ach-correct-100',
    title: 'Trivia Scholar',
    description: 'Answer 100 total questions correctly.',
    target: 100,
    xp: 220,
    qCoins: 120,
    accent: '#3B82F6',
    metric: 'correctAnswers',
  },
  {
    id: 'ach-checkin-7',
    title: 'Dedicated Contender',
    description: 'Reach a 7-day daily check-in streak.',
    target: 7,
    xp: 250,
    qCoins: 150,
    accent: '#10B981',
    metric: 'longestCheckInStreak',
  },
  {
    id: 'ach-tourney-win',
    title: 'Bracket Champion',
    description: 'Win a knockout tournament Grand Final.',
    target: 1,
    xp: 300,
    qCoins: 180,
    accent: '#F5B731',
    metric: 'tournamentWins',
  },
];

export function createEmptyDailyQuestState(dateKey: string = getUtcDateKey()): DailyQuestState {
  return {
    dateKey,
    matchesPlayed: 0,
    matchesWon: 0,
    correctAnswers: 0,
    highAccuracyMatches: 0,
    categoriesPlayed: [],
    claimedIds: [],
  };
}

export function getEffectiveDailyQuestState(
  stored?: DailyQuestState,
  now: Date = new Date()
): DailyQuestState {
  const todayKey = getUtcDateKey(now);
  if (!stored || stored.dateKey !== todayKey) {
    return createEmptyDailyQuestState(todayKey);
  }
  return {
    dateKey: todayKey,
    matchesPlayed: Math.max(0, Math.floor(stored.matchesPlayed || 0)),
    matchesWon: Math.max(0, Math.floor(stored.matchesWon || 0)),
    correctAnswers: Math.max(0, Math.floor(stored.correctAnswers || 0)),
    highAccuracyMatches: Math.max(0, Math.floor(stored.highAccuracyMatches || 0)),
    categoriesPlayed: Array.isArray(stored.categoriesPlayed)
      ? stored.categoriesPlayed.filter((c): c is string => typeof c === 'string').slice(0, 12)
      : [],
    claimedIds: Array.isArray(stored.claimedIds)
      ? stored.claimedIds.filter((c): c is string => typeof c === 'string').slice(0, 10)
      : [],
  };
}

export function getDailyQuestProgress(
  def: DailyQuestDef,
  state: DailyQuestState
): { current: number; target: number; completed: boolean; claimed: boolean } {
  const raw =
    def.metric === 'categoriesPlayed'
      ? state.categoriesPlayed.length
      : state[def.metric] || 0;
  const current = Math.min(def.target, Math.max(0, raw));
  const claimed = state.claimedIds.includes(def.id);
  return { current, target: def.target, completed: raw >= def.target, claimed };
}

export function getAchievementChecklistProgress(
  def: AchievementChecklistDef,
  profile: UserPublicProfile
): { current: number; target: number; completed: boolean; claimed: boolean } {
  const raw =
    def.metric === 'gamesPlayed'
      ? profile.gamesPlayed || 0
      : def.metric === 'victories'
      ? profile.victories || 0
      : def.metric === 'bestStreak'
      ? profile.bestStreak || 0
      : def.metric === 'totalPoints'
      ? profile.totalPoints || 0
      : def.metric === 'correctAnswers'
      ? profile.correctAnswers || 0
      : def.metric === 'longestCheckInStreak'
      ? Math.max(profile.longestCheckInStreak || 0, profile.checkInStreak || 0)
      : profile.tournamentWins || 0;
  const current = Math.min(def.target, Math.max(0, Math.floor(raw)));
  const claimed = Boolean(profile.claimedAchievements?.includes(def.id));
  return { current, target: def.target, completed: raw >= def.target, claimed };
}

export function getClaimableRewardCount(
  profile: UserPublicProfile | null,
  now: Date = new Date()
): number {
  if (!profile) return 0;
  const dState = getEffectiveDailyQuestState(profile.dailyQuestState, now);
  let count = 0;
  for (const q of DAILY_QUESTS) {
    const p = getDailyQuestProgress(q, dState);
    if (p.completed && !p.claimed) count += 1;
  }
  for (const a of ACHIEVEMENT_CHECKLIST) {
    const p = getAchievementChecklistProgress(a, profile);
    if (p.completed && !p.claimed) count += 1;
  }
  return count;
}

export type SpinPrizeType = 'qCoins' | 'xp' | 'frame';

export interface SpinPrizeDef {
  id: string;
  label: string;
  shortLabel: string;
  type: SpinPrizeType;
  amount: number;
  frameId?: string;
  fallbackCoins?: number;
  rarity: 'common' | 'uncommon' | 'rare' | 'legendary';
  weight: number;
  color: string;
}

export const DAILY_SPIN_PRIZES: SpinPrizeDef[] = [
  {
    id: 'spin-coins-30',
    label: '30 Q-Coins',
    shortLabel: '30 Q',
    type: 'qCoins',
    amount: 30,
    rarity: 'common',
    weight: 22,
    color: '#2563EB',
  },
  {
    id: 'spin-xp-75',
    label: '+75 XP Boost',
    shortLabel: '+75 XP',
    type: 'xp',
    amount: 75,
    rarity: 'common',
    weight: 20,
    color: '#0891B2',
  },
  {
    id: 'spin-coins-60',
    label: '60 Q-Coins',
    shortLabel: '60 Q',
    type: 'qCoins',
    amount: 60,
    rarity: 'uncommon',
    weight: 16,
    color: '#4F46E5',
  },
  {
    id: 'spin-xp-150',
    label: '+150 XP Boost',
    shortLabel: '+150 XP',
    type: 'xp',
    amount: 150,
    rarity: 'uncommon',
    weight: 13,
    color: '#7C3AED',
  },
  {
    id: 'spin-coins-120',
    label: '120 Q-Coins',
    shortLabel: '120 Q',
    type: 'qCoins',
    amount: 120,
    rarity: 'rare',
    weight: 10,
    color: '#D97706',
  },
  {
    id: 'spin-frame-cryo',
    label: 'Cryo Edge Frame',
    shortLabel: 'Cryo Rim',
    type: 'frame',
    amount: 0,
    frameId: 'cryo-cyan',
    fallbackCoins: 100,
    rarity: 'rare',
    weight: 8,
    color: '#0284C7',
  },
  {
    id: 'spin-jackpot-200',
    label: '200 Q-Coins Jackpot',
    shortLabel: '200 Q',
    type: 'qCoins',
    amount: 200,
    rarity: 'legendary',
    weight: 6,
    color: '#C026D3',
  },
  {
    id: 'spin-frame-solar',
    label: 'Solar Crown Frame',
    shortLabel: 'Solar Rim',
    type: 'frame',
    amount: 0,
    frameId: 'solar-gold',
    fallbackCoins: 180,
    rarity: 'legendary',
    weight: 5,
    color: '#CA8A04',
  },
];

export function rollDailySpinPrize(rand: number = Math.random()): {
  prize: SpinPrizeDef;
  index: number;
} {
  const totalWeight = DAILY_SPIN_PRIZES.reduce((sum, p) => sum + p.weight, 0);
  let target = Math.max(0, Math.min(0.999999, rand)) * totalWeight;
  for (let i = 0; i < DAILY_SPIN_PRIZES.length; i++) {
    target -= DAILY_SPIN_PRIZES[i].weight;
    if (target <= 0) {
      return { prize: DAILY_SPIN_PRIZES[i], index: i };
    }
  }
  return { prize: DAILY_SPIN_PRIZES[0], index: 0 };
}

export function getDailySpinStatus(
  lastSpinDate?: string,
  now: Date = new Date()
): { canSpin: boolean; todayKey: string; msUntilNextReset: number } {
  const todayKey = getUtcDateKey(now);
  const canSpin = (lastSpinDate || '').trim() !== todayKey;
  const nextMidnightUtc = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate() + 1,
    0,
    0,
    0,
    0
  );
  return {
    canSpin,
    todayKey,
    msUntilNextReset: Math.max(0, nextMidnightUtc - now.getTime()),
  };
}

export function formatResponseTime(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return '—';
  return `${(ms / 1000).toFixed(2)}s`;
}
