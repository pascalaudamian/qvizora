import { calibrateQuestionDifficulty } from '../shared/competitive';
import { getUtcDateKey } from '../shared/constants';
import type {
  AppLanguage,
  QuestionTelemetrySummary,
  ServerAnalyticsSnapshot,
  TriviaQuestion,
} from '../shared/types';
import type { AntiCheatGuard } from './antiCheat';
import type { StripeBillingStatus } from './stripeBilling';

const MAX_QUESTION_STATS = 5000;

interface QuestionStatCounter {
  attempts: number;
  correctCount: number;
  totalResponseMs: number;
}

export class AnalyticsStore {
  private readonly startedAt = Date.now();
  private readonly dailyActive = new Map<string, Set<string>>();
  private readonly monthlyActive = new Map<string, Set<string>>();
  private totalMatchesPlayed = 0;
  private rankedMatchesPlayed = 0;
  private totalMatchDurationMs = 0;
  private durationSampleCount = 0;

  private totalQueued = 0;
  private humanMatches = 0;
  private botFallbacks = 0;
  private totalQueueWaitMs = 0;
  private queueMatchCount = 0;

  private readonly questionStats = new Map<string, QuestionStatCounter>();

  recordPlayerActivity(playerId: string, now: Date = new Date()): void {
    if (!playerId || playerId.startsWith('bot_')) return;
    const dayKey = getUtcDateKey(now);
    const monthKey = dayKey.slice(0, 7);

    let daySet = this.dailyActive.get(dayKey);
    if (!daySet) {
      daySet = new Set();
      this.dailyActive.set(dayKey, daySet);
      // Keep last 45 days bounded
      if (this.dailyActive.size > 45) {
        const oldest = this.dailyActive.keys().next().value;
        if (oldest) this.dailyActive.delete(oldest);
      }
    }
    daySet.add(playerId);

    let monthSet = this.monthlyActive.get(monthKey);
    if (!monthSet) {
      monthSet = new Set();
      this.monthlyActive.set(monthKey, monthSet);
      if (this.monthlyActive.size > 14) {
        const oldest = this.monthlyActive.keys().next().value;
        if (oldest) this.monthlyActive.delete(oldest);
      }
    }
    monthSet.add(playerId);
  }

  recordMatchCompleted(params: {
    isRanked: boolean;
    durationMs: number;
    playerIds: string[];
  }): void {
    this.totalMatchesPlayed += 1;
    if (params.isRanked) this.rankedMatchesPlayed += 1;
    if (Number.isFinite(params.durationMs) && params.durationMs > 0 && params.durationMs < 3_600_000) {
      this.totalMatchDurationMs += params.durationMs;
      this.durationSampleCount += 1;
    }
    const now = new Date();
    for (const pid of params.playerIds) {
      this.recordPlayerActivity(pid, now);
    }
  }

  recordQuestionAttempt(questionId: string, isCorrect: boolean, responseMs: number): void {
    const prev = this.questionStats.get(questionId) || {
      attempts: 0,
      correctCount: 0,
      totalResponseMs: 0,
    };
    prev.attempts += 1;
    if (isCorrect) prev.correctCount += 1;
    prev.totalResponseMs += Math.max(0, Math.min(30000, responseMs));
    if (!this.questionStats.has(questionId) && this.questionStats.size >= MAX_QUESTION_STATS) {
      const oldestKey = this.questionStats.keys().next().value;
      if (oldestKey) this.questionStats.delete(oldestKey);
    }
    this.questionStats.set(questionId, prev);
  }

  recordQueueJoin(): void {
    this.totalQueued += 1;
  }

  recordQueueMatched(waitMs: number, isBotFallback: boolean): void {
    this.queueMatchCount += 1;
    this.totalQueueWaitMs += Math.max(0, waitMs);
    if (isBotFallback) this.botFallbacks += 1;
    else this.humanMatches += 1;
  }

  getQuestionTelemetry(pool: TriviaQuestion[]): QuestionTelemetrySummary[] {
    return pool.map((q) => {
      const stats = this.questionStats.get(q.id) || {
        attempts: 0,
        correctCount: 0,
        totalResponseMs: 0,
      };
      const avgResponseMs =
        stats.attempts > 0 ? Math.round(stats.totalResponseMs / stats.attempts) : 0;
      const cal = calibrateQuestionDifficulty({
        currentDifficulty: q.difficulty,
        attempts: stats.attempts,
        correctCount: stats.correctCount,
        avgResponseMs,
      });
      return {
        questionId: q.id,
        text: q.text,
        category: q.category,
        language: (q.language || 'en') as AppLanguage,
        difficulty: q.difficulty,
        attempts: stats.attempts,
        correctCount: stats.correctCount,
        accuracyPct: cal.accuracyPct,
        avgResponseMs,
        recommendedDifficulty: cal.recommendedDifficulty,
        calibrationNote: cal.note,
      };
    });
  }

  buildSnapshot(params: {
    currentQueueSize: number;
    antiCheat: AntiCheatGuard;
    stripeStatus?: StripeBillingStatus;
  }): ServerAnalyticsSnapshot {
    const now = new Date();
    const dayKey = getUtcDateKey(now);
    const monthKey = dayKey.slice(0, 7);
    const dau = this.dailyActive.get(dayKey)?.size || 0;
    const mau = this.monthlyActive.get(monthKey)?.size || 0;
    const avgMatchDurationMs =
      this.durationSampleCount > 0
        ? Math.round(this.totalMatchDurationMs / this.durationSampleCount)
        : 0;
    const avgWaitMs =
      this.queueMatchCount > 0
        ? Math.round(this.totalQueueWaitMs / this.queueMatchCount)
        : 0;

    const stripe = params.stripeStatus;
    const stripeConfigured = Boolean(
      stripe ? stripe.configured && stripe.webhookConfigured && stripe.priceConfigured : false
    );

    return {
      generatedAt: Date.now(),
      uptimeSec: Math.round((Date.now() - this.startedAt) / 1000),
      dau,
      mau,
      totalMatchesPlayed: this.totalMatchesPlayed,
      rankedMatchesPlayed: this.rankedMatchesPlayed,
      avgMatchDurationMs,
      matchmaking: {
        currentQueueSize: params.currentQueueSize,
        totalQueued: this.totalQueued,
        humanMatches: this.humanMatches,
        botFallbacks: this.botFallbacks,
        avgWaitMs,
      },
      antiCheat: params.antiCheat.getSummary(),
      revenue: {
        configured: stripeConfigured,
        webhookConfigured: stripe?.webhookConfigured ?? false,
        priceConfigured: stripe?.priceConfigured ?? false,
        provider: 'stripe',
        mrrCents: stripe?.mrrCents ?? 0,
        activeSubscribers: stripe?.activeSubscribers ?? 0,
        note:
          stripe?.note ||
          'Stripe billing not configured. Set STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, and STRIPE_PRICE_ID_MONTHLY to enable live checkout & revenue metrics.',
      },
    };
  }
}
