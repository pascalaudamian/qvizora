import { normalizeQuestionText } from './constants';
import type {
  AppLanguage,
  DifficultyLevel,
  LeagueId,
  PremiumThemeId,
  QuestionDuplicateCluster,
  QuestionIntegrityIssue,
  TriviaQuestion,
  UserPublicProfile,
} from './types';

// ---------- Competitive Leagues & Seasonal Rankings ----------
export const DEFAULT_MMR = 1000;
export const RANKED_QUEUE_TIMEOUT_MS = 18000;
export const RANKED_FORCE_START_MS = 6000;

export interface LeagueDivisionDef {
  id: LeagueId;
  name: string;
  minMmr: number;
  maxMmr: number | null;
  color: string;
  glow: string;
  bgTint: string;
  seasonRewardXp: number;
  seasonRewardCoins: number;
  badgeId: string;
  description: string;
}

export const LEAGUE_DIVISIONS: LeagueDivisionDef[] = [
  {
    id: 'bronze',
    name: 'Bronze',
    minMmr: 0,
    maxMmr: 999,
    color: '#CD7F32',
    glow: 'rgba(205, 127, 50, 0.35)',
    bgTint: 'rgba(205, 127, 50, 0.14)',
    seasonRewardXp: 150,
    seasonRewardCoins: 75,
    badgeId: 'league-bronze',
    description: 'Starting proving grounds for ranked challengers.',
  },
  {
    id: 'silver',
    name: 'Silver',
    minMmr: 1000,
    maxMmr: 1299,
    color: '#CBD5E1',
    glow: 'rgba(203, 213, 225, 0.35)',
    bgTint: 'rgba(148, 163, 184, 0.14)',
    seasonRewardXp: 250,
    seasonRewardCoins: 130,
    badgeId: 'league-silver',
    description: 'Consistent accuracy and sharp timing under pressure.',
  },
  {
    id: 'gold',
    name: 'Gold',
    minMmr: 1300,
    maxMmr: 1599,
    color: '#F5B731',
    glow: 'rgba(245, 183, 49, 0.42)',
    bgTint: 'rgba(245, 183, 49, 0.15)',
    seasonRewardXp: 400,
    seasonRewardCoins: 220,
    badgeId: 'league-gold',
    description: 'Veteran competitors dominating multi-category duels.',
  },
  {
    id: 'diamond',
    name: 'Diamond',
    minMmr: 1600,
    maxMmr: 1899,
    color: '#22D3EE',
    glow: 'rgba(34, 211, 238, 0.45)',
    bgTint: 'rgba(34, 211, 238, 0.15)',
    seasonRewardXp: 650,
    seasonRewardCoins: 360,
    badgeId: 'league-diamond',
    description: 'Top-tier strategists with blazing reaction speeds.',
  },
  {
    id: 'elite',
    name: 'Elite',
    minMmr: 1900,
    maxMmr: null,
    color: '#D946EF',
    glow: 'rgba(217, 70, 239, 0.5)',
    bgTint: 'rgba(168, 85, 247, 0.18)',
    seasonRewardXp: 1000,
    seasonRewardCoins: 600,
    badgeId: 'league-elite',
    description: 'Apex global trivia masters competing for Season Champion.',
  },
];

export function getLeagueForMmr(mmr: number): LeagueDivisionDef {
  const safe = Math.max(0, Math.round(mmr || 0));
  for (let i = LEAGUE_DIVISIONS.length - 1; i >= 0; i--) {
    if (safe >= LEAGUE_DIVISIONS[i].minMmr) {
      return LEAGUE_DIVISIONS[i];
    }
  }
  return LEAGUE_DIVISIONS[0];
}

export function getLeagueDef(id?: LeagueId): LeagueDivisionDef {
  return LEAGUE_DIVISIONS.find((d) => d.id === id) || LEAGUE_DIVISIONS[1];
}

export function getCurrentSeasonKey(now: Date = new Date()): string {
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function getSeasonDisplayName(seasonKey: string = getCurrentSeasonKey()): string {
  const [y, m] = seasonKey.split('-');
  const monthNames = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];
  const mIdx = Math.max(0, Math.min(11, Number(m) - 1));
  return `Season ${monthNames[mIdx]} ${y}`;
}

export function getMsUntilSeasonEnd(now: Date = new Date()): number {
  const nextMonth = Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1, 0, 0, 0, 0);
  return Math.max(0, nextMonth - now.getTime());
}

export interface EloOutcome {
  ratingBefore: number;
  ratingAfter: number;
  delta: number;
  previousLeague: LeagueId;
  nextLeague: LeagueId;
  promoted: boolean;
  demoted: boolean;
}

export function calculateRankedEloDelta(params: {
  playerRating: number;
  opponentRating: number;
  actualScore: number; // 1 = win, 0.5 = draw, 0 = loss
  rankedMatchesPlayed?: number;
  isBotFallback?: boolean;
}): EloOutcome {
  const ratingBefore = Math.max(0, Math.min(5000, Math.round(params.playerRating || DEFAULT_MMR)));
  const oppRating = Math.max(0, Math.min(5000, Math.round(params.opponentRating || DEFAULT_MMR)));
  const matches = Math.max(0, params.rankedMatchesPlayed || 0);

  let kFactor = matches < 15 ? 32 : ratingBefore >= 1900 ? 16 : 24;
  if (params.isBotFallback) {
    kFactor = Math.round(kFactor * 0.45);
  }

  const expected = 1 / (1 + Math.pow(10, (oppRating - ratingBefore) / 400));
  let delta = Math.round(kFactor * (params.actualScore - expected));

  // Ensure meaningful feedback while keeping strict bounds
  if (params.actualScore === 1 && delta < 4) delta = 4;
  if (params.actualScore === 0 && delta > -4) delta = -4;
  delta = Math.max(-48, Math.min(48, delta));

  const ratingAfter = Math.max(0, Math.min(5000, ratingBefore + delta));
  const prevDef = getLeagueForMmr(ratingBefore);
  const nextDef = getLeagueForMmr(ratingAfter);
  const prevIdx = LEAGUE_DIVISIONS.findIndex((d) => d.id === prevDef.id);
  const nextIdx = LEAGUE_DIVISIONS.findIndex((d) => d.id === nextDef.id);

  return {
    ratingBefore,
    ratingAfter,
    delta,
    previousLeague: prevDef.id,
    nextLeague: nextDef.id,
    promoted: nextIdx > prevIdx,
    demoted: nextIdx < prevIdx,
  };
}

export function getPromotionProgress(mmr: number): {
  current: LeagueDivisionDef;
  next: LeagueDivisionDef | null;
  progressPct: number;
  mmrNeeded: number;
  inDemotionZone: boolean;
} {
  const safe = Math.max(0, Math.round(mmr || DEFAULT_MMR));
  const current = getLeagueForMmr(safe);
  const idx = LEAGUE_DIVISIONS.findIndex((d) => d.id === current.id);
  const next = idx < LEAGUE_DIVISIONS.length - 1 ? LEAGUE_DIVISIONS[idx + 1] : null;
  const inDemotionZone = current.id !== 'bronze' && safe - current.minMmr <= 40;

  if (!next || current.maxMmr === null) {
    return { current, next: null, progressPct: 100, mmrNeeded: 0, inDemotionZone };
  }
  const span = Math.max(1, next.minMmr - current.minMmr);
  const progressPct = Math.max(0, Math.min(100, Math.round(((safe - current.minMmr) / span) * 100)));
  return {
    current,
    next,
    progressPct,
    mmrNeeded: Math.max(0, next.minMmr - safe),
    inDemotionZone,
  };
}

// ---------- Premium Membership (Strictly Non-Pay-To-Win) ----------
export interface PremiumThemeDef {
  id: PremiumThemeId;
  name: string;
  description: string;
  previewGradient: string;
  isPremium: boolean;
  vars: Record<string, string>;
}

export const PREMIUM_THEMES: PremiumThemeDef[] = [
  {
    id: 'default',
    name: 'QVIZORA Electric',
    description: 'Signature deep navy, electric blue, and violet arena palette.',
    previewGradient: 'linear-gradient(135deg, #050814, #2563EB, #A855F7)',
    isPremium: false,
    vars: {
      '--bg-void': '#050814',
      '--accent-blue': '#3b82f6',
      '--accent-cyan': '#22d3ee',
      '--accent-purple': '#a855f7',
      '--accent-gold': '#f5b731',
    },
  },
  {
    id: 'midnight-obsidian',
    name: 'Midnight Obsidian',
    description: 'Stealth matte graphite accented with razor-sharp gold.',
    previewGradient: 'linear-gradient(135deg, #07080B, #27272A, #F5B731)',
    isPremium: true,
    vars: {
      '--bg-void': '#07080B',
      '--accent-blue': '#f5b731',
      '--accent-cyan': '#fde047',
      '--accent-purple': '#a1a1aa',
      '--accent-gold': '#fbbf24',
    },
  },
  {
    id: 'emerald-cyber',
    name: 'Emerald Matrix',
    description: 'High-contrast jade and seafoam precision console theme.',
    previewGradient: 'linear-gradient(135deg, #03110E, #059669, #22D3EE)',
    isPremium: true,
    vars: {
      '--bg-void': '#03110E',
      '--accent-blue': '#10b981',
      '--accent-cyan': '#2dd4bf',
      '--accent-purple': '#06b6d4',
      '--accent-gold': '#fbbf24',
    },
  },
  {
    id: 'royal-amethyst',
    name: 'Royal Amethyst',
    description: 'Luxurious ultraviolet twilight with rose-magenta accents.',
    previewGradient: 'linear-gradient(135deg, #0D0519, #7C3AED, #EC4899)',
    isPremium: true,
    vars: {
      '--bg-void': '#0D0519',
      '--accent-blue': '#8b5cf6',
      '--accent-cyan': '#f472b6',
      '--accent-purple': '#c026d3',
      '--accent-gold': '#f5b731',
    },
  },
  {
    id: 'solar-eclipse',
    name: 'Solar Eclipse',
    description: 'Warm ember dusk glowing with molten amber horizons.',
    previewGradient: 'linear-gradient(135deg, #130806, #EA580C, #F5B731)',
    isPremium: true,
    vars: {
      '--bg-void': '#130806',
      '--accent-blue': '#f97316',
      '--accent-cyan': '#fbbf24',
      '--accent-purple': '#ef4444',
      '--accent-gold': '#fde047',
    },
  },
];

export const PREMIUM_ACHIEVEMENTS = [
  {
    id: 'prem-patron',
    title: 'Arena Patron',
    description: 'Support QVIZORA Premium (cosmetic prestige mark).',
    accent: '#F5B731',
  },
  {
    id: 'prem-analyst',
    title: 'Deep Analyst',
    description: 'Play 25 matches and review your advanced category telemetry.',
    accent: '#22D3EE',
  },
  {
    id: 'prem-customizer',
    title: 'Style Architect',
    description: 'Equip an exclusive theme and avatar frame.',
    accent: '#D946EF',
  },
  {
    id: 'prem-polyglot',
    title: 'Bilingual Challenger',
    description: 'Master trivia in English and Romanian.',
    accent: '#10B981',
  },
] as const;

export const PREMIUM_PERKS = [
  {
    title: 'Exclusive Arena Themes',
    detail: '4 custom cosmetic palettes including Midnight Obsidian and Emerald Matrix.',
  },
  {
    title: 'Advanced Performance Analytics',
    detail: 'Category accuracy heatmaps, difficulty curves, speed tiers, and weak-spot drills.',
  },
  {
    title: 'Premium Profile Cosmetics',
    detail: 'Exclusive Premium badge emblem and prestige achievements.',
  },
  {
    title: 'Strict Fair-Play Guarantee',
    detail: 'Zero competitive advantage — no extra lifelines, no bonus points, no faster queue bias.',
  },
] as const;

// ---------- Question Intelligence Utilities ----------
function buildTrigrams(normalized: string): Set<string> {
  const padded = `  ${normalized}  `;
  const grams = new Set<string>();
  for (let i = 0; i <= padded.length - 3; i++) {
    grams.add(padded.slice(i, i + 3));
  }
  return grams;
}

export function computeQuestionSimilarity(a: string, b: string): number {
  const normA = normalizeQuestionText(a);
  const normB = normalizeQuestionText(b);
  if (!normA || !normB) return 0;
  if (normA === normB) return 1;

  const tokA = new Set(normA.split(' ').filter((w) => w.length > 2));
  const tokB = new Set(normB.split(' ').filter((w) => w.length > 2));
  let tokOverlap = 0;
  for (const t of tokA) {
    if (tokB.has(t)) tokOverlap += 1;
  }
  const tokUnion = new Set([...tokA, ...tokB]).size || 1;
  const jaccard = tokOverlap / tokUnion;

  const triA = buildTrigrams(normA);
  const triB = buildTrigrams(normB);
  let triOverlap = 0;
  for (const g of triA) {
    if (triB.has(g)) triOverlap += 1;
  }
  const triUnion = new Set([...triA, ...triB]).size || 1;
  const trigram = triOverlap / triUnion;

  return Math.round(Math.max(jaccard, trigram * 0.95) * 100) / 100;
}

export function validateQuestionIntegrity(q: TriviaQuestion): QuestionIntegrityIssue | null {
  const issues: string[] = [];
  if (!q.text || q.text.trim().length < 10) {
    issues.push('Question prompt is too short (<10 chars).');
  }
  if (!Array.isArray(q.options) || q.options.length !== 4) {
    issues.push('Must contain exactly 4 options.');
  } else {
    const cleaned = q.options.map((o) => normalizeQuestionText(o));
    if (cleaned.some((o) => o.length === 0)) {
      issues.push('One or more answer options are blank.');
    }
    if (new Set(cleaned).size < 4) {
      issues.push('Duplicate answer options detected.');
    }
    // Check strong answer-length bias where correct answer is >2.2x longer than distractors
    const correctLen = (q.options[q.correctIndex] || '').trim().length;
    const otherLens = q.options
      .filter((_, idx) => idx !== q.correctIndex)
      .map((o) => o.trim().length);
    const avgOther = otherLens.reduce((a, b) => a + b, 0) / Math.max(1, otherLens.length);
    if (avgOther >= 6 && correctLen > avgOther * 2.2) {
      issues.push('Correct answer is noticeably longer than distractors (length cue).');
    }
  }
  if (!Number.isInteger(q.correctIndex) || q.correctIndex < 0 || q.correctIndex > 3) {
    issues.push('Invalid correctIndex (must be 0-3).');
  }
  if (!q.explanation || q.explanation.trim().length < 8) {
    issues.push('Missing or brief explanation.');
  }
  if (issues.length === 0) return null;
  return {
    id: q.id,
    text: q.text,
    language: (q.language || 'en') as AppLanguage,
    issues,
  };
}

export function findDuplicateClusters(
  questions: TriviaQuestion[],
  threshold = 0.68
): QuestionDuplicateCluster[] {
  const clusters: QuestionDuplicateCluster[] = [];
  for (let i = 0; i < questions.length; i++) {
    const a = questions[i];
    const langA = (a.language || 'en') as AppLanguage;
    for (let j = i + 1; j < questions.length; j++) {
      const b = questions[j];
      const langB = (b.language || 'en') as AppLanguage;
      if (langA !== langB) continue;
      const sim = computeQuestionSimilarity(a.text, b.text);
      if (sim >= threshold) {
        clusters.push({
          aId: a.id,
          aText: a.text,
          bId: b.id,
          bText: b.text,
          similarity: sim,
          language: langA,
        });
      }
    }
  }
  clusters.sort((x, y) => y.similarity - x.similarity);
  return clusters.slice(0, 40);
}

export function calibrateQuestionDifficulty(params: {
  currentDifficulty: DifficultyLevel;
  attempts: number;
  correctCount: number;
  avgResponseMs: number;
}): { recommendedDifficulty: DifficultyLevel; note: string; accuracyPct: number } {
  const accuracyPct =
    params.attempts > 0 ? Math.round((params.correctCount / params.attempts) * 100) : 0;

  if (params.attempts < 5) {
    return {
      recommendedDifficulty: params.currentDifficulty,
      note: 'Needs 5+ attempts for calibration',
      accuracyPct,
    };
  }

  let recommended: DifficultyLevel = 'medium';
  if (accuracyPct >= 82) recommended = 'easy';
  else if (accuracyPct >= 60) recommended = 'medium';
  else if (accuracyPct >= 38) recommended = 'hard';
  else recommended = 'expert';

  if (recommended === params.currentDifficulty) {
    return {
      recommendedDifficulty: recommended,
      note: 'Well calibrated',
      accuracyPct,
    };
  }

  return {
    recommendedDifficulty: recommended,
    note: `Suggest shifting ${params.currentDifficulty} → ${recommended}`,
    accuracyPct,
  };
}

export function computePlayerWeakestCategory(
  profile: UserPublicProfile | null
): { categoryKey: string; accuracyPct: number; total: number } | null {
  if (!profile?.categoryStats) return null;
  let worst: { categoryKey: string; accuracyPct: number; total: number } | null = null;
  for (const [key, b] of Object.entries(profile.categoryStats)) {
    if (!b || b.total < 3) continue;
    const acc = Math.round((b.correct / b.total) * 100);
    if (!worst || acc < worst.accuracyPct) {
      worst = { categoryKey: key, accuracyPct: acc, total: b.total };
    }
  }
  return worst;
}
