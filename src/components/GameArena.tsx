import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronRight,
  Clock,
  Flame,
  LogOut,
  Scissors,
  ShieldCheck,
  SlidersHorizontal,
  Swords,
  Volume2,
  VolumeX,
  XCircle,
  Zap,
} from 'lucide-react';
import { AudioSettingsModal } from './AudioSettingsModal';
import { PlayerAvatar } from './PlayerAvatar';
import { QuickReactionsBar } from './QuickReactionsBar';
import { RollingNumber } from './RollingNumber';
import {
  DIFFICULTY_CONFIG,
  LIFELINE_ITEMS,
  getQuestionProgression,
  translateCategoryName,
  translateDifficulty,
  type LifelineId,
} from '../shared/constants';
import { getUiDict } from '../shared/i18n';
import { soundFx } from '../lib/audio';
import { fireStreakCelebration, getStreakTier } from '../lib/streakEffects';
import type {
  AppLanguage,
  PublicRoomSnapshot,
  ReactionId,
  RoomReactionEvent,
} from '../shared/types';

interface GameArenaProps {
  room: PublicRoomSnapshot;
  currentPlayerId: string;
  getServerNow: () => number;
  selectedOption: number | null;
  eliminatedOptions?: number[];
  lifelines?: { fiftyFifty: number; extraTime: number };
  isSignedIn?: boolean;
  muted: boolean;
  language?: AppLanguage;
  reactions?: RoomReactionEvent[];
  onReact?: (reactionId: ReactionId) => void;
  onToggleMute: () => void;
  onSubmitAnswer: (questionIndex: number, optionIndex: number) => void;
  onUseLifeline?: (lifeline: LifelineId, questionIndex: number) => void;
  onAdvanceReveal: () => void;
  onLeave: () => void;
}

const OPTION_LABELS = ['A', 'B', 'C', 'D'] as const;

export function GameArena({
  room,
  currentPlayerId,
  getServerNow,
  selectedOption,
  eliminatedOptions = [],
  lifelines = { fiftyFifty: 0, extraTime: 0 },
  isSignedIn = false,
  muted,
  language = 'en',
  reactions = [],
  onReact,
  onToggleMute,
  onSubmitAnswer,
  onUseLifeline,
  onAdvanceReveal,
  onLeave,
}: GameArenaProps) {
  const dict = getUiDict(language);
  const [remainingMs, setRemainingMs] = useState(15000);
  const [countdownNum, setCountdownNum] = useState(3);
  const [audioOpen, setAudioOpen] = useState(false);
  const lastTickRef = useRef<number>(-1);
  const lastCountdownRef = useRef<number>(-1);
  const lastRevealQRef = useRef<number>(-1);
  const prevStreakRef = useRef<number>(0);
  const streakTimerRef = useRef<number | null>(null);
  const streakBurstCleanupRef = useRef<(() => void) | null>(null);
  const optionButtonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [celebratedQuestion, setCelebratedQuestion] = useState<{
    questionIndex: number;
    streak: number;
  } | null>(null);

  const q = room.currentQuestion;
  const diffCfg = q ? DIFFICULTY_CONFIG[q.difficulty] : DIFFICULTY_CONFIG.easy;
  const totalMs = q?.timeLimitMs || 15000;
  const me = room.players.find((p) => p.playerId === currentPlayerId);
  const isTurnMode = room.mode === 'multiplayer_turn';
  const activeTurnPlayer = isTurnMode
    ? room.players.find((p) => p.playerId === room.currentTurnPlayerId) || null
    : null;
  const isMyTurn = !isTurnMode || room.currentTurnPlayerId === currentPlayerId;
  const isLocked =
    room.status !== 'question' || selectedOption !== null || Boolean(me?.hasAnsweredCurrent) || !isMyTurn;

  // Clean up any queued streak bonus sound or confetti burst on unmount
  useEffect(() => {
    return () => {
      if (streakTimerRef.current !== null) {
        window.clearTimeout(streakTimerRef.current);
      }
      if (streakBurstCleanupRef.current) {
        streakBurstCleanupRef.current();
        streakBurstCleanupRef.current = null;
      }
    };
  }, []);

  // Smooth timer synced to authoritative server timestamps
  useEffect(() => {
    let rafId = 0;
    const tick = () => {
      const now = getServerNow();
      if (room.status === 'countdown' && room.countdownEndsAt) {
        const left = Math.max(0, room.countdownEndsAt - now);
        const num = Math.max(1, Math.ceil(left / 1000));
        setCountdownNum(num);
        if (lastCountdownRef.current !== num) {
          lastCountdownRef.current = num;
          soundFx.playCountdownTick(num === 1);
        }
      } else if (room.status === 'question' && room.questionEndsAt) {
        const left = Math.max(0, room.questionEndsAt - now);
        setRemainingMs(left);
        const wholeSec = Math.ceil(left / 1000);
        if (wholeSec > 0 && lastTickRef.current !== wholeSec) {
          if (wholeSec <= 5) {
            lastTickRef.current = wholeSec;
            soundFx.playUrgentTick(wholeSec);
          } else if (wholeSec <= 8) {
            lastTickRef.current = wholeSec;
            soundFx.playTimerTick();
          }
        }
      } else if (room.status === 'reveal') {
        setRemainingMs(0);
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [room.status, room.countdownEndsAt, room.questionEndsAt, getServerNow]);

  // Reset audio tick guards and queued celebration bursts on countdown / new question
  useEffect(() => {
    if (room.status === 'countdown') {
      lastCountdownRef.current = -1;
      setCelebratedQuestion(null);
    } else if (room.status === 'question') {
      lastTickRef.current = -1;
      prevStreakRef.current = me?.streak || 0;
      setCelebratedQuestion(null);
      if (streakBurstCleanupRef.current) {
        streakBurstCleanupRef.current();
        streakBurstCleanupRef.current = null;
      }
    }
  }, [room.status, room.currentQuestionIndex, me?.streak]);

  // Play reveal sound (fanfare at 2x+) and celebratory confetti/particle bursts at 3x+ once per question
  useEffect(() => {
    if (room.status === 'reveal' && room.reveal && lastRevealQRef.current !== room.reveal.questionIndex) {
      lastRevealQRef.current = room.reveal.questionIndex;
      const myRes = room.reveal.playerResults[currentPlayerId];
      if (myRes) {
        if (myRes.isCorrect) {
          const streak = Math.max(me?.streak || 1, 1);
          prevStreakRef.current = streak;
          soundFx.playCorrect(streak);
          if (streak >= 2) {
            if (streakTimerRef.current !== null) {
              window.clearTimeout(streakTimerRef.current);
            }
            streakTimerRef.current = window.setTimeout(() => {
              soundFx.playStreakBonus(streak);
              streakTimerRef.current = null;
            }, 190);
          }
          if (streak >= 3) {
            if (streakBurstCleanupRef.current) {
              streakBurstCleanupRef.current();
            }
            const correctBtn = optionButtonRefs.current[room.reveal.correctIndex];
            let origin = { x: 0.5, y: 0.55 };
            if (correctBtn && window.innerWidth > 0 && window.innerHeight > 0) {
              const rect = correctBtn.getBoundingClientRect();
              origin = {
                x: (rect.left + rect.width / 2) / window.innerWidth,
                y: (rect.top + rect.height / 2) / window.innerHeight,
              };
            }
            setCelebratedQuestion({ questionIndex: room.reveal.questionIndex, streak });
            streakBurstCleanupRef.current = fireStreakCelebration(streak, origin);
          }
        } else if (!isTurnMode || room.currentTurnPlayerId === currentPlayerId) {
          const brokenStreak = prevStreakRef.current;
          prevStreakRef.current = 0;
          soundFx.playWrong(brokenStreak);
        }
      }
    }
  }, [room.status, room.reveal, currentPlayerId, me?.streak, isTurnMode, room.currentTurnPlayerId]);

  // Keyboard shortcuts: 1-4 / A-D to answer, Enter to advance reveal
  useEffect(() => {
    if (audioOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (room.status === 'question' && !isLocked) {
        const keyMap: Record<string, number> = {
          '1': 0,
          '2': 1,
          '3': 2,
          '4': 3,
          a: 0,
          b: 1,
          c: 2,
          d: 3,
        };
        const idx = keyMap[e.key.toLowerCase()];
        if (idx !== undefined && !eliminatedOptions.includes(idx)) {
          e.preventDefault();
          onSubmitAnswer(room.currentQuestionIndex, idx);
        }
      } else if (room.status === 'reveal' && e.key === 'Enter' && (room.hostId === currentPlayerId || room.mode === 'solo')) {
        e.preventDefault();
        onAdvanceReveal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [audioOpen, room.status, room.currentQuestionIndex, room.hostId, room.mode, currentPlayerId, isLocked, eliminatedOptions, onSubmitAnswer, onAdvanceReveal]);

  const progressRatio = Math.max(0, Math.min(1, remainingMs / totalMs));
  const secondsDisplay = Math.ceil(remainingMs / 1000);
  const timerColor =
    secondsDisplay <= 4 ? '#F43F5E' : secondsDisplay <= 8 ? '#F5B731' : diffCfg.color;

  const myRevealResult = room.reveal?.playerResults[currentPlayerId] || null;
  const isMyRevealTurn = !isTurnMode || room.currentTurnPlayerId === currentPlayerId;
  const isMyCorrectReveal = room.status === 'reveal' && Boolean(myRevealResult?.isCorrect);
  const isMyWrongReveal =
    room.status === 'reveal' && Boolean(myRevealResult && !myRevealResult.isCorrect && isMyRevealTurn);
  const currentStreakTier = me ? getStreakTier(me.streak) : null;
  const celebratedTier =
    room.status === 'reveal' &&
    room.reveal &&
    celebratedQuestion?.questionIndex === room.reveal.questionIndex
      ? getStreakTier(celebratedQuestion.streak)
      : null;
  const totalVotes = room.reveal
    ? room.reveal.optionCounts.reduce((acc, c) => acc + c, 0)
    : 0;

  // Countdown Stage
  if (room.status === 'countdown') {
    const catLabel =
      room.category === 'All Categories'
        ? dict.lobby.allCategoriesMix
        : translateCategoryName(room.category, language);
    return (
      <div className="min-h-screen w-full arena-backdrop flex flex-col items-center justify-center p-6 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#22D3EE] mb-4">
          {catLabel} · {room.totalQuestions} {dict.common.questions}
        </p>
        <div
          key={countdownNum}
          className="animate-qv-pop font-display font-extrabold text-[110px] sm:text-[150px] leading-none qvizora-text-gradient select-none"
        >
          {countdownNum}
        </div>
        <p className="font-display font-semibold text-lg text-[#9AA7C7] mt-4">
          {dict.arena.getReady}
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full arena-backdrop flex flex-col px-4 sm:px-6 py-4 sm:py-6">
      <div className="w-full max-w-6xl mx-auto flex-1 flex flex-col gap-5">
        {/* Compact Top HUD */}
        <header className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-display font-bold text-sm sm:text-base text-white whitespace-nowrap">
              Q{room.currentQuestionIndex + 1} / {room.totalQuestions}
            </span>
            <span className="text-[#647499] hidden sm:inline">·</span>
            <span className="text-xs sm:text-sm text-[#9AA7C7] truncate">
              {room.packTitle
                ? room.packTitle
                : room.isRanked
                ? room.isBotMatch
                  ? `${dict.nav.ranked} (${dict.common.bot})`
                  : dict.nav.ranked
                : room.mode === 'solo'
                ? dict.lobby.soloPractice
                : `${room.roomCode}`}
            </span>
            {room.isRanked && (
              <span className="hidden md:inline-flex items-center gap-1 rounded-full bg-amber-500/15 border border-amber-400/35 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                <Swords size={11} /> {dict.nav.ranked}
              </span>
            )}
            <span className="hidden lg:inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-400/25 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
              <ShieldCheck size={11} /> {dict.arena.antiCheatProtected}
            </span>
            {me && me.streak >= 2 && (
              <>
                <span className="text-[#647499] hidden sm:inline">·</span>
                <span
                  key={`streak-${me.streak}`}
                  className={`inline-flex items-center gap-1 text-xs sm:text-sm font-semibold whitespace-nowrap ${
                    me.streak >= 3 ? 'animate-qv-pop' : ''
                  }`}
                  style={{ color: currentStreakTier?.accent || '#F5B731' }}
                >
                  <Flame size={14} />
                  {me.streak} {dict.arena.streakLabel}
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {me && (
              <div className="hidden sm:flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#0B1124] border border-[#1F2B4D] font-mono-nums font-bold text-sm text-[#F5B731]">
                <RollingNumber
                  value={me.score}
                  duration={680}
                  highlightOnIncrease
                  suffix={` ${dict.common.pts}`}
                />
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                soundFx.playClick('subtle');
                setAudioOpen(true);
              }}
              title={dict.audio.openSettings}
              aria-label={dict.audio.openSettings}
              aria-haspopup="dialog"
              aria-expanded={audioOpen}
              className="h-9 w-9 rounded-xl bg-[#0B1124] border border-[#1F2B4D] hover:border-[#22D3EE] text-[#9AA7C7] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <SlidersHorizontal size={15} />
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              title={muted ? dict.nav.unmute : dict.nav.mute}
              aria-label={muted ? dict.nav.unmute : dict.nav.mute}
              className="h-9 w-9 rounded-xl bg-[#0B1124] border border-[#1F2B4D] hover:border-[#3B82F6] text-[#9AA7C7] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
            </button>
            <button
              type="button"
              onClick={onLeave}
              title={dict.arena.exitMatch}
              className="h-9 px-3 rounded-xl bg-[#0B1124] border border-[#1F2B4D] hover:border-rose-500/50 text-[#9AA7C7] hover:text-white inline-flex items-center gap-1.5 text-xs font-medium transition-colors cursor-pointer"
            >
              <LogOut size={14} />
              <span className="hidden sm:inline">{dict.arena.exitMatch}</span>
            </button>
          </div>
        </header>

        {/* Difficulty Progression Bar (scales cleanly for 5 / 10 / 15 rounds) */}
        <div
          className="grid gap-1.5"
          style={{
            gridTemplateColumns: `repeat(${Math.max(1, room.totalQuestions)}, minmax(0, 1fr))`,
          }}
          aria-label="Question difficulty progression"
        >
          {getQuestionProgression(room.questionCount ?? 10)
            .slice(0, room.totalQuestions)
            .map((tier, idx) => {
              const isPast = idx < room.currentQuestionIndex;
              const isCurrent = idx === room.currentQuestionIndex;
              const color = DIFFICULTY_CONFIG[tier].color;
              return (
                <div
                  key={idx}
                  className="h-1.5 rounded-full transition-opacity"
                  style={{
                    backgroundColor: isPast || isCurrent ? color : '#1F2B4D',
                    opacity: isPast ? 0.55 : isCurrent ? 1 : 0.6,
                  }}
                  title={`Q${idx + 1}: ${translateDifficulty(tier, language)} (${DIFFICULTY_CONFIG[tier].basePoints} ${dict.common.pts})`}
                />
              );
            })}
        </div>

        {/* Main Playfield + Live Multiplayer Scoreboard */}
        <div className={`flex-1 grid gap-5 sm:gap-6 items-start ${room.mode === 'solo' ? 'grid-cols-1 max-w-4xl mx-auto w-full' : 'grid-cols-1 lg:grid-cols-12'}`}>
          {/* Question Stage */}
          <div className={`${room.mode === 'solo' ? '' : 'lg:col-span-8'} flex flex-col gap-4 sm:gap-5`}>
            {/* Timer + Question Card */}
            <section
              key={room.currentQuestionIndex}
              className={`qvizora-panel rounded-2xl p-5 sm:p-8 animate-qv-enter relative overflow-hidden transition-colors duration-300 ${
                isMyCorrectReveal
                  ? 'border-emerald-400/60! shadow-[0_0_28px_-12px_rgba(52,211,153,0.55)]'
                  : isMyWrongReveal
                  ? 'border-rose-400/60! shadow-[0_0_26px_-12px_rgba(244,63,94,0.55)]'
                  : ''
              }`}
            >
              {/* Top smooth timer bar */}
              <div className="absolute top-0 left-0 right-0 h-1 bg-[#162140]">
                <div
                  className="h-full origin-left transition-transform duration-75"
                  style={{
                    transform: `scaleX(${room.status === 'question' ? progressRatio : 0})`,
                    backgroundColor: timerColor,
                  }}
                />
              </div>

              {/* Clean unboxed metadata row */}
              <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
                <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-medium">
                  <span style={{ color: diffCfg.color }} className="font-semibold">
                    {q ? translateDifficulty(q.difficulty, language) : diffCfg.label}
                  </span>
                  <span className="text-[#647499]">·</span>
                  <span className="text-[#9AA7C7]">
                    {q ? translateCategoryName(q.category, language) : ''}
                  </span>
                  <span className="text-[#647499]">·</span>
                  <span className="text-[#F5B731] font-mono-nums">
                    {q?.basePoints} {dict.common.pts} + {dict.arena.speedBonus}
                  </span>
                </div>

                {/* Live Countdown Clock */}
                <div
                  className="inline-flex items-center gap-1.5 font-mono-nums font-bold text-lg"
                  style={{ color: room.status === 'question' ? timerColor : '#647499' }}
                >
                  <Clock size={18} />
                  {room.status === 'question' ? `${secondsDisplay}s` : dict.common.locked}
                </div>
              </div>

              {/* Turn-based spotlight banner */}
              {isTurnMode && activeTurnPlayer && (
                <div className="mb-4 flex items-center gap-2.5 text-sm font-semibold">
                  <PlayerAvatar
                    username={activeTurnPlayer.username}
                    avatarId={activeTurnPlayer.avatarId}
                    color={activeTurnPlayer.avatarColor}
                    frameId={activeTurnPlayer.equippedFrame}
                    glowId={activeTurnPlayer.avatarGlow}
                    size="xs"
                  />
                  {isMyTurn ? (
                    <span className="text-[#22D3EE]">{dict.arena.yourTurn}</span>
                  ) : (
                    <span className="text-[#9AA7C7]">
                      {dict.arena.spotlightOn}: <strong className="text-white">{activeTurnPlayer.username}</strong>
                    </span>
                  )}
                </div>
              )}

              <h2 className="font-display font-bold text-2xl sm:text-3xl leading-snug text-white text-balance">
                {q?.text}
              </h2>
            </section>

            {/* Lifeline Activity Notice & Tactical Bar */}
            {room.lastLifelineNotice &&
              getServerNow() - room.lastLifelineNotice.at < 4500 &&
              room.status === 'question' && (
                <div className="rounded-xl bg-[#0B1530] border border-[#22D3EE]/45 px-4 py-2 text-xs text-[#22D3EE] flex items-center gap-2 animate-qv-enter">
                  {room.lastLifelineNotice.lifeline === 'extraTime' ? (
                    <Clock size={14} />
                  ) : (
                    <Scissors size={14} />
                  )}
                  <span>
                    <strong className="text-white">{room.lastLifelineNotice.username}</strong>{' '}
                    {room.lastLifelineNotice.lifeline === 'extraTime'
                      ? 'activated Time Freeze (+5s added to the clock)!'
                      : 'used a lifeline.'}
                  </span>
                </div>
              )}

            {isSignedIn && onUseLifeline && room.status === 'question' && !room.isRanked && (
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#647499]">
                  {dict.arena.lifelines}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {LIFELINE_ITEMS.map((item) => {
                    const stock = lifelines[item.id] || 0;
                    const alreadyUsed = Boolean(me?.usedLifelines?.includes(item.id));
                    const disabled = isLocked || alreadyUsed || stock <= 0;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        disabled={disabled}
                        onClick={() => onUseLifeline(item.id, room.currentQuestionIndex)}
                        title={item.description}
                        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed bg-[#0B1124] border-[#233259] hover:border-[#22D3EE] text-white"
                      >
                        {item.id === 'fiftyFifty' ? (
                          <Scissors size={13} style={{ color: item.accent }} />
                        ) : (
                          <Clock size={13} style={{ color: item.accent }} />
                        )}
                        <span>
                          {item.id === 'fiftyFifty' ? dict.arena.fiftyFifty : dict.arena.extraTime}
                        </span>
                        <span className="font-mono-nums text-[#F5B731]">
                          {alreadyUsed ? dict.arena.used : `${stock}×`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Four Answer Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {q?.options.map((opt, idx) => {
                const isSelected = selectedOption === idx || myRevealResult?.selectedIndex === idx;
                const isCorrect = room.status === 'reveal' && room.reveal?.correctIndex === idx;
                const isWrongPick = room.status === 'reveal' && isSelected && !isCorrect;
                const isEliminated =
                  room.status === 'question' && eliminatedOptions.includes(idx);
                const voteCount = room.reveal?.optionCounts[idx] || 0;
                const votePct = totalVotes > 0 ? Math.round((voteCount / totalVotes) * 100) : 0;

                let borderClass = 'border-[#233259] hover:border-[#3B82F6] bg-[#0B1124]/95 hover:bg-[#101933]';
                let textClass = 'text-[#F1F5FF]';
                let keyBadgeClass = 'bg-[#131E3B] text-[#9AA7C7]';

                if (isEliminated) {
                  borderClass = 'border-[#141E38] bg-[#060A15] opacity-30';
                  textClass = 'text-[#647499] line-through';
                  keyBadgeClass = 'bg-[#0C1328] text-[#4F6085]';
                } else if (room.status === 'question' && isSelected) {
                  borderClass = 'border-[#3B82F6] bg-[#13224A]';
                  keyBadgeClass = 'bg-[#3B82F6] text-white';
                } else if (room.status === 'reveal') {
                  if (isCorrect) {
                    borderClass = myRevealResult?.isCorrect
                      ? 'border-emerald-300 bg-emerald-500/18 animate-qv-correct-pulse'
                      : 'border-emerald-400/80 bg-emerald-500/12';
                    textClass = 'text-emerald-100';
                    keyBadgeClass = 'bg-emerald-500 text-[#050814]';
                  } else if (isWrongPick) {
                    borderClass = 'border-rose-400 bg-rose-500/18 animate-qv-wrong-shake';
                    textClass = 'text-rose-100';
                    keyBadgeClass = 'bg-rose-500 text-white';
                  } else {
                    borderClass = 'border-[#1A2542] bg-[#070C1A] opacity-55';
                  }
                }

                const showStreakRing = Boolean(isCorrect && celebratedTier && myRevealResult?.isCorrect);
                const showCorrectRing = Boolean(
                  room.status === 'reveal' && isCorrect && myRevealResult?.isCorrect && !showStreakRing
                );

                return (
                  <div key={idx} className="relative">
                    {showCorrectRing && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute -inset-1 rounded-[18px] border-2 border-emerald-400/80 animate-qv-correct-ring shadow-[0_0_24px_-4px_rgba(52,211,153,0.6)]"
                      />
                    )}
                    {showStreakRing && celebratedTier && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute -inset-1 rounded-[18px] border-2 animate-qv-streak-ring"
                        style={{
                          borderColor: celebratedTier.ringColor,
                          boxShadow: `0 0 28px -4px ${celebratedTier.ringColor}`,
                        }}
                      />
                    )}
                    <button
                      ref={(el) => {
                        optionButtonRefs.current[idx] = el;
                      }}
                      type="button"
                      disabled={isLocked || isEliminated}
                      onClick={() => onSubmitAnswer(room.currentQuestionIndex, idx)}
                      className={`relative w-full overflow-hidden min-h-[68px] p-4 sm:p-5 rounded-2xl border text-left transition-all duration-150 flex items-center gap-4 group cursor-pointer disabled:cursor-default ${borderClass}`}
                    >
                      {/* Reveal bar underlay */}
                      {room.status === 'reveal' && room.mode !== 'solo' && votePct > 0 && (
                        <div
                          className="absolute inset-y-0 left-0 pointer-events-none opacity-15 origin-left transition-transform duration-300"
                          style={{
                            width: `${votePct}%`,
                            backgroundColor: isCorrect ? '#10B981' : isWrongPick ? '#F43F5E' : '#3B82F6',
                          }}
                        />
                      )}

                      <span
                        className={`relative z-10 h-10 w-10 rounded-xl font-display font-bold text-base flex items-center justify-center shrink-0 transition-colors ${keyBadgeClass}`}
                      >
                        {OPTION_LABELS[idx]}
                      </span>

                      <span className={`relative z-10 flex-1 font-medium text-base leading-snug ${textClass}`}>
                        {opt}
                      </span>

                      <div className="relative z-10 shrink-0 flex items-center gap-2">
                        {room.status === 'reveal' && room.mode !== 'solo' && voteCount > 0 && (
                          <span className="font-mono-nums text-xs text-[#9AA7C7]">{votePct}%</span>
                        )}
                        {room.status === 'reveal' && isCorrect && (
                          <CheckCircle2 size={20} className="text-emerald-400" />
                        )}
                        {room.status === 'reveal' && isWrongPick && (
                          <XCircle size={20} className="text-rose-400" />
                        )}
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Reveal feedback & explanation */}
            {room.status === 'reveal' && room.reveal && (
              <div
                className={`qvizora-panel-elevated rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  isMyCorrectReveal
                    ? 'border-emerald-400/65! animate-qv-correct-pulse'
                    : isMyWrongReveal
                    ? 'border-rose-400/65! animate-qv-panel-wrong'
                    : 'animate-qv-enter'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 font-display font-bold text-base">
                    {myRevealResult?.isCorrect ? (
                      <>
                        <span className="text-emerald-400">{dict.arena.correct}</span>
                        <span className="text-[#F5B731] font-mono-nums inline-flex items-center gap-1">
                          <Zap size={14} />
                          <RollingNumber
                            key={`award-${room.reveal.questionIndex}`}
                            value={myRevealResult.pointsAwarded}
                            startFromZero
                            duration={520}
                            prefix="+"
                            suffix={` ${dict.common.pts}`}
                          />
                        </span>
                        <span className="text-xs font-normal text-[#9AA7C7]">
                          ({myRevealResult.basePoints} + {myRevealResult.speedBonus})
                        </span>
                        {celebratedTier && celebratedQuestion && (
                          <>
                            <span className="text-[#647499]" aria-hidden="true">·</span>
                            <span
                              className="inline-flex items-center gap-1 text-sm font-semibold animate-qv-pop"
                              style={{ color: celebratedTier.accent }}
                            >
                              <Flame size={15} />
                              {celebratedTier.id === 'legendary'
                                ? dict.arena.legendary
                                : celebratedTier.id === 'unstoppable'
                                ? dict.arena.unstoppable
                                : dict.arena.hotStreak}{' '}
                              ({celebratedQuestion.streak}×)
                            </span>
                          </>
                        )}
                      </>
                    ) : isTurnMode && room.currentTurnPlayerId !== currentPlayerId ? (
                      <span className="text-[#9AA7C7]">{dict.arena.waitingTurn}</span>
                    ) : (
                      <span className="text-rose-300">
                        {myRevealResult?.selectedIndex === -1
                          ? dict.arena.timesUp
                          : dict.arena.notQuite}
                      </span>
                    )}
                  </div>
                  {room.reveal.explanation && (
                    <p className="text-sm text-[#9AA7C7] leading-relaxed">{room.reveal.explanation}</p>
                  )}
                </div>

                {(room.hostId === currentPlayerId || room.mode === 'solo') && (
                  <button
                    type="button"
                    onClick={onAdvanceReveal}
                    className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl font-display font-semibold text-sm text-white qvizora-gradient-btn whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {room.currentQuestionIndex + 1 >= room.totalQuestions
                      ? dict.arena.viewResults
                      : dict.arena.nextQuestion}
                    <ChevronRight size={16} />
                  </button>
                )}
              </div>
            )}

            {/* Quick Emoji Reactions (multiplayer only, subtle non-blocking bar) */}
            {room.mode !== 'solo' && onReact && (
              <div className="pt-1">
                <QuickReactionsBar
                  reactions={reactions}
                  onReact={onReact}
                  language={language}
                  compact
                />
              </div>
            )}
          </div>

          {/* Live Multiplayer Leaderboard */}
          {room.mode !== 'solo' && (
            <aside className="lg:col-span-4 qvizora-panel rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-base text-white">
                  {dict.arena.liveStandings}
                </h3>
                <span className="text-xs text-[#647499] font-mono-nums">
                  {room.players.filter((p) => p.hasAnsweredCurrent).length}/{room.players.length}{' '}
                  {dict.arena.answeredCount}
                </span>
              </div>

              <div className="space-y-2">
                {room.standings.map((s) => {
                  const p = room.players.find((pl) => pl.playerId === s.playerId);
                  const isActiveTurn = isTurnMode && room.currentTurnPlayerId === s.playerId;
                  return (
                    <div
                      key={s.playerId}
                      className={`flex items-center justify-between gap-3 p-3 rounded-xl border transition-colors ${
                        isActiveTurn
                          ? 'bg-[#101D3D] border-[#22D3EE]/70'
                          : s.playerId === currentPlayerId
                          ? 'bg-[#101933] border-[#3B82F6]/50'
                          : 'bg-[#080E20] border-[#1A2542]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`font-mono-nums font-bold text-xs w-5 text-center shrink-0 ${
                            s.rank === 1 ? 'text-[#F5B731]' : 'text-[#647499]'
                          }`}
                        >
                          #{s.rank}
                        </span>
                        <PlayerAvatar
                          username={s.username}
                          avatarId={s.avatarId}
                          color={s.avatarColor}
                          frameId={s.equippedFrame}
                          glowId={s.avatarGlow}
                          size="xs"
                          disconnected={p ? !p.connected : false}
                        />
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-white truncate">{s.username}</div>
                          <div className="text-[11px] text-[#647499]">
                            {p?.hasAnsweredCurrent ? 'Answered' : isActiveTurn ? 'Turn Active' : p?.connected ? 'Thinking' : 'Offline'}
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="font-mono-nums font-bold text-sm text-white">
                          <RollingNumber
                            value={s.score}
                            duration={680}
                            highlightOnIncrease
                          />
                        </div>
                        {room.status === 'reveal' && p && p.lastPointsDelta > 0 && (
                          <div className="font-mono-nums text-[11px] text-emerald-400">
                            +{p.lastPointsDelta.toLocaleString()}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </aside>
          )}
        </div>
      </div>

      <AudioSettingsModal
        open={audioOpen}
        muted={muted}
        language={language}
        onToggleMute={onToggleMute}
        onClose={() => setAudioOpen(false)}
      />
    </div>
  );
}
