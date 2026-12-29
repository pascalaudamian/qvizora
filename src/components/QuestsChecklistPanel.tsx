import { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Coins,
  Gift,
  Sparkles,
  Target,
  Trophy,
} from 'lucide-react';
import {
  ACHIEVEMENT_CHECKLIST,
  DAILY_QUESTS,
  formatCountdownMs,
  getAchievementChecklistProgress,
  getDailyCheckInStatus,
  getDailyQuestProgress,
  getEffectiveDailyQuestState,
  translateDailyQuest,
} from '../shared/constants';
import {
  claimAchievementChecklistReward,
  claimDailyQuestReward,
} from '../lib/firestoreService';
import { soundFx } from '../lib/audio';
import type { AppLanguage, UserPublicProfile } from '../shared/types';

interface QuestsChecklistPanelProps {
  uid: string;
  profile: UserPublicProfile;
  language?: AppLanguage;
  onProfileUpdated: (next: UserPublicProfile) => void;
  onStartMatch?: () => void;
}

const QUEST_CARD_DELAYS = [
  '[animation-delay:0ms]',
  '[animation-delay:45ms]',
  '[animation-delay:90ms]',
  '[animation-delay:135ms]',
  '[animation-delay:180ms]',
  '[animation-delay:225ms]',
] as const;

export function QuestsChecklistPanel({
  uid,
  profile,
  language = 'en',
  onProfileUpdated,
  onStartMatch,
}: QuestsChecklistPanelProps) {
  const isRo = language === 'ro';
  const [tab, setTab] = useState<'daily' | 'achievements'>('daily');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [busyId, setBusyId] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ text: string; tone: 'ok' | 'err' } | null>(null);

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const flash = (text: string, tone: 'ok' | 'err' = 'ok') => {
    setBanner({ text, tone });
    setTimeout(() => setBanner(null), 4500);
  };

  const dailyState = getEffectiveDailyQuestState(profile.dailyQuestState, new Date(nowMs));
  const msUntilReset = getDailyCheckInStatus(
    profile.lastCheckInDate,
    profile.checkInStreak,
    new Date(nowMs)
  ).msUntilNextReset;

  const dailyItems = DAILY_QUESTS.map((def) => ({
    def,
    localized: translateDailyQuest(def, language),
    progress: getDailyQuestProgress(def, dailyState),
  }));
  const achievementItems = ACHIEVEMENT_CHECKLIST.map((def) => ({
    def,
    progress: getAchievementChecklistProgress(def, profile),
  }));

  const dailyClaimedCount = dailyItems.filter((i) => i.progress.claimed).length;
  const dailyReadyItems = dailyItems.filter((i) => i.progress.completed && !i.progress.claimed);
  const dailyReadyCount = dailyReadyItems.length;
  const dailyTotalCoins = dailyItems.reduce((sum, i) => sum + i.def.qCoins, 0);
  const dailyClaimedCoins = dailyItems
    .filter((i) => i.progress.claimed)
    .reduce((sum, i) => sum + i.def.qCoins, 0);
  const dailyReadyCoins = dailyReadyItems.reduce((sum, i) => sum + i.def.qCoins, 0);
  const dailyTotalXp = dailyItems.reduce((sum, i) => sum + i.def.xp, 0);
  const dailyClaimedXp = dailyItems
    .filter((i) => i.progress.claimed)
    .reduce((sum, i) => sum + i.def.xp, 0);
  const achClaimedCount = achievementItems.filter((i) => i.progress.claimed).length;
  const achReadyCount = achievementItems.filter((i) => i.progress.completed && !i.progress.claimed).length;

  const celebrate = (isBig: boolean) => {
    soundFx.playCorrect(isBig ? 4 : 2);
    try {
      void confetti({
        particleCount: isBig ? 85 : 45,
        spread: 68,
        origin: { y: 0.55 },
        colors: ['#F5B731', '#22D3EE', '#A855F7', '#3B82F6'],
      });
    } catch {
      // confetti optional
    }
  };

  const handleClaimDaily = async (questId: string, title: string) => {
    setBusyId(questId);
    try {
      const res = await claimDailyQuestReward(uid, profile, questId);
      onProfileUpdated(res.updatedProfile);
      celebrate(false);
      const lvlNote = res.leveledUp
        ? isRo
          ? ` Nivel nou! Nivelul ${res.updatedProfile.level}.`
          : ` Level Up! Level ${res.updatedProfile.level}.`
        : '';
      flash(
        isRo
          ? `Provocarea „${title}” revendicată: +${res.xpAwarded} XP și +${res.qCoinsAwarded} Q-Coins!${lvlNote}`
          : `Quest "${title}" claimed: +${res.xpAwarded} XP and +${res.qCoinsAwarded} Q-Coins!${lvlNote}`
      );
    } catch (err) {
      flash(
        err instanceof Error
          ? err.message
          : isRo
          ? 'Nu s-a putut revendica recompensa.'
          : 'Unable to claim quest reward.',
        'err'
      );
    } finally {
      setBusyId(null);
    }
  };

  // Sequential per-quest claim keeps each write strictly within firestore.rules canDailyQuestUpdate (+1 claimedId).
  const handleClaimAllDaily = async () => {
    if (dailyReadyItems.length === 0) return;
    setBusyId('__all_daily__');
    let current = profile;
    let totalCoins = 0;
    let totalXp = 0;
    let leveledUp = false;
    let claimed = 0;
    try {
      for (const item of dailyReadyItems) {
        const res = await claimDailyQuestReward(uid, current, item.def.id);
        current = res.updatedProfile;
        onProfileUpdated(current);
        totalCoins += res.qCoinsAwarded;
        totalXp += res.xpAwarded;
        if (res.leveledUp) leveledUp = true;
        claimed += 1;
      }
      celebrate(true);
      const lvlNote = leveledUp
        ? isRo
          ? ` Nivel nou! Nivelul ${current.level}.`
          : ` Level Up! Level ${current.level}.`
        : '';
      flash(
        isRo
          ? `${claimed} provocări revendicate: +${totalXp} XP și +${totalCoins} Q-Coins!${lvlNote}`
          : `Claimed ${claimed} daily quests: +${totalXp} XP and +${totalCoins} Q-Coins!${lvlNote}`
      );
    } catch (err) {
      flash(
        err instanceof Error
          ? err.message
          : isRo
          ? 'O parte din recompense nu au putut fi revendicate.'
          : 'Some quest rewards could not be claimed.',
        'err'
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleClaimAchievement = async (achievementId: string, title: string) => {
    setBusyId(achievementId);
    try {
      const res = await claimAchievementChecklistReward(uid, profile, achievementId);
      onProfileUpdated(res.updatedProfile);
      celebrate(true);
      const lvlNote = res.leveledUp
        ? isRo
          ? ` Nivel nou! Nivelul ${res.updatedProfile.level}.`
          : ` Level Up! Level ${res.updatedProfile.level}.`
        : '';
      flash(
        isRo
          ? `Obiectivul „${title}” revendicat: +${res.xpAwarded} XP și +${res.qCoinsAwarded} Q-Coins!${lvlNote}`
          : `Milestone "${title}" claimed: +${res.xpAwarded} XP and +${res.qCoinsAwarded} Q-Coins!${lvlNote}`
      );
    } catch (err) {
      flash(
        err instanceof Error
          ? err.message
          : isRo
          ? 'Nu s-a putut revendica bonusul.'
          : 'Unable to claim milestone reward.',
        'err'
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section
      id="quests-checklist"
      className="qvizora-panel rounded-2xl p-6 space-y-5"
    >
      {/* Header & Tabs */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display font-bold text-lg text-white flex items-center gap-2">
              <ClipboardCheck size={20} className="text-[#22D3EE]" />
              {isRo ? 'Provocări Zilnice & Obiective' : 'Quests & Achievement Checklist'}
            </h2>
            {dailyReadyCount + achReadyCount > 0 && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#F5B731]/15 border border-[#F5B731]/40 text-[11px] font-bold text-[#F5B731] qv-streak-badge-pulse">
                <Gift size={12} />
                {dailyReadyCount + achReadyCount}{' '}
                {isRo ? 'de revendicat' : 'Ready to Claim'}
              </span>
            )}
          </div>
          <p className="text-xs text-[#9AA7C7]">
            {isRo
              ? 'Finalizează provocările zilnice trivia și obiectivele de carieră pentru Q-Coins bonus și XP.'
              : 'Complete daily objectives and career milestones to earn bonus Q-Coins and XP.'}
            {' · '}
            {isRo ? 'Resetare zilnică în' : 'Daily reset in'}{' '}
            <span className="font-mono-nums text-white font-semibold inline-flex items-center gap-1">
              <Clock size={11} className="text-[#22D3EE]" />
              {formatCountdownMs(msUntilReset)}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#070C1B] border border-[#1F2B4D] rounded-xl w-fit shrink-0">
          <button
            type="button"
            onClick={() => setTab('daily')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 min-h-[36px] sm:min-h-0 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'daily'
                ? 'bg-[#17254A] text-white'
                : 'text-[#9AA7C7] hover:text-white'
            }`}
          >
            <Target size={14} className="text-[#22D3EE]" />
            {isRo ? 'Zilnice' : 'Daily Quests'}
            <span className="font-mono-nums text-[11px] text-[#9AA7C7]">
              {dailyClaimedCount}/{DAILY_QUESTS.length}
            </span>
            {dailyReadyCount > 0 && (
              <span className="h-2 w-2 rounded-full bg-[#F5B731]" aria-label={`${dailyReadyCount} ready`} />
            )}
          </button>

          <button
            type="button"
            onClick={() => setTab('achievements')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 min-h-[36px] sm:min-h-0 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'achievements'
                ? 'bg-[#261847] text-white'
                : 'text-[#9AA7C7] hover:text-white'
            }`}
          >
            <Trophy size={14} className="text-[#F5B731]" />
            {isRo ? 'Obiective' : 'Checklist'}
            <span className="font-mono-nums text-[11px] text-[#9AA7C7]">
              {achClaimedCount}/{ACHIEVEMENT_CHECKLIST.length}
            </span>
            {achReadyCount > 0 && (
              <span className="h-2 w-2 rounded-full bg-[#F5B731]" aria-label={`${achReadyCount} ready`} />
            )}
          </button>
        </div>
      </div>

      {/* Daily Bonus Pool Summary */}
      {tab === 'daily' && (
        <div className="rounded-xl bg-[#070C1B] border border-[#1A2542] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-[#9AA7C7]">
              {isRo ? 'Fond Bonus Zilnic:' : "Today's Bonus Pool:"}
            </span>
            <span className="font-mono-nums font-bold text-[#F5B731] inline-flex items-center gap-1">
              <Coins size={13} />
              {dailyClaimedCoins} / {dailyTotalCoins} Q-Coins
            </span>
            <span className="text-[#647499]">·</span>
            <span className="font-mono-nums font-bold text-[#22D3EE] inline-flex items-center gap-1">
              <Sparkles size={13} />
              {dailyClaimedXp} / {dailyTotalXp} XP
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {dailyReadyCount > 1 && (
              <button
                type="button"
                disabled={busyId !== null}
                onClick={() => void handleClaimAllDaily()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[34px] rounded-xl font-display font-bold text-xs text-[#050814] bg-[#F5B731] hover:bg-[#fbbf24] disabled:opacity-50 transition-colors cursor-pointer"
              >
                <Gift size={13} />
                {busyId === '__all_daily__'
                  ? isRo
                    ? 'Se revendică...'
                    : 'Claiming...'
                  : isRo
                  ? `Revendică Tot (+${dailyReadyCoins} Q)`
                  : `Claim All (+${dailyReadyCoins} Q)`}
              </button>
            )}
            <span className="font-mono-nums text-[#9AA7C7]">
              {dailyClaimedCount === DAILY_QUESTS.length
                ? isRo
                  ? 'Toate provocările completate!'
                  : 'All daily quests completed!'
                : isRo
                ? `${DAILY_QUESTS.length - dailyClaimedCount} rămase azi`
                : `${DAILY_QUESTS.length - dailyClaimedCount} remaining today`}
            </span>
          </div>
        </div>
      )}

      {banner && (
        <div
          className={`rounded-xl px-4 py-2.5 text-sm flex items-center gap-2 border animate-qv-enter ${
            banner.tone === 'err'
              ? 'bg-rose-500/12 border-rose-500/35 text-rose-200'
              : 'bg-emerald-500/12 border-emerald-500/35 text-emerald-200'
          }`}
        >
          <Sparkles size={15} className={banner.tone === 'err' ? 'text-rose-300' : 'text-[#F5B731]'} />
          <span>{banner.text}</span>
        </div>
      )}

      {/* List Content */}
      {tab === 'daily' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {dailyItems.map(({ def, localized, progress }, idx) => {
            const pct = Math.min(100, Math.round((progress.current / progress.target) * 100));
            const canClaim = progress.completed && !progress.claimed;
            const delayClass = QUEST_CARD_DELAYS[Math.min(idx, QUEST_CARD_DELAYS.length - 1)];
            return (
              <div
                key={def.id}
                className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition-colors ${delayClass} ${
                  canClaim ? 'qv-streak-badge-pulse' : 'animate-qv-badge-enter'
                } ${
                  progress.claimed
                    ? 'bg-emerald-500/8 border-emerald-500/35'
                    : canClaim
                    ? 'bg-[#101B38] border-[#F5B731]/65 qvizora-gold-glow'
                    : 'bg-[#070C1B] border-[#1A2542]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <CheckCircle2
                        size={16}
                        style={{
                          color: progress.claimed
                            ? '#10B981'
                            : canClaim
                            ? '#F5B731'
                            : '#4F6085',
                        }}
                        className="shrink-0"
                      />
                      <h3 className="font-display font-bold text-sm text-white truncate">
                        {localized.title}
                      </h3>
                    </div>
                    <p className="text-xs text-[#9AA7C7]">{localized.description}</p>
                  </div>

                  <div className="text-right shrink-0 space-y-0.5">
                    <div className="inline-flex items-center gap-1 font-mono-nums font-bold text-xs text-[#F5B731]">
                      <Coins size={12} />+{def.qCoins}
                    </div>
                    <div className="font-mono-nums text-[11px] text-[#22D3EE]">
                      +{def.xp} XP
                    </div>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-mono-nums text-[#9AA7C7]">
                      {progress.current.toLocaleString()} / {progress.target.toLocaleString()}
                    </span>
                    <span className="font-mono-nums font-semibold" style={{ color: progress.claimed ? '#10B981' : def.accent }}>
                      {pct}%
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#0F172E] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: progress.claimed ? '#10B981' : def.accent,
                      }}
                    />
                  </div>
                </div>

                {/* Action row */}
                <div className="flex items-center justify-end pt-1">
                  {progress.claimed ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400">
                      <Check size={14} />
                      {isRo ? 'Revendicat azi' : 'Claimed Today'}
                    </span>
                  ) : canClaim ? (
                    <button
                      type="button"
                      disabled={busyId !== null}
                      onClick={() => void handleClaimDaily(def.id, localized.title)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[36px] rounded-xl font-display font-bold text-xs text-[#050814] bg-[#F5B731] hover:bg-[#fbbf24] disabled:opacity-50 transition-colors cursor-pointer"
                    >
                      <Gift size={13} />
                      {busyId === def.id
                        ? isRo
                          ? 'Se revendică...'
                          : 'Claiming...'
                        : isRo
                        ? `Revendică (+${def.qCoins} Q)`
                        : `Claim (+${def.qCoins} Q)`}
                    </button>
                  ) : onStartMatch ? (
                    <button
                      type="button"
                      onClick={onStartMatch}
                      className="inline-flex items-center min-h-[34px] px-2 py-1 text-xs font-semibold text-[#22D3EE] hover:text-white transition-colors cursor-pointer"
                    >
                      {isRo ? 'Joacă un meci →' : 'Play Match →'}
                    </button>
                  ) : (
                    <span className="text-[11px] font-medium text-[#647499]">
                      {isRo ? 'În progres' : 'In Progress'}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {achievementItems.map(({ def, progress }) => {
            const pct = Math.min(100, Math.round((progress.current / progress.target) * 100));
            const canClaim = progress.completed && !progress.claimed;
            return (
              <div
                key={def.id}
                className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition-colors ${
                  progress.claimed
                    ? 'bg-emerald-500/8 border-emerald-500/35'
                    : canClaim
                    ? 'bg-[#171230] border-[#F5B731]/65 qvizora-gold-glow'
                    : 'bg-[#070C1B] border-[#1A2542]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <CheckCircle2
                        size={16}
                        style={{
                          color: progress.claimed
                            ? '#10B981'
                            : canClaim
                            ? '#F5B731'
                            : '#4F6085',
                        }}
                        className="shrink-0"
                      />
                      <h3 className="font-display font-bold text-sm text-white truncate">
                        {def.title}
                      </h3>
                    </div>
                    <p className="text-xs text-[#9AA7C7]">{def.description}</p>
                  </div>

                  <div className="text-right shrink-0 space-y-0.5">
                    <div className="inline-flex items-center gap-1 font-mono-nums font-bold text-xs text-[#F5B731]">
                      <Coins size={12} />+{def.qCoins}
                    </div>
                    <div className="font-mono-nums text-[11px] text-[#22D3EE]">
                      +{def.xp} XP
                    </div>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-mono-nums text-[#9AA7C7]">
                      {progress.current.toLocaleString()} / {progress.target.toLocaleString()}
                    </span>
                    <span className="font-mono-nums font-semibold" style={{ color: progress.claimed ? '#10B981' : def.accent }}>
                      {pct}%
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#0F172E] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: progress.claimed ? '#10B981' : def.accent,
                      }}
                    />
                  </div>
                </div>

                {/* Action row */}
                <div className="flex items-center justify-end pt-1">
                  {progress.claimed ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400">
                      <Check size={14} />
                      Completed &amp; Claimed
                    </span>
                  ) : canClaim ? (
                    <button
                      type="button"
                      disabled={busyId !== null}
                      onClick={() => void handleClaimAchievement(def.id, def.title)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl font-display font-bold text-xs text-[#050814] bg-[#F5B731] hover:bg-[#fbbf24] disabled:opacity-50 transition-colors cursor-pointer"
                    >
                      <Gift size={13} />
                      {busyId === def.id ? 'Claiming...' : 'Claim Bonus'}
                    </button>
                  ) : (
                    <span className="text-[11px] font-medium text-[#647499]">In Progress</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
