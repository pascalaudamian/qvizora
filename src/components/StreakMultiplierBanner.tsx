import { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  ArrowRight,
  Check,
  Clock,
  Flame,
  Gift,
  LogIn,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import {
  STREAK_MULTIPLIER_TIERS,
  formatCountdownMs,
  getDailyStreakMultiplier,
} from '../shared/constants';
import { claimDailyCheckIn } from '../lib/firestoreService';
import { soundFx } from '../lib/audio';
import type { AppLanguage, UserPublicProfile } from '../shared/types';

interface StreakMultiplierBannerProps {
  variant: 'lobby' | 'profile';
  uid?: string | null;
  profile?: UserPublicProfile | null;
  language?: AppLanguage;
  onProfileUpdated?: (next: UserPublicProfile) => void;
  onOpenStreak?: () => void;
  onSignIn?: () => void;
}

export function StreakMultiplierBanner({
  variant,
  uid = null,
  profile = null,
  language = 'en',
  onProfileUpdated,
  onOpenStreak,
  onSignIn,
}: StreakMultiplierBannerProps) {
  const isRo = language === 'ro';
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [claiming, setClaiming] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; tone: 'ok' | 'err' } | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const status = getDailyStreakMultiplier(
    profile?.lastCheckInDate,
    profile?.checkInStreak,
    new Date(nowMs)
  );

  const handleClaim = async () => {
    if (!uid || !profile || !onProfileUpdated || !status.canClaim || claiming) return;
    setClaiming(true);
    setFeedback(null);
    try {
      const res = await claimDailyCheckIn(uid, profile);
      onProfileUpdated(res.updatedProfile);
      const nextMult = getDailyStreakMultiplier(
        res.updatedProfile.lastCheckInDate,
        res.updatedProfile.checkInStreak,
        new Date()
      );
      soundFx.playCorrect(Math.min(res.newStreak, 6));
      try {
        void confetti({
          particleCount: nextMult.bonusPct >= 25 ? 85 : 55,
          spread: 66,
          origin: { y: 0.52 },
          colors: ['#F5B731', '#22D3EE', '#A855F7', '#3B82F6'],
          disableForReducedMotion: true,
        });
      } catch {
        // confetti optional
      }
      const upgradeNote =
        nextMult.multiplier > status.multiplier
          ? isRo
            ? ` · Multiplicator crescut la ${nextMult.multiplier.toFixed(nextMult.multiplier % 1 === 0 ? 1 : 2)}x!`
            : ` · Multiplier upgraded to ${nextMult.multiplier.toFixed(nextMult.multiplier % 1 === 0 ? 1 : 2)}x!`
          : '';
      setFeedback({
        tone: 'ok',
        text: isRo
          ? `Ziua ${res.newStreak} revendicată: +${res.xpAwarded} XP și +${res.qCoinsAwarded} Q-Coins${upgradeNote}`
          : `Day ${res.newStreak} claimed: +${res.xpAwarded} XP & +${res.qCoinsAwarded} Q-Coins${upgradeNote}`,
      });
      window.setTimeout(() => setFeedback(null), 5000);
    } catch (err) {
      setFeedback({
        tone: 'err',
        text:
          err instanceof Error
            ? err.message
            : isRo
            ? 'Nu s-a putut revendica bonusul zilnic.'
            : 'Unable to claim daily streak reward.',
      });
    } finally {
      setClaiming(false);
    }
  };

  const formatMult = (m: number) =>
    Number.isInteger(m * 10) ? `${m.toFixed(1)}x` : `${m.toFixed(2)}x`;

  const isGuest = !profile;
  const accent = status.isMaxTier
    ? '#F5B731'
    : status.multiplier > 1
    ? status.currentTier.accentHex
    : status.canClaim
    ? '#22D3EE'
    : '#647499';

  return (
    <section
      aria-label={isRo ? 'Multiplicator serie zilnică' : 'Daily Streak Reward Multiplier'}
      className={`qvizora-panel rounded-2xl p-4 sm:p-5 relative overflow-hidden animate-qv-card-in ${
        status.isMaxTier && !isGuest
          ? 'border-[#F5B731]/55 qvizora-gold-glow'
          : status.multiplier > 1 && !isGuest
          ? 'border-[#22D3EE]/40'
          : 'border-[#1F2B4D]'
      }`}
    >
      {/* Subtle atmospheric corner tint */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{
          background: `radial-gradient(280px circle at 100% 0%, ${isGuest ? '#F5B731' : accent} 0%, transparent 70%)`,
        }}
      />

      <div className="relative z-10 flex flex-col gap-4">
        {/* Top Row */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5 min-w-0">
            {/* Multiplier Focal Readout */}
            <div
              className={`h-14 w-16 sm:h-16 sm:w-[74px] rounded-xl border flex flex-col items-center justify-center shrink-0 ${
                !isGuest && status.multiplier > 1
                  ? 'bg-[#070C1B] qv-streak-badge-pulse'
                  : 'bg-[#070C1B] animate-qv-badge-enter'
              }`}
              style={{ borderColor: isGuest ? 'rgba(245,183,49,0.45)' : `${accent}66` }}
            >
              <span
                className="font-display font-extrabold text-xl sm:text-2xl leading-none font-mono-nums"
                style={{ color: isGuest ? '#F5B731' : status.multiplier > 1 ? accent : '#FFFFFF' }}
              >
                {isGuest ? '1.25x' : formatMult(status.multiplier)}
              </span>
              <span className="text-[10px] font-semibold text-[#9AA7C7] mt-1 leading-none">
                {isGuest
                  ? isRo
                    ? 'maxim'
                    : 'max'
                  : status.bonusPct > 0
                  ? `+${status.bonusPct}%`
                  : isRo
                  ? 'bază'
                  : 'base'}
              </span>
            </div>

            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <h2 className="font-display font-bold text-base sm:text-lg text-white flex items-center gap-1.5">
                  <Flame
                    size={18}
                    style={{ color: isGuest ? '#F5B731' : accent }}
                    className="shrink-0"
                  />
                  <span>
                    {isRo
                      ? 'Multiplicator Recompense Zilnice'
                      : 'Daily Streak Reward Multiplier'}
                  </span>
                </h2>
                {!isGuest && (
                  <>
                    <span aria-hidden="true" className="text-xs text-[#475569]">·</span>
                    <span
                      className="text-xs font-semibold font-mono-nums"
                      style={{ color: accent }}
                    >
                      {status.effectiveStreak}{' '}
                      {isRo
                        ? status.effectiveStreak === 1
                          ? 'zi'
                          : 'zile'
                        : status.effectiveStreak === 1
                        ? 'day'
                        : 'days'}
                    </span>
                  </>
                )}
              </div>

              <p className="text-xs sm:text-[13px] text-[#9AA7C7] leading-relaxed">
                {isGuest ? (
                  isRo ? (
                    'Joacă în zile consecutive (UTC) pentru a debloca până la +25% XP și Q-Coins la fiecare meci.'
                  ) : (
                    'Play on consecutive days (UTC) to stack up to +25% bonus XP & Q-Coins on every match.'
                  )
                ) : status.isMaxTier ? (
                  isRo ? (
                    'Nivel maxim activ: primești +25% XP și Q-Coins la fiecare meci terminat!'
                  ) : (
                    'Max tier active: every finished match earns +25% bonus XP and Q-Coins!'
                  )
                ) : status.claimUnlocksUpgrade && status.nextTierIfClaimed ? (
                  isRo ? (
                    `Revendică Ziua ${status.nextStreak} acum pentru a urca direct la ${formatMult(status.nextTierIfClaimed.multiplier)} (+${status.nextTierIfClaimed.bonusPct}%)!`
                  ) : (
                    `Claim Day ${status.nextStreak} now to upgrade straight to ${formatMult(status.nextTierIfClaimed.multiplier)} (+${status.nextTierIfClaimed.bonusPct}%)!`
                  )
                ) : status.nextTier ? (
                  isRo ? (
                    `Încă ${status.daysToNextTier} ${status.daysToNextTier === 1 ? 'zi consecutivă' : 'zile consecutive'} până la ${formatMult(status.nextTier.multiplier)} XP & Q-Coins.`
                  ) : (
                    `${status.daysToNextTier} more consecutive ${status.daysToNextTier === 1 ? 'day' : 'days'} to unlock ${formatMult(status.nextTier.multiplier)} XP & Q-Coins.`
                  )
                ) : null}
              </p>
            </div>
          </div>

          {/* Right Action */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {!isGuest && !status.canClaim && (
              <div className="inline-flex items-center gap-1.5 text-xs text-[#9AA7C7] font-mono-nums px-1">
                <Check size={14} className="text-emerald-400 shrink-0" />
                <span className="text-emerald-300 font-semibold">
                  {isRo ? 'Astăzi activ' : 'Checked in'}
                </span>
                <span aria-hidden="true" className="text-[#475569]">·</span>
                <Clock size={12} className="text-[#22D3EE] shrink-0" />
                <span>{formatCountdownMs(status.msUntilNextReset)}</span>
              </div>
            )}

            {isGuest ? (
              onSignIn && (
                <button
                  type="button"
                  onClick={onSignIn}
                  className="inline-flex items-center justify-center gap-2 px-4 min-h-[42px] rounded-xl font-display font-bold text-xs sm:text-sm text-white qvizora-gradient-btn whitespace-nowrap cursor-pointer transition-transform active:scale-[0.98]"
                >
                  <LogIn size={15} />
                  <span>{isRo ? 'Conectare pentru serie' : 'Sign In for Multiplier'}</span>
                </button>
              )
            ) : status.canClaim && uid && onProfileUpdated ? (
              <button
                type="button"
                disabled={claiming}
                onClick={() => void handleClaim()}
                className="inline-flex items-center justify-center gap-2 px-4 min-h-[42px] rounded-xl font-display font-bold text-xs sm:text-sm text-white qvizora-gradient-btn disabled:opacity-60 whitespace-nowrap cursor-pointer transition-transform active:scale-[0.98]"
              >
                <Gift size={15} />
                <span>
                  {claiming
                    ? isRo
                      ? 'Se revendică...'
                      : 'Claiming...'
                    : isRo
                    ? `Revendică Ziua ${status.nextStreak} (+${status.reward.qCoins} Q)`
                    : `Claim Day ${status.nextStreak} (+${status.reward.qCoins} Q)`}
                </span>
              </button>
            ) : variant === 'lobby' && onOpenStreak ? (
              <button
                type="button"
                onClick={() => {
                  soundFx.playClick('subtle');
                  onOpenStreak();
                }}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 min-h-[40px] rounded-xl text-xs font-semibold text-[#CBD5E1] hover:text-white bg-[#080E20] border border-[#1F2B4D] hover:border-[#22D3EE] transition-colors whitespace-nowrap cursor-pointer"
              >
                <TrendingUp size={14} className="text-[#22D3EE]" />
                <span>{isRo ? 'Vezi seria' : 'View Streak'}</span>
                <ArrowRight size={13} />
              </button>
            ) : null}
          </div>
        </div>

        {/* Claim feedback */}
        {feedback && (
          <div
            className={`rounded-xl px-3.5 py-2 text-xs sm:text-sm flex items-center gap-2 border animate-qv-enter ${
              feedback.tone === 'ok'
                ? 'bg-emerald-500/12 border-emerald-500/35 text-emerald-200'
                : 'bg-rose-500/12 border-rose-500/35 text-rose-200'
            }`}
          >
            <Sparkles size={14} className="text-[#F5B731] shrink-0" />
            <span>{feedback.text}</span>
          </div>
        )}

        {/* 4-Tier Consecutive Day Multiplier Ladder */}
        <div className="space-y-2">
          <div className="h-1.5 w-full rounded-full bg-[#070C1B] border border-[#1A2542] overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${isGuest ? 100 : Math.max(status.effectiveStreak > 0 ? 8 : 0, status.progressPct)}%`,
                background: isGuest
                  ? 'linear-gradient(90deg, rgba(148,163,184,0.45), rgba(34,211,238,0.55), rgba(168,85,247,0.6), rgba(245,183,49,0.75))'
                  : 'linear-gradient(90deg, #3B82F6 0%, #22D3EE 35%, #A855F7 70%, #F5B731 100%)',
              }}
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {STREAK_MULTIPLIER_TIERS.map((tier) => {
              const unlocked = !isGuest && status.effectiveStreak >= tier.minDays;
              const isCurrent = !isGuest && status.currentTier.minDays === tier.minDays;
              const isNextTarget =
                !isGuest && !unlocked && status.nextTier?.minDays === tier.minDays;

              return (
                <div
                  key={tier.minDays}
                  className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border transition-colors ${
                    isCurrent
                      ? 'bg-[#101933] text-white'
                      : unlocked
                      ? 'bg-emerald-500/8 border-emerald-500/30 text-emerald-200'
                      : isNextTarget
                      ? 'bg-[#080E20] border-[#2F4273] text-[#CBD5E1]'
                      : 'bg-[#070C1B] border-[#1A2542] text-[#647499]'
                  }`}
                  style={isCurrent ? { borderColor: `${tier.accentHex}88` } : undefined}
                >
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold truncate">
                      {isRo ? `Ziua ${tier.minDays}+` : `Day ${tier.minDays}+`}
                    </div>
                    <div className="text-[10px] text-[#9AA7C7] truncate">
                      {isRo ? tier.labelRo : tier.labelEn}
                    </div>
                  </div>
                  <span
                    className="font-mono-nums font-bold text-xs sm:text-sm shrink-0 inline-flex items-center gap-1"
                    style={{
                      color: unlocked || isGuest ? tier.accentHex : isNextTarget ? '#E2E8F0' : '#647499',
                    }}
                  >
                    {unlocked && !isCurrent && (
                      <Check size={12} className="text-emerald-400" aria-hidden="true" />
                    )}
                    {formatMult(tier.multiplier)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
