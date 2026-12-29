import { useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  Award,
  Coins,
  Gift,
  Home,
  Medal,
  RotateCcw,
  Share2,
  ShieldCheck,
  Sparkles,
  Swords,
  TrendingDown,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import { PlayerAvatar } from './PlayerAvatar';
import { LeagueBadge } from './LeagueBadge';
import { ShareSummaryModal } from './ShareSummaryModal';
import { QuickReactionsBar } from './QuickReactionsBar';
import { RollingNumber } from './RollingNumber';
import { VictoryConfettiCanvas, type PodiumRank } from './VictoryConfettiCanvas';
import {
  ACHIEVEMENT_BADGES,
  formatResponseTime,
  getVictoryEmoteDef,
  translateCategoryName,
} from '../shared/constants';
import { getLeagueForMmr } from '../shared/competitive';
import { getUiDict } from '../shared/i18n';
import { soundFx } from '../lib/audio';
import type {
  AppLanguage,
  PublicRoomSnapshot,
  ReactionId,
  RematchInvite,
  RoomReactionEvent,
} from '../shared/types';

interface ResultsPodiumProps {
  room: PublicRoomSnapshot;
  currentPlayerId: string;
  earnedBadges: string[];
  rewardSummary?: { xp: number; qCoins: number } | null;
  claimableRewardsCount?: number;
  rematchInvite?: RematchInvite | null;
  rematchPending?: boolean;
  language?: AppLanguage;
  reactions?: RoomReactionEvent[];
  onReact?: (reactionId: ReactionId) => void;
  onInstantRematch: () => void;
  onJoinRematch: (newRoomCode: string) => void;
  onPlayAgain: () => void;
  onBackToHub: () => void;
  onOpenLeaderboard: () => void;
  onOpenQuests?: () => void;
}

export function ResultsPodium({
  room,
  currentPlayerId,
  earnedBadges,
  rewardSummary,
  claimableRewardsCount = 0,
  rematchInvite = null,
  rematchPending = false,
  language = 'en',
  reactions = [],
  onReact,
  onInstantRematch,
  onJoinRematch,
  onPlayAgain,
  onBackToHub,
  onOpenLeaderboard,
  onOpenQuests,
}: ResultsPodiumProps) {
  const dict = getUiDict(language);
  const standings = room.standings;
  const me = standings.find((s) => s.playerId === currentPlayerId) || standings[0];
  const isHost = room.hostId === currentPlayerId || room.mode === 'solo';
  const didWin = room.mode === 'solo' ? (me?.correctCount || 0) >= 7 : me?.rank === 1;
  const humanParticipants = room.players.filter((p) => !p.isBot);
  const activeInvite =
    rematchInvite && rematchInvite.sourceRoomCode === room.roomCode
      ? rematchInvite
      : room.rematchInvite && room.rematchInvite.sourceRoomCode === room.roomCode
      ? room.rematchInvite
      : null;
  const [shareOpen, setShareOpen] = useState(false);
  const [burstKey, setBurstKey] = useState(0);
  const firstPlaceRef = useRef<HTMLDivElement | null>(null);
  const secondPlaceRef = useRef<HTMLDivElement | null>(null);
  const thirdPlaceRef = useRef<HTMLDivElement | null>(null);
  const podiumRank: PodiumRank | null =
    room.mode === 'solo'
      ? didWin
        ? 1
        : null
      : me?.rank === 1 || me?.rank === 2 || me?.rank === 3
      ? me.rank
      : null;
  const activeOriginRef =
    podiumRank === 2 ? secondPlaceRef : podiumRank === 3 ? thirdPlaceRef : firstPlaceRef;

  useEffect(() => {
    soundFx.playVictory();
    // Top 3 podium finishes trigger the multi-stage VictoryConfettiCanvas explosion.
    // Non-podium players with solid accuracy receive a lighter celebratory pop.
    if (podiumRank === null && (me?.accuracyPct || 0) >= 60) {
      const colors = ['#22D3EE', '#A855F7', '#3B82F6', '#94A3B8'];
      try {
        void confetti({
          particleCount: 48,
          spread: 62,
          startVelocity: 30,
          origin: { y: 0.58 },
          colors,
          disableForReducedMotion: true,
        });
      } catch {
        // confetti optional
      }
    }
  }, [podiumRank, me?.accuracyPct]);

  const top3 = [standings[1], standings[0], standings[2]];
  const winnerEmote = getVictoryEmoteDef(standings[0]?.victoryEmote);
  const [emoteBurstKey, setEmoteBurstKey] = useState(0);

  const replayPodiumBurst = (targetRank: PodiumRank) => {
    if (podiumRank !== targetRank) return;
    soundFx.playVictory();
    setBurstKey((k) => k + 1);
    setEmoteBurstKey((k) => k + 1);
    const burstColors =
      targetRank === 1
        ? winnerEmote.confettiColors
        : targetRank === 2
        ? ['#E2E8F0', '#38BDF8', '#22D3EE', '#FFFFFF']
        : ['#CD7F32', '#F59E0B', '#FB923C', '#FDE68A'];
    try {
      void confetti({
        particleCount: targetRank === 1 ? 38 : targetRank === 2 ? 30 : 24,
        spread: 60,
        startVelocity: 28,
        origin: { y: targetRank === 1 ? 0.42 : 0.48 },
        colors: burstColors,
        disableForReducedMotion: true,
      });
    } catch {
      // confetti optional
    }
  };
  const unlockedBadgeMeta = ACHIEVEMENT_BADGES.filter((b) => earnedBadges.includes(b.id));

  return (
    <div className="min-h-screen w-full arena-backdrop px-4 sm:px-6 py-8 flex flex-col">
      <VictoryConfettiCanvas
        active={podiumRank !== null}
        podiumRank={podiumRank ?? 1}
        burstKey={burstKey}
        originRef={activeOriginRef}
      />
      <div className="w-full max-w-4xl mx-auto flex flex-col gap-6 animate-qv-enter">
        {/* Header */}
        <header className="text-center space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#F5B731]">
            {dict.podium.matchComplete} ·{' '}
            {room.category === 'All Categories'
              ? dict.lobby.allCategoriesMix
              : translateCategoryName(room.category, language)}
          </p>
          <h1 className="font-display font-extrabold text-4xl sm:text-5xl text-white">
            {didWin ? dict.podium.victoryTitle : dict.podium.matchComplete}
          </h1>
          <p className="text-sm sm:text-base text-[#9AA7C7]">
            {standings[0]?.username} — #1 ·{' '}
            <span className="font-mono-nums font-bold text-[#F5B731]">
              <RollingNumber
                value={standings[0]?.score || 0}
                startFromZero
                delayMs={220}
                duration={1050}
                suffix={` ${dict.common.pts}`}
              />
            </span>
          </p>
        </header>

        {/* Winner Podium */}
        {standings.length >= 2 && (
          <section className="flex items-end justify-center gap-3 sm:gap-5 pt-4 pb-2">
            {top3.map((entry, idx) => {
              if (!entry) return <div key={`empty-${idx}`} className="w-28 sm:w-36" />;
              const isFirst = entry.rank === 1;
              const isSecond = entry.rank === 2;
              const isThird = entry.rank === 3;
              const isMyPodium =
                podiumRank !== null && entry.rank === podiumRank && entry.playerId === currentPlayerId;
              const slotRef = isFirst
                ? firstPlaceRef
                : isSecond
                ? secondPlaceRef
                : thirdPlaceRef;
              const heightClass = isFirst ? 'h-36 sm:h-44' : isSecond ? 'h-28 sm:h-32' : 'h-22 sm:h-26';
              const accentColor = isFirst ? '#F5B731' : isSecond ? '#CBD5E1' : '#CD7F32';
              const pedestalClass = isFirst
                ? 'qvizora-gold-glow bg-[#F5B731]/12 border-[#F5B731]/60 text-[#F5B731]'
                : isSecond
                ? isMyPodium
                  ? 'bg-slate-300/12 border-slate-300/60 text-slate-200 shadow-[0_0_24px_-8px_rgba(203,213,225,0.45)]'
                  : 'bg-[#0B1124] border-slate-400/35 text-slate-300'
                : isMyPodium
                ? 'bg-[#CD7F32]/15 border-[#CD7F32]/65 text-[#F5C69A] shadow-[0_0_24px_-8px_rgba(205,127,50,0.48)]'
                : 'bg-[#0B1124] border-[#CD7F32]/30 text-[#D79F6A]';

              return (
                <div key={entry.playerId} className="flex flex-col items-center w-28 sm:w-40">
                  <div
                    ref={slotRef}
                    className={`mb-3 flex flex-col items-center gap-1.5 relative ${isMyPodium ? 'animate-qv-pop' : ''}`}
                  >
                    {isFirst && (
                      isMyPodium ? (
                        <button
                          type="button"
                          onClick={() => replayPodiumBurst(1)}
                          aria-label={
                            language === 'ro'
                              ? `Relansează emotul ${winnerEmote.labelRo}`
                              : `Replay ${winnerEmote.labelEn} victory emote`
                          }
                          title={
                            language === 'ro'
                              ? `${winnerEmote.labelRo} · Click pentru artificii!`
                              : `${winnerEmote.labelEn} · Click to celebrate!`
                          }
                          className="relative p-1.5 rounded-full hover:scale-115 active:scale-95 transition-transform cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B731]/70"
                        >
                          <span
                            key={`podium-burst-${emoteBurstKey}`}
                            aria-hidden="true"
                            className="pointer-events-none absolute left-1/2 -top-2 text-2xl animate-qv-emote-burst"
                          >
                            {winnerEmote.emoji}
                          </span>
                          <span
                            className="inline-flex items-center justify-center text-2xl sm:text-[26px] leading-none animate-qv-emote-float drop-shadow-[0_0_12px_rgba(245,183,49,0.6)]"
                            style={{ filter: `drop-shadow(0 0 10px ${winnerEmote.accentHex}88)` }}
                          >
                            {winnerEmote.emoji}
                          </span>
                        </button>
                      ) : (
                        <span
                          className="inline-flex items-center justify-center text-2xl leading-none animate-qv-emote-float"
                          title={language === 'ro' ? winnerEmote.labelRo : winnerEmote.labelEn}
                        >
                          {winnerEmote.emoji}
                        </span>
                      )
                    )}
                    {(isSecond || isThird) && isMyPodium && (
                      <button
                        type="button"
                        onClick={() => replayPodiumBurst(isSecond ? 2 : 3)}
                        aria-label={
                          language === 'ro'
                            ? `Relansează confetti pentru locul ${entry.rank}`
                            : `Replay confetti for #${entry.rank} podium finish`
                        }
                        title={
                          language === 'ro'
                            ? `Locul #${entry.rank} · Click pentru confetti!`
                            : `#${entry.rank} Podium · Click to celebrate!`
                        }
                        className={`relative p-1.5 rounded-full hover:scale-115 active:scale-95 transition-transform cursor-pointer focus:outline-none focus-visible:ring-2 ${
                          isSecond
                            ? 'text-slate-200 focus-visible:ring-sky-300/70'
                            : 'text-[#F5C69A] focus-visible:ring-amber-400/70'
                        }`}
                      >
                        <Medal
                          size={22}
                          className="animate-qv-emote-float"
                          style={{
                            filter: isSecond
                              ? 'drop-shadow(0 0 8px rgba(56,189,248,0.65))'
                              : 'drop-shadow(0 0 8px rgba(205,127,50,0.75))',
                          }}
                        />
                      </button>
                    )}
                    <PlayerAvatar
                      username={entry.username}
                      avatarId={entry.avatarId}
                      color={entry.avatarColor}
                      frameId={entry.equippedFrame}
                      glowId={entry.avatarGlow}
                      size={isFirst ? 'lg' : 'md'}
                    />
                    <span className="font-display font-bold text-sm text-white truncate max-w-full">
                      {entry.username}
                    </span>
                    <span className="font-mono-nums font-bold text-sm" style={{ color: accentColor }}>
                      <RollingNumber
                        value={entry.score}
                        startFromZero
                        delayMs={isFirst ? 500 : isSecond ? 320 : 180}
                        duration={isFirst ? 1150 : isSecond ? 950 : 800}
                        highlightOnIncrease={isFirst}
                      />
                    </span>
                  </div>
                  <div
                    className={`w-full ${heightClass} rounded-t-2xl border flex items-start justify-center pt-4 font-display font-extrabold text-2xl sm:text-3xl ${pedestalClass}`}
                  >
                    #{entry.rank}
                  </div>
                </div>
              );
            })}
          </section>
        )}

        {/* Personal Performance KPIs */}
        {me && (
          <section className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            <div className="qvizora-panel rounded-2xl p-4">
              <div className="text-xs text-[#9AA7C7] mb-1">{dict.podium.score}</div>
              <div className="font-mono-nums font-bold text-2xl text-[#F5B731]">
                <RollingNumber
                  value={me.score}
                  startFromZero
                  delayMs={340}
                  duration={1000}
                />
              </div>
            </div>
            <div className="qvizora-panel rounded-2xl p-4">
              <div className="text-xs text-[#9AA7C7] mb-1">{dict.podium.correct}</div>
              <div className="font-mono-nums font-bold text-2xl text-white">
                {me.correctCount} / {me.totalQuestions}
              </div>
            </div>
            <div className="qvizora-panel rounded-2xl p-4">
              <div className="text-xs text-[#9AA7C7] mb-1">{dict.podium.accuracy}</div>
              <div className="font-mono-nums font-bold text-2xl text-[#22D3EE]">
                {me.accuracyPct}%
              </div>
            </div>
            <div className="qvizora-panel rounded-2xl p-4">
              <div className="text-xs text-[#9AA7C7] mb-1">{dict.podium.avgSpeed}</div>
              <div className="font-mono-nums font-bold text-2xl text-[#A855F7]">
                {formatResponseTime(me.avgResponseMs)}
              </div>
            </div>
          </section>
        )}

        {/* Ranked MMR Delta & Promotion/Demotion Banner */}
        {room.isRanked && me && typeof me.ratingDelta === 'number' && (
          <section className="qvizora-panel rounded-2xl px-5 py-4 border-cyan-400/35 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {me.ratingDelta >= 0 ? (
                <TrendingUp size={20} className="text-emerald-300" />
              ) : (
                <TrendingDown size={20} className="text-rose-300" />
              )}
              <div>
                <div className="font-display font-bold text-sm text-white flex items-center gap-2">
                  <span>
                    Ranked Rating{' '}
                    <span className={me.ratingDelta >= 0 ? 'text-emerald-300' : 'text-rose-300'}>
                      {me.ratingDelta >= 0 ? `+${me.ratingDelta}` : me.ratingDelta} MMR
                    </span>
                  </span>
                  {room.isBotMatch && (
                    <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-200">
                      AI Sparring (0.45× K)
                    </span>
                  )}
                </div>
                <div className="text-xs text-[#9AA7C7]">
                  {typeof me.ratingAfter === 'number'
                    ? `New Rating: ${Math.round(me.ratingAfter)} MMR`
                    : 'Server-verified Elo update'}
                </div>
              </div>
            </div>
            {typeof me.ratingAfter === 'number' && (
              <LeagueBadge league={getLeagueForMmr(me.ratingAfter).id} mmr={me.ratingAfter} showMmr size="md" />
            )}
          </section>
        )}

        {/* Match Rewards Banner */}
        {rewardSummary && (rewardSummary.xp > 0 || rewardSummary.qCoins > 0) && (
          <section className="qvizora-panel rounded-2xl px-5 py-4 border-[#3B82F6]/40 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-display font-bold text-sm text-white">
                Match Rewards Saved to Profile
              </span>
              {room.rewardReceipts?.[currentPlayerId] && (
                <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-300/90">
                  <ShieldCheck size={12} /> {room.rewardReceipts[currentPlayerId].receiptId}
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-4 text-sm font-mono-nums font-bold">
              <span className="inline-flex items-center gap-1.5 text-[#22D3EE]">
                <Sparkles size={15} />
                +{rewardSummary.xp} XP
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#F5B731]">
                <Coins size={15} />
                +{rewardSummary.qCoins} Q-Coins
              </span>
            </div>
          </section>
        )}

        {/* Newly Claimable Quests & Milestones Banner */}
        {claimableRewardsCount > 0 && onOpenQuests && (
          <section className="qvizora-panel rounded-2xl px-5 py-4 border-[#F5B731]/55 qvizora-gold-glow flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Gift size={18} className="text-[#F5B731] shrink-0" />
              <span className="font-display font-bold text-sm text-white">
                {claimableRewardsCount} Quest / Milestone Reward{claimableRewardsCount === 1 ? '' : 's'} Ready to Claim!
              </span>
            </div>
            <button
              type="button"
              onClick={onOpenQuests}
              className="px-4 py-2 rounded-xl font-display font-bold text-xs text-[#050814] bg-[#F5B731] hover:bg-[#fbbf24] transition-colors whitespace-nowrap cursor-pointer"
            >
              Claim Bonus Q-Coins &amp; XP
            </button>
          </section>
        )}

        {/* Newly Unlocked Badges */}
        {unlockedBadgeMeta.length > 0 && (
          <section className="qvizora-panel rounded-2xl p-5 border-[#F5B731]/40">
            <div className="flex items-center gap-2 font-display font-bold text-sm text-[#F5B731] mb-3">
              <Award size={17} />
              New Achievements Unlocked
            </div>
            <div className="flex flex-wrap gap-4">
              {unlockedBadgeMeta.map((b) => (
                <div key={b.id} className="text-sm">
                  <span className="font-semibold text-white">{b.title}</span>
                  <span className="text-[#647499]"> · {b.description}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Full Standings Table */}
        <section className="qvizora-panel rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#1F2B4D] flex items-center justify-between">
            <h2 className="font-display font-bold text-base text-white">
              {dict.podium.finalStandings}
            </h2>
            <span className="text-xs text-[#647499]">
              {standings.length} {dict.lobby.openSlots}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-[#647499] border-b border-[#1F2B4D]">
                <tr>
                  <th className="px-5 py-3 font-medium">{dict.podium.rankLabel}</th>
                  <th className="px-5 py-3 font-medium">{dict.leaderboard.player}</th>
                  <th className="px-5 py-3 font-medium text-right">{dict.podium.score}</th>
                  <th className="px-5 py-3 font-medium text-right">{dict.podium.correct}</th>
                  <th className="px-5 py-3 font-medium text-right">{dict.podium.accuracy}</th>
                  <th className="px-5 py-3 font-medium text-right">{dict.podium.avgSpeed}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#182341]">
                {standings.map((s, rowIdx) => (
                  <tr
                    key={s.playerId}
                    className={s.playerId === currentPlayerId ? 'bg-[#101933]/80' : ''}
                  >
                    <td className={`px-5 py-3.5 font-mono-nums font-bold ${s.rank === 1 ? 'text-[#F5B731]' : 'text-[#9AA7C7]'}`}>
                      #{s.rank}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <PlayerAvatar
                          username={s.username}
                          avatarId={s.avatarId}
                          color={s.avatarColor}
                          frameId={s.equippedFrame}
                          glowId={s.avatarGlow}
                          size="xs"
                        />
                        <span className="font-semibold text-white">{s.username}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono-nums font-bold text-white">
                      <RollingNumber
                        value={s.score}
                        startFromZero
                        delayMs={240 + Math.min(rowIdx, 8) * 65}
                        duration={850}
                      />
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono-nums text-[#9AA7C7]">
                      {s.correctCount}/{s.totalQuestions}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono-nums text-[#22D3EE]">
                      {s.accuracyPct}%
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono-nums text-[#9AA7C7]">
                      {formatResponseTime(s.avgResponseMs)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Live Instant Rematch Invitation Banner */}
        {activeInvite && (
          <section className="qvizora-panel rounded-2xl px-5 py-4 border-[#22D3EE]/50 flex flex-wrap items-center justify-between gap-4 animate-qv-enter">
            <div className="space-y-0.5 min-w-0">
              <div className="font-display font-bold text-sm text-white flex items-center gap-2">
                <Swords size={16} className="text-[#22D3EE] shrink-0" />
                <span>
                  {dict.podium.rematchInviteTitle} · {activeInvite.createdByName}
                </span>
              </div>
              <div className="text-xs text-[#9AA7C7] font-mono-nums">
                {activeInvite.newRoomCode}
                <span aria-hidden="true"> · </span>
                {activeInvite.joinedPlayerIds.length} / {activeInvite.invitedPlayerIds.length}
                <span aria-hidden="true"> · </span>
                {translateCategoryName(activeInvite.category, language)}
              </div>
            </div>
            <button
              type="button"
              disabled={rematchPending}
              onClick={() => onJoinRematch(activeInvite.newRoomCode)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-display font-bold text-xs text-white qvizora-gradient-btn whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 disabled:cursor-wait"
            >
              <Swords size={14} />
              {rematchPending ? dict.common.loading : dict.podium.joinRematch}
            </button>
          </section>
        )}

        {/* Quick Emoji Reactions */}
        {room.mode !== 'solo' && onReact && (
          <div className="pt-1 flex justify-center">
            <QuickReactionsBar reactions={reactions} onReact={onReact} language={language} />
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-col items-center gap-2.5 pt-2">
          <div className="flex flex-wrap items-center justify-center gap-3">
            {activeInvite ? (
              <button
                type="button"
                disabled={rematchPending}
                onClick={() => onJoinRematch(activeInvite.newRoomCode)}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-display font-bold text-sm text-white qvizora-gradient-btn whitespace-nowrap cursor-pointer disabled:opacity-60 disabled:cursor-wait"
              >
                <Swords size={16} />
                {rematchPending ? dict.common.loading : dict.podium.joinRematch}
              </button>
            ) : (
              <button
                type="button"
                disabled={rematchPending}
                onClick={onInstantRematch}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-display font-bold text-sm text-white qvizora-gradient-btn whitespace-nowrap cursor-pointer disabled:opacity-60 disabled:cursor-wait"
              >
                <Swords size={16} />
                {rematchPending ? dict.podium.rematchCreating : dict.podium.instantRematch}
              </button>
            )}
            {isHost && !activeInvite && room.mode !== 'solo' && (
              <button
                type="button"
                onClick={onPlayAgain}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl font-display font-semibold text-sm text-white bg-[#101933] border border-[#2F4273] hover:border-[#22D3EE] transition-colors whitespace-nowrap cursor-pointer"
              >
                <RotateCcw size={16} />
                {dict.podium.playAgain}
              </button>
            )}
            {me && (
              <button
                type="button"
                onClick={() => {
                  soundFx.playClick();
                  setShareOpen(true);
                }}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl font-display font-bold text-sm text-[#050814] bg-[#F5B731] hover:bg-[#fbbf24] transition-colors whitespace-nowrap cursor-pointer"
              >
                <Share2 size={16} />
                {dict.podium.shareSummary}
              </button>
            )}
            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl font-display font-semibold text-sm text-[#F5B731] bg-[#0B1124] border border-[#F5B731]/35 hover:border-[#F5B731]/70 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Trophy size={16} />
              {dict.podium.viewRankings}
            </button>
            <button
              type="button"
              onClick={onBackToHub}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl font-display font-semibold text-sm text-white bg-[#101933] border border-[#2F4273] hover:border-[#3B82F6] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Home size={16} />
              {dict.podium.backToLobby}
            </button>
          </div>
          {!activeInvite && room.mode !== 'solo' && humanParticipants.length >= 2 && (
            <p className="text-xs text-[#647499] text-center">{dict.podium.rematchHint}</p>
          )}
        </div>
      </div>

      {shareOpen && me && (
        <ShareSummaryModal
          payload={{ room, player: me, didWin, rewardSummary }}
          language={language}
          onClose={() => setShareOpen(false)}
        />
      )}
    </div>
  );
}
