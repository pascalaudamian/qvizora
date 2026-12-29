import { useCallback, useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  ArrowRight,
  CalendarCheck2,
  Check,
  ClipboardCheck,
  Clock,
  Coins,
  Compass,
  Gift,
  Globe,
  Lock,
  Play,
  RefreshCw,
  Sparkles,
  Timer,
  Users,
  Zap,
} from 'lucide-react';
import { DailyCheckInModal } from './DailyCheckInModal';
import { DailyQuestsFloatingWidget } from './DailyQuestsFloatingWidget';
import { DailySpinWheel } from './DailySpinWheel';
import { FriendsPresenceStrip } from './FriendsPresenceStrip';
import { StreakMultiplierBanner } from './StreakMultiplierBanner';
import { soundFx } from '../lib/audio';
import { claimDailyQuestReward } from '../lib/firestoreService';
import {
  DAILY_QUESTS,
  DIFFICULTY_CONFIG,
  ROUND_COUNT_OPTIONS,
  TIMER_PRESETS,
  TIMER_PRESET_OPTIONS,
  formatCountdownMs,
  getClaimableRewardCount,
  getDailyCheckInStatus,
  getDailyQuestProgress,
  getEffectiveDailyQuestState,
  translateCategoryDescription,
  translateCategoryName,
  translateDailyQuest,
  translateDifficulty,
} from '../shared/constants';
import { getUiDict } from '../shared/i18n';
import type {
  AppLanguage,
  FriendPresenceEntry,
  GameMode,
  PublicLobbyListing,
  RoundCount,
  TimerPreset,
  TriviaCategoryMeta,
  UserPublicProfile,
} from '../shared/types';

export interface CreateRoomOptions {
  isPublic?: boolean;
  questionCount?: RoundCount;
  timerPreset?: TimerPreset;
}

interface LobbyViewProps {
  categories: TriviaCategoryMeta[];
  uid?: string | null;
  profile?: UserPublicProfile | null;
  language?: AppLanguage;
  onProfileUpdated?: (next: UserPublicProfile) => void;
  onStartSolo: (category: string, options?: CreateRoomOptions) => void;
  onQuickMatch?: (category: string, options?: CreateRoomOptions) => void;
  quickMatching?: boolean;
  onCreateRoom: (mode: GameMode, category: string, options?: CreateRoomOptions) => void;
  onJoinRoom: (code: string) => void;
  onOpenQuests?: () => void;
  onSignIn?: () => void;
  friendProfiles?: UserPublicProfile[];
  presenceMap?: Record<string, FriendPresenceEntry>;
  onToggleFriend?: (friendUid: string) => Promise<void> | void;
  totalQuestionsCount: number;
  activeRoomsCount: number;
  errorBanner: string | null;
}

const ROOM_CARD_DELAYS = [
  '[animation-delay:40ms]',
  '[animation-delay:85ms]',
  '[animation-delay:130ms]',
  '[animation-delay:175ms]',
  '[animation-delay:220ms]',
  '[animation-delay:265ms]',
] as const;

const CATEGORY_CARD_DELAYS = [
  '[animation-delay:140ms]',
  '[animation-delay:175ms]',
  '[animation-delay:210ms]',
  '[animation-delay:245ms]',
  '[animation-delay:280ms]',
  '[animation-delay:315ms]',
  '[animation-delay:350ms]',
  '[animation-delay:385ms]',
  '[animation-delay:420ms]',
  '[animation-delay:455ms]',
  '[animation-delay:490ms]',
  '[animation-delay:525ms]',
] as const;

export function LobbyView({
  categories,
  uid = null,
  profile,
  language = 'en',
  onProfileUpdated,
  onStartSolo,
  onQuickMatch,
  quickMatching = false,
  onCreateRoom,
  onJoinRoom,
  onOpenQuests,
  onSignIn,
  friendProfiles = [],
  presenceMap = {},
  onToggleFriend,
  totalQuestionsCount,
  activeRoomsCount,
  errorBanner,
}: LobbyViewProps) {
  const [selectedCategory, setSelectedCategory] = useState('All Categories');
  const [roomMode, setRoomMode] = useState<GameMode>('multiplayer_classic');
  const [roundCount, setRoundCount] = useState<RoundCount>(10);
  const [timerPreset, setTimerPreset] = useState<TimerPreset>('standard');
  const [isPublic, setIsPublic] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [publicRooms, setPublicRooms] = useState<PublicLobbyListing[]>([]);
  const [loadingPublic, setLoadingPublic] = useState(false);
  const [questNowMs, setQuestNowMs] = useState(() => Date.now());
  const [busyQuestId, setBusyQuestId] = useState<string | null>(null);
  const [questBanner, setQuestBanner] = useState<{ text: string; tone: 'ok' | 'err' } | null>(null);
  const [checkInModalOpen, setCheckInModalOpen] = useState(false);

  const checkInStatus = getDailyCheckInStatus(
    profile?.lastCheckInDate,
    profile?.checkInStreak,
    new Date(questNowMs)
  );

  // Auto-open the Daily Check-In Bonus modal once per UTC day for signed-in users with an unclaimed reward
  useEffect(() => {
    if (!uid || !profile) return;
    if (!checkInStatus.canClaim) return;
    const dismissKey = `qvizora_checkin_dismissed_${uid}_${checkInStatus.todayKey}`;
    try {
      if (localStorage.getItem(dismissKey) === '1') return;
    } catch {
      // continue cleanly if storage is unavailable
    }
    const timer = window.setTimeout(() => {
      setCheckInModalOpen(true);
    }, 380);
    return () => window.clearTimeout(timer);
  }, [uid, profile, checkInStatus.canClaim, checkInStatus.todayKey]);

  const handleCloseCheckInModal = useCallback(() => {
    setCheckInModalOpen(false);
    if (uid) {
      const dismissKey = `qvizora_checkin_dismissed_${uid}_${checkInStatus.todayKey}`;
      try {
        localStorage.setItem(dismissKey, '1');
      } catch {
        // ignore storage restrictions
      }
    }
  }, [uid, checkInStatus.todayKey]);

  const dict = getUiDict(language);
  const isRo = language === 'ro';

  useEffect(() => {
    const id = window.setInterval(() => setQuestNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const flashQuest = (text: string, tone: 'ok' | 'err' = 'ok') => {
    setQuestBanner({ text, tone });
    window.setTimeout(() => setQuestBanner(null), 4500);
  };

  const handleLobbyClaimQuest = async (questId: string, title: string) => {
    if (!uid || !profile || !onProfileUpdated) return;
    setBusyQuestId(questId);
    try {
      const res = await claimDailyQuestReward(uid, profile, questId);
      onProfileUpdated(res.updatedProfile);
      soundFx.playCorrect(3);
      try {
        void confetti({
          particleCount: 50,
          spread: 65,
          origin: { y: 0.6 },
          colors: ['#F5B731', '#22D3EE', '#A855F7', '#3B82F6'],
        });
      } catch {
        // confetti optional
      }
      flashQuest(
        isRo
          ? `„${title}” revendicat: +${res.qCoinsAwarded} Q-Coins și +${res.xpAwarded} XP!`
          : `Claimed "${title}": +${res.qCoinsAwarded} Q-Coins and +${res.xpAwarded} XP!`
      );
    } catch (err) {
      flashQuest(
        err instanceof Error
          ? err.message
          : isRo
          ? 'Nu s-a putut revendica recompensa.'
          : 'Unable to claim reward.',
        'err'
      );
    } finally {
      setBusyQuestId(null);
    }
  };

  // Sequential per-quest claims respect firestore.rules canDailyQuestUpdate (+1 claimedId per write).
  const handleLobbyClaimAllQuests = async () => {
    if (!uid || !profile || !onProfileUpdated) return;
    const dState = getEffectiveDailyQuestState(profile.dailyQuestState, new Date(questNowMs));
    const ready = DAILY_QUESTS.filter((q) => {
      const p = getDailyQuestProgress(q, dState);
      return p.completed && !p.claimed;
    });
    if (ready.length === 0) return;

    setBusyQuestId('__all__');
    let current = profile;
    let totalCoins = 0;
    let totalXp = 0;
    let claimed = 0;
    try {
      for (const q of ready) {
        const res = await claimDailyQuestReward(uid, current, q.id);
        current = res.updatedProfile;
        onProfileUpdated(current);
        totalCoins += res.qCoinsAwarded;
        totalXp += res.xpAwarded;
        claimed += 1;
      }
      soundFx.playCorrect(5);
      try {
        void confetti({
          particleCount: 85,
          spread: 72,
          origin: { y: 0.58 },
          colors: ['#F5B731', '#22D3EE', '#A855F7', '#3B82F6'],
        });
      } catch {
        // confetti optional
      }
      flashQuest(
        isRo
          ? `${claimed} provocări revendicate: +${totalCoins} Q-Coins și +${totalXp} XP!`
          : `Claimed ${claimed} daily quests: +${totalCoins} Q-Coins and +${totalXp} XP!`
      );
    } catch (err) {
      flashQuest(
        err instanceof Error
          ? err.message
          : isRo
          ? 'O parte din recompense nu au putut fi revendicate.'
          : 'Some quest rewards could not be claimed.',
        'err'
      );
    } finally {
      setBusyQuestId(null);
    }
  };

  const fetchPublicLobbies = useCallback(async () => {
    setLoadingPublic(true);
    try {
      const res = await fetch('/api/rooms/public');
      if (res.ok) {
        const data = (await res.json()) as { rooms?: PublicLobbyListing[] };
        setPublicRooms(Array.isArray(data.rooms) ? data.rooms : []);
      }
    } catch {
      // non-blocking lobby poll
    } finally {
      setLoadingPublic(false);
    }
  }, []);

  useEffect(() => {
    void fetchPublicLobbies();
    const timer = window.setInterval(() => {
      void fetchPublicLobbies();
    }, 5000);
    return () => window.clearInterval(timer);
  }, [fetchPublicLobbies]);

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = joinCode.trim().toUpperCase();
    if (cleaned.length >= 4) {
      onJoinRoom(cleaned);
    }
  };

  const presetOptions: CreateRoomOptions = {
    isPublic,
    questionCount: roundCount,
    timerPreset,
  };

  const formatTimerShort = (preset: TimerPreset) =>
    language === 'ro' ? TIMER_PRESETS[preset].shortRo : TIMER_PRESETS[preset].shortEn;

  const formatTimerLabel = (preset: TimerPreset) =>
    language === 'ro' ? TIMER_PRESETS[preset].labelRo : TIMER_PRESETS[preset].labelEn;

  const categoryDisplay =
    selectedCategory === 'All Categories'
      ? dict.lobby.allCategoriesMix
      : translateCategoryName(selectedCategory, language);

  return (
    <div className="space-y-7 animate-qv-enter">
      {errorBanner && (
        <div className="rounded-xl bg-rose-500/12 border border-rose-500/40 px-4 py-3 text-sm text-rose-200">
          {errorBanner}
        </div>
      )}

      {/* Hero Action Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Primary Play Card */}
        <section className="lg:col-span-8 relative z-20 animate-qv-card-in">
          <div className="h-full qvizora-panel qv-panel-hover hover:border-[#2F4273] rounded-2xl p-5 sm:p-7 flex flex-col justify-between gap-5">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#9AA7C7]">
                <span className="text-[#22D3EE] font-semibold">{dict.lobby.liveArena}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-nums">
                  {totalQuestionsCount}+ {dict.common.questions}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-nums">
                  {activeRoomsCount} {language === 'ro' ? 'camere active' : 'active rooms'}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <DailyQuestsFloatingWidget
                  uid={uid}
                  profile={profile}
                  language={language}
                  nowMs={questNowMs}
                  busyQuestId={busyQuestId}
                  feedback={questBanner}
                  onClaimQuest={(questId, title) => void handleLobbyClaimQuest(questId, title)}
                  onClaimAll={() => void handleLobbyClaimAllQuests()}
                  onOpenFullQuests={onOpenQuests}
                  onSignIn={onSignIn}
                />
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playLobbyClick('select');
                    setCheckInModalOpen(true);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer shrink-0 ${
                    profile && checkInStatus.canClaim
                      ? 'bg-[#F5B731]/14 border-[#F5B731]/55 text-[#F5B731] hover:bg-[#F5B731]/22 qv-streak-badge-pulse'
                      : 'bg-[#080E20] border-[#1F2B4D] text-[#C8D3F0] hover:border-[#22D3EE]/60 hover:text-white'
                  }`}
                >
                  {profile && checkInStatus.canClaim ? (
                    <Gift size={13} className="shrink-0" />
                  ) : (
                    <CalendarCheck2 size={13} className="text-[#22D3EE] shrink-0" />
                  )}
                  <span>
                    {profile
                      ? checkInStatus.canClaim
                        ? `${dict.checkIn.openModalBtn} · +${checkInStatus.reward.qCoins} Q`
                        : `${dict.checkIn.claimedPill} (${checkInStatus.effectiveStreak}d)`
                      : dict.checkIn.openModalBtn}
                  </span>
                </button>
              </div>
            </div>

            <h1 className="font-display font-extrabold text-2xl sm:text-4xl text-white text-balance">
              {dict.lobby.heroTitle}
            </h1>

            <p className="text-sm text-[#9AA7C7] max-w-2xl leading-relaxed">
              {dict.lobby.heroSubtitle}
            </p>
          </div>

          {/* Compact Format Preset Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Rounds preset */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#647499]">
                {dict.lobby.roundsLabel}
              </div>
              <div className="flex items-center gap-1 p-1 bg-[#070C1B] border border-[#1F2B4D] rounded-xl">
                {ROUND_COUNT_OPTIONS.map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => {
                      soundFx.playLobbyClick('select');
                      setRoundCount(cnt);
                    }}
                    className={`flex-1 py-2 min-h-[36px] sm:py-1.5 sm:min-h-0 rounded-lg text-xs font-mono-nums font-bold transition-colors cursor-pointer ${
                      roundCount === cnt
                        ? 'bg-[#17254A] text-white'
                        : 'text-[#9AA7C7] hover:text-white'
                    }`}
                  >
                    {cnt}
                    {dict.lobby.questionsShort}
                  </button>
                ))}
              </div>
            </div>

            {/* Timer preset */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#647499] inline-flex items-center gap-1">
                <Timer size={11} />
                {dict.lobby.timerLabel}
              </div>
              <div className="flex items-center gap-1 p-1 bg-[#070C1B] border border-[#1F2B4D] rounded-xl">
                {TIMER_PRESET_OPTIONS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    title={formatTimerLabel(preset)}
                    onClick={() => {
                      soundFx.playLobbyClick('select');
                      setTimerPreset(preset);
                    }}
                    className={`flex-1 py-2 min-h-[36px] sm:py-1.5 sm:min-h-0 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      timerPreset === preset
                        ? preset === 'turbo'
                          ? 'bg-amber-500/25 text-amber-200'
                          : 'bg-[#17254A] text-white'
                        : 'text-[#9AA7C7] hover:text-white'
                    }`}
                  >
                    {formatTimerShort(preset)}
                  </button>
                ))}
              </div>
            </div>

            {/* Visibility preset */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#647499]">
                {dict.lobby.visibilityLabel}
              </div>
              <div className="flex items-center gap-1 p-1 bg-[#070C1B] border border-[#1F2B4D] rounded-xl">
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playLobbyClick('select');
                    setIsPublic(false);
                  }}
                  className={`flex-1 inline-flex items-center justify-center gap-1 py-2 min-h-[36px] sm:py-1.5 sm:min-h-0 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    !isPublic ? 'bg-[#17254A] text-white' : 'text-[#9AA7C7] hover:text-white'
                  }`}
                >
                  <Lock size={11} />
                  {dict.common.private}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playLobbyClick('select');
                    setIsPublic(true);
                  }}
                  className={`flex-1 inline-flex items-center justify-center gap-1 py-2 min-h-[36px] sm:py-1.5 sm:min-h-0 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    isPublic
                      ? 'bg-emerald-500/25 text-emerald-200'
                      : 'text-[#9AA7C7] hover:text-white'
                  }`}
                >
                  <Globe size={11} />
                  {dict.common.public}
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
            <div className="flex items-center gap-1 p-1 bg-[#070C1B] border border-[#1F2B4D] rounded-xl w-fit">
              <button
                type="button"
                onClick={() => {
                  soundFx.playLobbyClick('select');
                  setRoomMode('multiplayer_classic');
                }}
                className={`px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  roomMode === 'multiplayer_classic'
                    ? 'bg-[#17254A] text-white'
                    : 'text-[#9AA7C7] hover:text-white'
                }`}
              >
                {dict.lobby.classicRace}
              </button>
              <button
                type="button"
                onClick={() => {
                  soundFx.playLobbyClick('select');
                  setRoomMode('multiplayer_turn');
                }}
                className={`px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  roomMode === 'multiplayer_turn'
                    ? 'bg-[#261847] text-white'
                    : 'text-[#9AA7C7] hover:text-white'
                }`}
              >
                {dict.lobby.turnBased}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {onQuickMatch && (
                <button
                  type="button"
                  disabled={quickMatching}
                  onClick={() =>
                    onQuickMatch(selectedCategory, {
                      questionCount: roundCount,
                      timerPreset,
                    })
                  }
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl font-display font-bold text-sm text-[#050814] bg-gradient-to-r from-[#F5B731] via-[#FDE68A] to-[#22D3EE] hover:brightness-110 hover:scale-[1.03] hover:-translate-y-0.5 active:scale-[0.97] shadow-[0_10px_28px_-10px_rgba(245,183,49,0.65)] transition-all duration-200 ease-out whitespace-nowrap cursor-pointer disabled:opacity-75 disabled:cursor-wait disabled:hover:scale-100 disabled:hover:translate-y-0"
                >
                  <Zap
                    size={16}
                    fill="currentColor"
                    className={quickMatching ? 'animate-pulse' : ''}
                  />
                  {quickMatching ? dict.lobby.quickMatchFinding : dict.lobby.quickMatch}
                </button>
              )}
              <button
                type="button"
                onClick={() => onCreateRoom(roomMode, selectedCategory, presetOptions)}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl font-display font-bold text-sm text-white qvizora-gradient-btn hover:scale-[1.03] hover:-translate-y-0.5 active:scale-[0.97] transition-all duration-200 ease-out whitespace-nowrap cursor-pointer"
              >
                {isPublic ? <Globe size={16} /> : <Users size={16} />}
                {isPublic ? dict.lobby.createPublicRoom : dict.lobby.createRoom}
              </button>
              <button
                type="button"
                onClick={() =>
                  onStartSolo(selectedCategory, {
                    isPublic: false,
                    questionCount: roundCount,
                    timerPreset,
                  })
                }
                className="inline-flex items-center gap-2 px-4 py-3 rounded-xl font-display font-semibold text-sm text-white bg-[#101933] border border-[#2F4273] hover:border-[#22D3EE] hover:scale-[1.03] hover:-translate-y-0.5 active:scale-[0.97] transition-all duration-200 ease-out whitespace-nowrap cursor-pointer"
              >
                <Play size={15} fill="currentColor" />
                {dict.lobby.soloPractice}
              </button>
            </div>
          </div>

          {/* Progression summary */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-[#1F2B4D]">
            {(['easy', 'medium', 'hard', 'expert'] as const).map((level) => {
              const cfg = DIFFICULTY_CONFIG[level];
              return (
                <div key={level} className="text-xs">
                  <div className="font-semibold" style={{ color: cfg.color }}>
                    {translateDifficulty(level, language)}
                  </div>
                  <div className="font-mono-nums text-[#9AA7C7] mt-0.5">
                    {cfg.basePoints} {dict.common.pts}
                  </div>
                </div>
              );
            })}
          </div>
          </div>
        </section>

        {/* Join Room Card */}
        <section className="lg:col-span-4 animate-qv-card-in [animation-delay:80ms]">
          <div className="h-full qvizora-panel qv-panel-hover hover:border-[#2F4273] rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div>
            <h2 className="font-display font-bold text-xl text-white mb-2">
              {dict.lobby.joinFriend}
            </h2>
            <p className="text-sm text-[#9AA7C7] leading-relaxed">{dict.lobby.joinSubtitle}</p>
          </div>

          <form onSubmit={handleJoinSubmit} className="space-y-3">
            <input
              type="text"
              value={joinCode}
              onChange={(e) =>
                setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))
              }
              placeholder={dict.lobby.roomCodePlaceholder}
              aria-label={dict.waiting.roomCode}
              className="w-full px-4 py-3.5 rounded-xl bg-[#070C1B] border border-[#1F2B4D] focus:border-[#3B82F6] font-mono-nums font-bold text-lg tracking-[0.22em] text-white placeholder:text-[#4F6085] placeholder:tracking-normal placeholder:font-normal focus:outline-none uppercase text-center"
            />
            <button
              type="submit"
              disabled={joinCode.trim().length < 4}
              className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl font-display font-bold text-sm text-white bg-[#2563EB] hover:bg-[#3B82F6] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {dict.lobby.joinMatch}
              <ArrowRight size={16} />
            </button>
          </form>

          <div className="text-xs text-[#647499] pt-3 border-t border-[#1F2B4D] flex flex-wrap items-center gap-1.5">
            <span>{dict.lobby.selectedPrefix}:</span>
            <strong className="text-white">{categoryDisplay}</strong>
            <span aria-hidden="true">·</span>
            <span className="font-mono-nums">
              {roundCount}
              {dict.lobby.questionsShort}
            </span>
            <span aria-hidden="true">·</span>
            <span>{formatTimerShort(timerPreset)}</span>
          </div>
          </div>
        </section>
      </div>

      {/* Open Public Lobbies Browser */}
      <section className="qvizora-panel rounded-2xl p-5 sm:p-6 space-y-4 animate-qv-card-in [animation-delay:140ms]">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display font-bold text-lg text-white flex items-center gap-2">
              <Globe size={18} className="text-emerald-400 shrink-0" />
              <span className="truncate">{dict.lobby.publicLobbiesTitle}</span>
              <span className="font-mono-nums text-xs text-emerald-300 font-semibold">
                {publicRooms.length}
              </span>
            </h2>
            <p className="text-xs text-[#9AA7C7] mt-0.5">{dict.lobby.publicLobbiesSubtitle}</p>
          </div>

          <button
            type="button"
            onClick={() => void fetchPublicLobbies()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#9AA7C7] hover:text-white bg-[#0B1124] border border-[#1F2B4D] hover:border-[#3B82F6] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RefreshCw size={13} className={loadingPublic ? 'animate-spin' : ''} />
            {dict.common.refresh}
          </button>
        </div>

        {publicRooms.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#1F2B4D] bg-[#070C1B]/50 px-4 py-6 text-center text-xs text-[#647499]">
            {dict.lobby.noPublicLobbies}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {publicRooms.map((item, idx) => {
              const catLabel =
                item.packTitle ||
                (item.category === 'All Categories'
                  ? dict.lobby.allCategoriesMix
                  : translateCategoryName(item.category, language));
              const modeLabel =
                item.mode === 'multiplayer_turn' ? dict.lobby.turnBased : dict.lobby.classicRace;
              const delayClass = ROOM_CARD_DELAYS[Math.min(idx, ROOM_CARD_DELAYS.length - 1)];
              return (
                <div
                  key={item.roomCode}
                  className={`animate-qv-player-in ${delayClass}`}
                >
                  <div className="h-full rounded-xl border border-[#1F2B4D] bg-[#080E20] hover:border-[#3B82F6]/70 hover:shadow-[0_12px_28px_-14px_rgba(59,130,246,0.4)] qv-mode-card p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-nums font-bold text-sm text-white tracking-wider">
                        {item.roomCode}
                      </span>
                      <span className="text-[11px] font-semibold uppercase text-[#22D3EE]">
                        {item.language}
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-[#E2E8F0] truncate">{catLabel}</div>
                    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-[#647499]">
                      <span className="truncate max-w-[110px]">{item.hostName}</span>
                      <span aria-hidden="true">·</span>
                      <span>{modeLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-nums">
                        {item.questionCount}
                        {dict.lobby.questionsShort}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{formatTimerShort(item.timerPreset)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1.5 font-mono-nums text-emerald-300">
                        <span className="qv-ready-indicator-dot" aria-hidden="true">
                          <span className="qv-ready-indicator-halo" />
                          <span className="relative h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.9)]" />
                        </span>
                        <span>
                          {item.playerCount}/{item.maxPlayers}
                        </span>
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onJoinRoom(item.roomCode)}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg text-xs font-bold text-white bg-[#2563EB] hover:bg-[#3B82F6] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {dict.common.join}
                    <ArrowRight size={13} />
                  </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Inline Friends & Live Online Presence */}
      <FriendsPresenceStrip
        uid={uid}
        friendUids={profile?.friends || []}
        friendProfiles={friendProfiles}
        presenceMap={presenceMap}
        language={language}
        onToggleFriend={(fUid) => (onToggleFriend ? onToggleFriend(fUid) : undefined)}
        onJoinPublicRoom={onJoinRoom}
        onSignIn={() => onSignIn?.()}
      />

      {/* Daily Streak Reward Multiplier Banner */}
      <StreakMultiplierBanner
        variant="lobby"
        uid={uid}
        profile={profile}
        language={language}
        onProfileUpdated={onProfileUpdated}
        onOpenStreak={() => {
          soundFx.playLobbyClick('select');
          setCheckInModalOpen(true);
        }}
        onSignIn={onSignIn}
      />

      {/* Daily Quests & Bonus Q-Coins Panel */}
      {(() => {
        const nowDate = new Date(questNowMs);
        const dailyTotalCoins = DAILY_QUESTS.reduce((sum, q) => sum + q.qCoins, 0);
        const msUntilReset = getDailyCheckInStatus(
          profile?.lastCheckInDate,
          profile?.checkInStreak,
          nowDate
        ).msUntilNextReset;

        if (profile && onOpenQuests) {
          const dState = getEffectiveDailyQuestState(profile.dailyQuestState, nowDate);
          const questItems = DAILY_QUESTS.map((q) => ({
            def: q,
            localized: translateDailyQuest(q, language),
            prog: getDailyQuestProgress(q, dState),
          }));
          const claimedToday = questItems.filter((i) => i.prog.claimed).length;
          const claimedCoins = questItems
            .filter((i) => i.prog.claimed)
            .reduce((sum, i) => sum + i.def.qCoins, 0);
          const readyDaily = questItems.filter((i) => i.prog.completed && !i.prog.claimed);
          const readyCoins = readyDaily.reduce((sum, i) => sum + i.def.qCoins, 0);
          const totalClaimable = getClaimableRewardCount(profile, nowDate);

          return (
            <section className="qvizora-panel rounded-2xl p-5 sm:p-6 space-y-4 border-[#22D3EE]/30 animate-qv-card-in [animation-delay:200ms]">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                  <div className="h-10 w-10 rounded-xl bg-[#22D3EE]/12 border border-[#22D3EE]/30 flex items-center justify-center shrink-0">
                    {readyDaily.length > 0 ? (
                      <Gift size={19} className="text-[#F5B731]" />
                    ) : (
                      <ClipboardCheck size={19} className="text-[#22D3EE]" />
                    )}
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <div className="font-display font-bold text-sm sm:text-base text-white flex flex-wrap items-center gap-2">
                      <span>{dict.quests.dailyTitle}</span>
                      <span className="font-mono-nums text-xs text-[#22D3EE]">
                        {claimedToday}/{DAILY_QUESTS.length}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono-nums text-xs text-[#F5B731]">
                        <Coins size={12} />
                        {claimedCoins}/{dailyTotalCoins} Q
                      </span>
                      {readyDaily.length > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-[#F5B731]/15 border border-[#F5B731]/40 text-[11px] font-bold text-[#F5B731] qv-streak-badge-pulse">
                          +{readyCoins} Q {isRo ? 'disponibili' : 'ready'}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#9AA7C7] flex flex-wrap items-center gap-1.5">
                      <span>
                        {isRo
                          ? 'Finalizează provocări rapide pentru Q-Coins bonus.'
                          : 'Finish quick daily trivia challenges for bonus Q-Coins.'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 font-mono-nums text-white/90">
                        <Clock size={11} className="text-[#22D3EE]" />
                        {formatCountdownMs(msUntilReset)}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {uid && onProfileUpdated && readyDaily.length > 1 && (
                    <button
                      type="button"
                      disabled={busyQuestId !== null}
                      onClick={() => void handleLobbyClaimAllQuests()}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[38px] rounded-xl text-xs font-display font-bold text-[#050814] bg-[#F5B731] hover:bg-[#fbbf24] disabled:opacity-50 whitespace-nowrap cursor-pointer transition-colors"
                    >
                      <Gift size={14} />
                      {busyQuestId === '__all__'
                        ? isRo
                          ? 'Se revendică...'
                          : 'Claiming...'
                        : isRo
                        ? `Revendică Tot (+${readyCoins} Q)`
                        : `Claim All (+${readyCoins} Q)`}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onOpenQuests}
                    className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[38px] rounded-xl text-xs font-display font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      totalClaimable > 0 && readyDaily.length <= 1
                        ? 'text-[#050814] bg-[#F5B731] hover:bg-[#fbbf24]'
                        : 'text-white bg-[#101933] border border-[#2F4273] hover:border-[#22D3EE]'
                    }`}
                  >
                    {isRo ? 'Toate Obiectivele' : 'Full Checklist'}
                    {totalClaimable > 0 && (
                      <span className="font-mono-nums text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-black/20">
                        {totalClaimable}
                      </span>
                    )}
                    <ArrowRight size={14} />
                  </button>
                </div>
              </div>

              {questBanner && (
                <div
                  className={`rounded-xl px-4 py-2.5 text-xs sm:text-sm flex items-center gap-2 border animate-qv-enter ${
                    questBanner.tone === 'err'
                      ? 'bg-rose-500/12 border-rose-500/35 text-rose-200'
                      : 'bg-emerald-500/12 border-emerald-500/35 text-emerald-200'
                  }`}
                >
                  <Sparkles
                    size={14}
                    className={questBanner.tone === 'err' ? 'text-rose-300' : 'text-[#F5B731] shrink-0'}
                  />
                  <span>{questBanner.text}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-3 border-t border-[#182341]">
                {questItems.map(({ def, localized, prog }) => {
                  const pct = Math.min(100, Math.round((prog.current / prog.target) * 100));
                  const canClaim = prog.completed && !prog.claimed;
                  return (
                    <div
                      key={def.id}
                      className={`rounded-xl border p-3.5 flex flex-col justify-between gap-2.5 transition-colors ${
                        prog.claimed
                          ? 'bg-emerald-500/8 border-emerald-500/35'
                          : canClaim
                          ? 'bg-[#101B38] border-[#F5B731]/65 qv-streak-badge-pulse'
                          : 'bg-[#070C1B]/80 border-[#1A2542]'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-display font-bold text-white leading-snug">
                            {localized.title}
                          </span>
                          <span className="inline-flex items-center gap-0.5 font-mono-nums text-[11px] font-bold text-[#F5B731] shrink-0">
                            <Coins size={11} />+{def.qCoins}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#9AA7C7] leading-snug line-clamp-2">
                          {localized.description}
                        </p>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] font-mono-nums">
                          <span className="text-[#9AA7C7]">
                            {prog.current}/{prog.target}
                          </span>
                          <span style={{ color: prog.claimed ? '#10B981' : canClaim ? '#F5B731' : def.accent }}>
                            {pct}%
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-[#0F172E] overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${pct}%`,
                              backgroundColor: prog.claimed
                                ? '#10B981'
                                : canClaim
                                ? '#F5B731'
                                : def.accent,
                            }}
                          />
                        </div>
                        {prog.claimed ? (
                          <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400 pt-0.5">
                            <Check size={12} />
                            {dict.common.claimed}
                          </div>
                        ) : canClaim && uid && onProfileUpdated ? (
                          <button
                            type="button"
                            disabled={busyQuestId !== null}
                            onClick={() => void handleLobbyClaimQuest(def.id, localized.title)}
                            className="mt-1 w-full inline-flex items-center justify-center gap-1 py-1.5 min-h-[34px] rounded-lg text-[11px] font-display font-bold text-[#050814] bg-[#F5B731] hover:bg-[#fbbf24] disabled:opacity-50 cursor-pointer transition-colors"
                          >
                            <Gift size={12} />
                            {busyQuestId === def.id
                              ? isRo
                                ? 'Se revendică...'
                                : 'Claiming...'
                              : isRo
                              ? `Revendică +${def.qCoins} Q`
                              : `Claim +${def.qCoins} Q`}
                          </button>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        }

        return (
          <section className="qvizora-panel rounded-2xl p-5 space-y-4 border-[#1F2B4D] animate-qv-card-in [animation-delay:200ms]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="h-10 w-10 rounded-xl bg-[#F5B731]/12 border border-[#F5B731]/30 flex items-center justify-center shrink-0">
                  <ClipboardCheck size={19} className="text-[#F5B731]" />
                </div>
                <div className="min-w-0">
                  <div className="font-display font-bold text-sm sm:text-base text-white flex flex-wrap items-center gap-2">
                    <span>{dict.quests.dailyTitle}</span>
                    <span className="inline-flex items-center gap-1 font-mono-nums text-xs text-[#F5B731]">
                      <Coins size={12} />+{dailyTotalCoins} Q-Coins {isRo ? '/ zi' : '/ day'}
                    </span>
                  </div>
                  <p className="text-xs text-[#9AA7C7]">{dict.quests.signInPrompt}</p>
                </div>
              </div>
              {onSignIn && (
                <button
                  type="button"
                  onClick={onSignIn}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[38px] rounded-xl text-xs font-display font-bold text-white bg-[#101933] border border-[#2F4273] hover:border-[#F5B731] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                >
                  {dict.nav.signIn}
                  <ArrowRight size={14} />
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 pt-3 border-t border-[#182341]">
              {DAILY_QUESTS.map((q) => {
                const localized = translateDailyQuest(q, language);
                return (
                  <div
                    key={q.id}
                    className="rounded-xl border border-[#1A2542] bg-[#070C1B]/70 px-3 py-2.5 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-display font-bold text-white truncate">
                        {localized.title}
                      </span>
                      <span className="font-mono-nums text-[11px] font-bold text-[#F5B731] shrink-0">
                        +{q.qCoins} Q
                      </span>
                    </div>
                    <p className="text-[11px] text-[#647499] leading-snug line-clamp-2">
                      {localized.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })()}

      {/* Daily Luck Spin Wheel */}
      <div className="animate-qv-card-in [animation-delay:255ms]">
        <DailySpinWheel
          uid={uid}
          profile={profile || null}
          language={language}
          onProfileUpdated={onProfileUpdated || (() => undefined)}
          onSignIn={onSignIn || (() => undefined)}
        />
      </div>

      {/* Category Selection Grid */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display font-bold text-xl text-white flex items-center gap-2">
            <Compass size={20} className="text-[#22D3EE]" />
            {dict.lobby.categoriesTitle}
          </h2>
          <button
            type="button"
            onClick={() => {
              soundFx.playLobbyClick('select');
              setSelectedCategory('All Categories');
            }}
            className={`inline-flex items-center px-2.5 py-1.5 min-h-[34px] rounded-lg text-xs font-semibold transition-colors cursor-pointer hover:bg-[#101933] ${
              selectedCategory === 'All Categories'
                ? 'text-[#22D3EE]'
                : 'text-[#9AA7C7] hover:text-white'
            }`}
          >
            {dict.lobby.allCategoriesMix}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {categories.map((cat, idx) => {
            const active = selectedCategory === cat.name;
            const delayClass =
              CATEGORY_CARD_DELAYS[Math.min(idx, CATEGORY_CARD_DELAYS.length - 1)];
            return (
              <div key={cat.id} className={`animate-qv-card-in ${delayClass}`}>
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playLobbyClick('select');
                    setSelectedCategory(cat.name);
                  }}
                  className={`group w-full h-full text-left p-4 rounded-2xl border cursor-pointer qv-mode-card ${
                    active
                      ? 'bg-[#101B38] border-[#3B82F6] shadow-[0_12px_28px_-14px_rgba(59,130,246,0.5)]'
                      : 'bg-[#0B1124]/85 border-[#1F2B4D] hover:bg-[#0E1730] hover:border-[#3B82F6]/55 hover:shadow-[0_12px_28px_-14px_rgba(34,211,238,0.25)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="font-display font-bold text-sm text-white truncate">
                      {translateCategoryName(cat.name, language)}
                    </span>
                    <span
                      className="h-2 w-2 rounded-full shrink-0 transition-transform duration-200 group-hover:scale-125"
                      style={{ backgroundColor: cat.accent }}
                      aria-hidden="true"
                    />
                  </div>
                  <p className="text-xs text-[#9AA7C7] leading-relaxed line-clamp-2">
                    {translateCategoryDescription(cat.name, cat.description, language)}
                  </p>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      <DailyCheckInModal
        open={checkInModalOpen}
        uid={uid}
        profile={profile}
        language={language}
        onProfileUpdated={onProfileUpdated}
        onSignIn={onSignIn}
        onClose={handleCloseCheckInModal}
      />
    </div>
  );
}
