import { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  ClipboardCheck,
  Compass,
  Gift,
  Globe,
  Lock,
  Play,
  RefreshCw,
  Timer,
  Users,
  Zap,
} from 'lucide-react';
import { DailySpinWheel } from './DailySpinWheel';
import { soundFx } from '../lib/audio';
import {
  DAILY_QUESTS,
  DIFFICULTY_CONFIG,
  ROUND_COUNT_OPTIONS,
  TIMER_PRESETS,
  TIMER_PRESET_OPTIONS,
  getClaimableRewardCount,
  getDailyQuestProgress,
  getEffectiveDailyQuestState,
  translateCategoryDescription,
  translateCategoryName,
  translateDifficulty,
} from '../shared/constants';
import { getUiDict } from '../shared/i18n';
import type {
  AppLanguage,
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

  const dict = getUiDict(language);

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
        <section className="lg:col-span-8 animate-qv-card-in">
          <div className="h-full qvizora-panel qv-panel-hover hover:border-[#2F4273] rounded-2xl p-5 sm:p-7 flex flex-col justify-between gap-5">
          <div className="space-y-2.5">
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
                  className={`animate-qv-card-in ${delayClass}`}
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
                      <span className="font-mono-nums text-emerald-300">
                        {item.playerCount}/{item.maxPlayers}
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

      {/* Daily Quests & Achievement Checklist Strip */}
      {(() => {
        if (profile && onOpenQuests) {
          const dState = getEffectiveDailyQuestState(profile.dailyQuestState);
          const completedToday = DAILY_QUESTS.filter(
            (q) => getDailyQuestProgress(q, dState).completed
          ).length;
          const claimable = getClaimableRewardCount(profile);
          const spotlightQuests = DAILY_QUESTS.slice(0, 3);
          return (
            <section className="qvizora-panel rounded-2xl p-5 space-y-4 border-[#22D3EE]/30 animate-qv-card-in [animation-delay:200ms]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="h-10 w-10 rounded-xl bg-[#22D3EE]/12 border border-[#22D3EE]/30 flex items-center justify-center shrink-0">
                    {claimable > 0 ? (
                      <Gift size={19} className="text-[#F5B731]" />
                    ) : (
                      <ClipboardCheck size={19} className="text-[#22D3EE]" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="font-display font-bold text-sm text-white flex flex-wrap items-center gap-2">
                      <span>{dict.quests.dailyTitle}</span>
                      <span className="font-mono-nums text-xs text-[#22D3EE]">
                        {completedToday}/{DAILY_QUESTS.length}
                      </span>
                      {claimable > 0 && (
                        <span className="text-xs font-bold text-[#F5B731]">
                          · {claimable} {dict.nav.rewardsReady}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#9AA7C7] truncate">{dict.quests.claimAllHint}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onOpenQuests}
                  className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-display font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    claimable > 0
                      ? 'text-[#050814] bg-[#F5B731] hover:bg-[#fbbf24]'
                      : 'text-white bg-[#101933] border border-[#2F4273] hover:border-[#22D3EE]'
                  }`}
                >
                  {claimable > 0 ? dict.quests.claimReward : dict.quests.title}
                  <ArrowRight size={14} />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-[#182341]">
                {spotlightQuests.map((q) => {
                  const prog = getDailyQuestProgress(q, dState);
                  const pct = Math.min(100, Math.round((prog.current / prog.target) * 100));
                  return (
                    <div key={q.id} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="text-white font-semibold truncate">{q.title}</span>
                        <span className="font-mono-nums text-[11px] shrink-0 text-[#9AA7C7]">
                          {prog.claimed ? dict.common.claimed : `${prog.current}/${prog.target}`}
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#0F172E] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: prog.claimed
                              ? '#10B981'
                              : prog.completed
                              ? '#F5B731'
                              : q.accent,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        }

        return (
          <section className="qvizora-panel rounded-2xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-[#1F2B4D] animate-qv-card-in [animation-delay:200ms]">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="h-10 w-10 rounded-xl bg-[#F5B731]/12 border border-[#F5B731]/30 flex items-center justify-center shrink-0">
                <ClipboardCheck size={19} className="text-[#F5B731]" />
              </div>
              <div className="min-w-0">
                <div className="font-display font-bold text-sm text-white">
                  {dict.quests.title}
                </div>
                <p className="text-xs text-[#9AA7C7]">{dict.quests.signInPrompt}</p>
              </div>
            </div>
            {onSignIn && (
              <button
                type="button"
                onClick={onSignIn}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-display font-bold text-white bg-[#101933] border border-[#2F4273] hover:border-[#F5B731] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                {dict.nav.signIn}
                <ArrowRight size={14} />
              </button>
            )}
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
    </div>
  );
}
