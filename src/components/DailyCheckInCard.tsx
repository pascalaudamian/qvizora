import { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import { CalendarCheck2, Check, Clock, Coins, Flame, Gift, Sparkles } from 'lucide-react';
import {
  DAILY_CHECK_IN_REWARDS,
  formatCountdownMs,
  getDailyCheckInStatus,
} from '../shared/constants';
import { claimDailyCheckIn } from '../lib/firestoreService';
import { soundFx } from '../lib/audio';
import type { UserPublicProfile } from '../shared/types';

interface DailyCheckInCardProps {
  uid: string;
  profile: UserPublicProfile;
  onProfileUpdated: (next: UserPublicProfile) => void;
}

const DAY_TILE_DELAYS = [
  '[animation-delay:40ms]',
  '[animation-delay:85ms]',
  '[animation-delay:130ms]',
  '[animation-delay:175ms]',
  '[animation-delay:220ms]',
  '[animation-delay:265ms]',
  '[animation-delay:310ms]',
] as const;

export function DailyCheckInCard({ uid, profile, onProfileUpdated }: DailyCheckInCardProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [claiming, setClaiming] = useState(false);
  const [claimBanner, setClaimBanner] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const status = getDailyCheckInStatus(
    profile.lastCheckInDate,
    profile.checkInStreak,
    new Date(nowMs)
  );

  // Live countdown to next UTC daily reset once claimed today
  useEffect(() => {
    if (status.canClaim) return;
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [status.canClaim]);

  const handleClaim = async () => {
    if (!status.canClaim || claiming) return;
    setClaiming(true);
    setErrorMsg(null);
    try {
      const result = await claimDailyCheckIn(uid, profile);
      onProfileUpdated(result.updatedProfile);
      soundFx.playCorrect(Math.min(result.newStreak, 6));
      try {
        void confetti({
          particleCount: result.newStreak % 7 === 0 ? 90 : 50,
          spread: 65,
          origin: { y: 0.55 },
          colors: ['#F5B731', '#22D3EE', '#A855F7', '#3B82F6'],
        });
      } catch {
        // confetti optional
      }
      const levelNote = result.leveledUp
        ? ` Level Up! You reached Level ${result.updatedProfile.level}.`
        : '';
      setClaimBanner(
        `Day ${result.newStreak} claimed: +${result.xpAwarded} XP and +${result.qCoinsAwarded} Q-Coins!${levelNote}`
      );
      setTimeout(() => setClaimBanner(null), 5000);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to claim daily reward right now.');
    } finally {
      setClaiming(false);
    }
  };

  const completedDaysInCycle = status.canClaim
    ? status.effectiveStreak % 7
    : status.cycleDayIndex;

  return (
    <section className="qvizora-panel rounded-2xl p-6 space-y-5">
      {/* Header row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display font-bold text-lg text-white flex items-center gap-2">
              <CalendarCheck2 size={20} className="text-[#F5B731]" />
              Daily Check-In Streak
            </h2>
            <span className="text-xs text-[#647499]">·</span>
            <span
              className={`px-2.5 py-0.5 rounded-full text-xs font-mono-nums font-semibold inline-flex items-center gap-1 border ${
                status.effectiveStreak > 0
                  ? 'bg-[#F5B731]/12 border-[#F5B731]/40 text-[#F5B731] qv-streak-badge-pulse'
                  : 'bg-[#070C1B] border-[#1F2B4D] text-[#F5B731] animate-qv-badge-enter'
              }`}
            >
              <Flame size={13} className={status.effectiveStreak > 0 ? 'animate-pulse' : ''} />
              {status.effectiveStreak} {status.effectiveStreak === 1 ? 'Day' : 'Days'} Active
            </span>
          </div>
          <p className="text-xs text-[#9AA7C7]">
            Log in on consecutive days (UTC) to escalate bonus XP and Q-Coins. Best streak:{' '}
            <span className="font-mono-nums text-white font-semibold">
              {profile.longestCheckInStreak || 0} days
            </span>
            {' · '}Total check-ins:{' '}
            <span className="font-mono-nums text-white font-semibold">
              {profile.totalCheckIns || 0}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="px-3.5 py-2 rounded-xl bg-[#070C1B] border border-[#F5B731]/35 flex items-center gap-2">
            <Coins size={16} className="text-[#F5B731]" />
            <div className="text-right">
              <div className="text-[10px] leading-none text-[#9AA7C7]">Q-Coins</div>
              <div className="font-mono-nums font-bold text-sm text-[#F5B731] leading-tight">
                {(profile.qCoins || 0).toLocaleString()}
              </div>
            </div>
          </div>

          {status.canClaim ? (
            <button
              type="button"
              disabled={claiming}
              onClick={() => void handleClaim()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-display font-bold text-sm text-white qvizora-gradient-btn disabled:opacity-60 whitespace-nowrap cursor-pointer transition-transform active:scale-[0.98]"
            >
              <Gift size={16} />
              {claiming
                ? 'Claiming...'
                : `Claim Day ${status.cycleDayIndex} (+${status.reward.qCoins})`}
            </button>
          ) : (
            <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#081226] border border-emerald-500/35 text-xs font-semibold text-emerald-300 whitespace-nowrap">
              <Check size={15} />
              <span>Claimed</span>
              <span className="text-[#647499]">·</span>
              <Clock size={13} className="text-[#9AA7C7]" />
              <span className="font-mono-nums text-[#9AA7C7]">
                {formatCountdownMs(status.msUntilNextReset)}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Feedback messages */}
      {claimBanner && (
        <div className="rounded-xl bg-emerald-500/12 border border-emerald-500/35 px-4 py-2.5 text-sm text-emerald-200 flex items-center gap-2 animate-qv-enter">
          <Sparkles size={16} className="text-[#F5B731] shrink-0" />
          <span>{claimBanner}</span>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-xl bg-rose-500/12 border border-rose-500/35 px-4 py-2.5 text-sm text-rose-200">
          {errorMsg}
        </div>
      )}

      {/* 7-Day Escalating Reward Ladder */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
        {DAILY_CHECK_IN_REWARDS.map((tier, idx) => {
          const isClaimed =
            tier.day <= completedDaysInCycle ||
            (!status.canClaim && tier.day === status.cycleDayIndex);
          const isTodayTarget = status.canClaim && tier.day === status.cycleDayIndex;
          const delayClass = DAY_TILE_DELAYS[Math.min(idx, DAY_TILE_DELAYS.length - 1)];

          return (
            <div
              key={tier.day}
              className={`relative rounded-xl border p-3 flex flex-col justify-between gap-2.5 transition-colors ${delayClass} ${
                isTodayTarget
                  ? 'qv-streak-badge-pulse'
                  : 'animate-qv-badge-enter'
              } ${
                isClaimed
                  ? 'bg-emerald-500/10 border-emerald-500/40'
                  : isTodayTarget
                  ? tier.isJackpot
                    ? 'bg-[#F5B731]/12 border-[#F5B731] qvizora-gold-glow'
                    : 'bg-[#101D3D] border-[#3B82F6]'
                  : tier.isJackpot
                  ? 'bg-[#0C1226] border-[#F5B731]/30'
                  : 'bg-[#070C1B] border-[#1A2542]'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span
                  className={`font-display font-bold text-xs ${
                    isClaimed
                      ? 'text-emerald-300'
                      : isTodayTarget
                      ? tier.isJackpot
                        ? 'text-[#F5B731]'
                        : 'text-[#60A5FA]'
                      : tier.isJackpot
                      ? 'text-[#F5B731]'
                      : 'text-[#9AA7C7]'
                  }`}
                >
                  Day {tier.day}
                </span>
                {isClaimed ? (
                  <Check size={14} className="text-emerald-400 shrink-0" />
                ) : tier.isJackpot ? (
                  <Sparkles size={13} className="text-[#F5B731] shrink-0" />
                ) : null}
              </div>

              <div className="space-y-0.5">
                <div className="font-mono-nums font-bold text-sm text-[#F5B731] leading-tight">
                  +{tier.qCoins} Q
                </div>
                <div className="font-mono-nums text-[11px] text-[#22D3EE]">
                  +{tier.xp} XP
                </div>
              </div>

              <div className="text-[10px] font-medium text-[#647499]">
                {isClaimed
                  ? 'Collected'
                  : isTodayTarget
                  ? 'Ready now'
                  : tier.isJackpot
                  ? 'Week Bonus'
                  : 'Upcoming'}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
