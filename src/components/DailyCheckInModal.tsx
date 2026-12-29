import { useEffect, useId, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  CalendarCheck2,
  Check,
  Clock,
  Coins,
  Flame,
  Gift,
  LogIn,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  DAILY_CHECK_IN_REWARDS,
  formatCountdownMs,
  getDailyCheckInStatus,
  getDailyStreakMultiplier,
} from '../shared/constants';
import { claimDailyCheckIn } from '../lib/firestoreService';
import { soundFx } from '../lib/audio';
import { getUiDict } from '../shared/i18n';
import type { AppLanguage, UserPublicProfile } from '../shared/types';

interface DailyCheckInModalProps {
  open: boolean;
  uid?: string | null;
  profile?: UserPublicProfile | null;
  language?: AppLanguage;
  onProfileUpdated?: (next: UserPublicProfile) => void;
  onSignIn?: () => void;
  onClose: () => void;
}

const DAY_TILE_DELAYS = [
  '[animation-delay:30ms]',
  '[animation-delay:65ms]',
  '[animation-delay:100ms]',
  '[animation-delay:135ms]',
  '[animation-delay:170ms]',
  '[animation-delay:205ms]',
  '[animation-delay:240ms]',
] as const;

export function DailyCheckInModal({
  open,
  uid = null,
  profile = null,
  language = 'en',
  onProfileUpdated,
  onSignIn,
  onClose,
}: DailyCheckInModalProps) {
  const dict = getUiDict(language);
  const isRo = language === 'ro';
  const titleId = useId();
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [claiming, setClaiming] = useState(false);
  const [claimResult, setClaimResult] = useState<{
    newStreak: number;
    xpAwarded: number;
    qCoinsAwarded: number;
    leveledUp: boolean;
    newLevel: number;
    isJackpot: boolean;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const nowDate = new Date(nowMs);
  const status = getDailyCheckInStatus(
    profile?.lastCheckInDate,
    profile?.checkInStreak,
    nowDate
  );
  const multStatus = getDailyStreakMultiplier(
    profile?.lastCheckInDate,
    profile?.checkInStreak,
    nowDate
  );
  const isSignedIn = Boolean(uid && profile && onProfileUpdated);

  useEffect(() => {
    if (!open) {
      setErrorMsg(null);
      setClaimResult(null);
      return;
    }
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const completedDaysInCycle = isSignedIn
    ? status.canClaim
      ? status.effectiveStreak % 7
      : status.cycleDayIndex
    : 0;

  const formatMult = (m: number) =>
    Number.isInteger(m * 10) ? `${m.toFixed(1)}x` : `${m.toFixed(2)}x`;

  const handleClaim = async () => {
    if (!uid || !profile || !onProfileUpdated || !status.canClaim || claiming) return;
    setClaiming(true);
    setErrorMsg(null);
    try {
      const result = await claimDailyCheckIn(uid, profile);
      const isJackpot = result.newStreak % 7 === 0;
      onProfileUpdated(result.updatedProfile);
      setClaimResult({
        newStreak: result.newStreak,
        xpAwarded: result.xpAwarded,
        qCoinsAwarded: result.qCoinsAwarded,
        leveledUp: result.leveledUp,
        newLevel: result.updatedProfile.level,
        isJackpot,
      });

      if (isJackpot) {
        soundFx.playVictory();
      } else {
        soundFx.playCorrect(Math.min(result.newStreak, 6));
      }

      try {
        void confetti({
          particleCount: isJackpot ? 110 : 62,
          spread: isJackpot ? 82 : 65,
          startVelocity: isJackpot ? 40 : 32,
          origin: { y: 0.52 },
          zIndex: 70,
          colors: ['#F5B731', '#FDE047', '#22D3EE', '#A855F7', '#3B82F6'],
          disableForReducedMotion: true,
        });
      } catch {
        // confetti optional
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : dict.checkIn.errorFallback);
    } finally {
      setClaiming(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3.5 sm:p-4 bg-[#030612]/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-[#2A3B6A] bg-[#0A1124] shadow-[0_28px_80px_-14px_rgba(0,0,0,0.9)] animate-qv-pop"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Ambient corner glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-32 opacity-30"
          style={{
            background:
              'radial-gradient(420px circle at 50% -20%, rgba(245,183,49,0.55) 0%, transparent 72%)',
          }}
        />

        {/* Header */}
        <div className="relative z-10 flex items-start justify-between gap-3 px-5 sm:px-6 pt-5 pb-4 border-b border-[#1A2542]">
          <div className="flex items-start gap-3 min-w-0">
            <span className="h-10 w-10 rounded-xl bg-[#F5B731]/15 border border-[#F5B731]/40 text-[#F5B731] flex items-center justify-center shrink-0">
              <CalendarCheck2 size={20} />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  id={titleId}
                  className="font-display font-extrabold text-lg sm:text-xl text-white"
                >
                  {dict.checkIn.title}
                </h2>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-mono-nums font-bold border ${
                    isSignedIn && status.effectiveStreak > 0
                      ? 'bg-[#F5B731]/12 border-[#F5B731]/45 text-[#F5B731] qv-streak-badge-pulse'
                      : 'bg-[#070C1B] border-[#1F2B4D] text-[#9AA7C7]'
                  }`}
                >
                  <Flame
                    size={12}
                    className={isSignedIn && status.effectiveStreak > 0 ? 'text-[#F5B731]' : 'text-[#647499]'}
                  />
                  {isSignedIn ? status.effectiveStreak : 0} {dict.checkIn.streakLabel}
                </span>
              </div>
              <p className="text-xs text-[#9AA7C7] mt-0.5 leading-relaxed">
                {dict.checkIn.modalSubtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              soundFx.playClick('subtle');
              onClose();
            }}
            aria-label={dict.common.close}
            className="h-8 w-8 rounded-lg bg-[#0D1630] border border-[#1F2B4D] hover:border-[#3B82F6] text-[#9AA7C7] hover:text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>

        {/* Body */}
        <div className="relative z-10 px-5 sm:px-6 py-5 space-y-5">
          {/* Stats & Multiplier Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#070C1C] border border-[#1A2542] px-4 py-3">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#9AA7C7]">
              {isSignedIn ? (
                <>
                  <span>
                    {dict.checkIn.bestStreak}:{' '}
                    <strong className="font-mono-nums text-white">
                      {profile?.longestCheckInStreak || 0}
                    </strong>
                  </span>
                  <span aria-hidden="true" className="text-[#334155]">·</span>
                  <span>
                    {dict.checkIn.totalCheckIns}:{' '}
                    <strong className="font-mono-nums text-white">
                      {profile?.totalCheckIns || 0}
                    </strong>
                  </span>
                  <span aria-hidden="true" className="text-[#334155]">·</span>
                  <span className="inline-flex items-center gap-1 text-[#22D3EE] font-semibold">
                    <TrendingUp size={13} />
                    {formatMult(multStatus.multiplier)} {dict.checkIn.multiplierActive}
                  </span>
                </>
              ) : (
                <span>{dict.checkIn.signInPrompt}</span>
              )}
            </div>

            {isSignedIn && (
              <div className="inline-flex items-center gap-1.5 font-mono-nums text-sm font-bold text-[#F5B731]">
                <Coins size={15} />
                {(profile?.qCoins || 0).toLocaleString()} Q
              </div>
            )}
          </div>

          {/* Celebration Banner after Claim */}
          {claimResult && (
            <div className="rounded-xl bg-emerald-500/12 border border-emerald-400/45 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 animate-qv-pop">
              <div className="flex items-center gap-2.5">
                <Sparkles size={18} className="text-[#F5B731] shrink-0" />
                <div className="text-sm font-semibold text-emerald-100">
                  {isRo
                    ? `Ziua ${claimResult.newStreak} revendicată!`
                    : `Day ${claimResult.newStreak} Claimed!`}
                  {claimResult.leveledUp && (
                    <span className="ml-2 text-[#F5B731]">
                      {dict.checkIn.levelUpNote} {claimResult.newLevel}!
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-3 font-mono-nums font-bold text-sm shrink-0">
                <span className="text-[#F5B731]">+{claimResult.qCoinsAwarded} Q</span>
                <span className="text-[#22D3EE]">+{claimResult.xpAwarded} XP</span>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="rounded-xl bg-rose-500/12 border border-rose-500/40 px-4 py-2.5 text-xs text-rose-200">
              {errorMsg}
            </div>
          )}

          {/* 7-Day Escalating Reward Ladder */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {DAILY_CHECK_IN_REWARDS.map((tier, idx) => {
              const isClaimed =
                isSignedIn &&
                (tier.day <= completedDaysInCycle ||
                  (!status.canClaim && tier.day === status.cycleDayIndex));
              const isTodayTarget =
                isSignedIn && status.canClaim && tier.day === status.cycleDayIndex;
              const delayClass = DAY_TILE_DELAYS[Math.min(idx, DAY_TILE_DELAYS.length - 1)];
              const spanClass = tier.isJackpot ? 'col-span-2 sm:col-span-2' : '';

              return (
                <div
                  key={tier.day}
                  className={`${spanClass} relative rounded-xl border p-3.5 flex flex-col justify-between gap-2 transition-colors ${delayClass} ${
                    isTodayTarget ? 'qv-streak-badge-pulse' : 'animate-qv-badge-enter'
                  } ${
                    isClaimed
                      ? 'bg-emerald-500/10 border-emerald-400/45'
                      : isTodayTarget
                      ? tier.isJackpot
                        ? 'bg-[#F5B731]/14 border-[#F5B731] qvizora-gold-glow'
                        : 'bg-[#101D3D] border-[#22D3EE] shadow-[0_0_20px_-10px_rgba(34,211,238,0.65)]'
                      : tier.isJackpot
                      ? 'bg-[#111529] border-[#F5B731]/40'
                      : 'bg-[#070C1B] border-[#1A2542]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span
                      className={`font-display font-bold text-xs ${
                        isClaimed
                          ? 'text-emerald-300'
                          : isTodayTarget
                          ? tier.isJackpot
                            ? 'text-[#F5B731]'
                            : 'text-[#22D3EE]'
                          : tier.isJackpot
                          ? 'text-[#F5B731]'
                          : 'text-[#9AA7C7]'
                      }`}
                    >
                      {dict.checkIn.dayPrefix} {tier.day}
                    </span>
                    {isClaimed ? (
                      <Check size={14} className="text-emerald-400 shrink-0" />
                    ) : tier.isJackpot ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#F5B731]">
                        <Sparkles size={12} />
                        {dict.checkIn.jackpot}
                      </span>
                    ) : null}
                  </div>

                  <div className={tier.isJackpot ? 'flex items-baseline gap-3' : 'space-y-0.5'}>
                    <div className={`font-mono-nums font-extrabold text-[#F5B731] leading-tight ${tier.isJackpot ? 'text-xl' : 'text-base'}`}>
                      +{tier.qCoins} Q
                    </div>
                    <div className={`font-mono-nums font-semibold text-[#22D3EE] ${tier.isJackpot ? 'text-sm' : 'text-xs'}`}>
                      +{tier.xp} XP
                    </div>
                  </div>

                  <div className="text-[10px] font-medium text-[#647499]">
                    {isClaimed
                      ? dict.checkIn.collected
                      : isTodayTarget
                      ? dict.checkIn.readyNow
                      : tier.isJackpot
                      ? isRo
                        ? 'Bonus săptămânal'
                        : 'Week 7 bonus'
                      : dict.checkIn.upcoming}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 sm:px-6 py-4 border-t border-[#1A2542] bg-[#070C1C]/80">
          <div className="flex items-center gap-2 text-xs text-[#9AA7C7]">
            <Clock size={14} className="text-[#22D3EE] shrink-0" />
            <span>
              {dict.checkIn.nextReset}:{' '}
              <strong className="font-mono-nums text-white">
                {formatCountdownMs(status.msUntilNextReset)}
              </strong>
            </span>
          </div>

          <div className="flex items-center gap-2.5 sm:justify-end">
            {isSignedIn ? (
              status.canClaim ? (
                <button
                  type="button"
                  disabled={claiming}
                  onClick={() => void handleClaim()}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[42px] rounded-xl font-display font-bold text-sm text-white qvizora-gradient-btn disabled:opacity-60 whitespace-nowrap cursor-pointer transition-transform active:scale-[0.98]"
                >
                  <Gift size={16} />
                  {claiming
                    ? dict.checkIn.claiming
                    : `${dict.checkIn.claimToday} (+${status.reward.qCoins} Q · +${status.reward.xp} XP)`}
                </button>
              ) : (
                <>
                  <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500/12 border border-emerald-400/35 text-xs font-semibold text-emerald-300 whitespace-nowrap">
                    <Check size={14} />
                    {dict.checkIn.claimedToday}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playClick('default');
                      onClose();
                    }}
                    className="px-4 py-2 min-h-[40px] rounded-xl text-xs font-display font-bold text-white bg-[#131F3D] border border-[#2A3B6A] hover:border-[#3B82F6] transition-colors cursor-pointer"
                  >
                    {dict.checkIn.done}
                  </button>
                </>
              )
            ) : (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onSignIn?.();
                }}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[42px] rounded-xl font-display font-bold text-sm text-white qvizora-gradient-btn whitespace-nowrap cursor-pointer"
              >
                <LogIn size={15} />
                {dict.checkIn.signInCta}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
