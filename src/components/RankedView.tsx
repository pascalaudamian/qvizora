import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Clock,
  Crown,
  Gift,
  Globe,
  Loader2,
  ShieldCheck,
  Swords,
  Trophy,
  X,
} from 'lucide-react';
import {
  DEFAULT_MMR,
  LEAGUE_DIVISIONS,
  getCurrentSeasonKey,
  getLeagueForMmr,
  getMsUntilSeasonEnd,
  getPromotionProgress,
  getSeasonDisplayName,
} from '../shared/competitive';
import { formatCountdownMs } from '../shared/constants';
import { getUiDict } from '../shared/i18n';
import type {
  AppLanguage,
  TriviaCategoryMeta,
  UserPublicProfile,
} from '../shared/types';
import { LeagueBadge } from './LeagueBadge';
import { soundFx } from '../lib/audio';

export interface RankedQueueStatusState {
  inQueue: boolean;
  waitMs: number;
  queueSize: number;
  ratingRange: number;
  canForceStart: boolean;
  timeoutAtMs: number;
}

interface RankedViewProps {
  profile: UserPublicProfile | null;
  categories: TriviaCategoryMeta[];
  language: AppLanguage;
  onLanguageChange: (lang: AppLanguage) => void;
  queueStatus: RankedQueueStatusState;
  rankedError: string | null;
  isSignedIn: boolean;
  onSignIn: () => void;
  onJoinQueue: (category: string) => void;
  onLeaveQueue: () => void;
  onForceStartBot: () => void;
  onClaimSeasonReward: () => Promise<void>;
  onOpenLeaderboard: () => void;
}

export const RankedView: React.FC<RankedViewProps> = ({
  profile,
  categories,
  language,
  onLanguageChange,
  queueStatus,
  rankedError,
  isSignedIn,
  onSignIn,
  onJoinQueue,
  onLeaveQueue,
  onForceStartBot,
  onClaimSeasonReward,
  onOpenLeaderboard,
}) => {
  const dict = getUiDict(language);
  const [selectedCategory, setSelectedCategory] = useState('All Categories');
  const [seasonCountdown, setSeasonCountdown] = useState(() => getMsUntilSeasonEnd());
  const [claiming, setClaiming] = useState(false);
  const [claimMsg, setClaimMsg] = useState<string | null>(null);
  const [serverRankedInfo, setServerRankedInfo] = useState<{
    queueSize: number;
    activeRankedMatches: number;
    seasonKey: string;
  } | null>(null);

  useEffect(() => {
    const t = setInterval(() => setSeasonCountdown(getMsUntilSeasonEnd()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    let active = true;
    const load = () => {
      fetch('/api/ranked/status')
        .then((r) => r.json())
        .then((d) => {
          if (active && d && typeof d.queueSize === 'number') setServerRankedInfo(d);
        })
        .catch(() => {});
    };
    load();
    const id = setInterval(load, 8000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, []);

  const mmr = profile?.mmr ?? DEFAULT_MMR;
  const leagueDef = getLeagueForMmr(mmr);
  const prog = getPromotionProgress(mmr);
  const seasonKey = getCurrentSeasonKey();
  const rankedMatches = profile?.rankedMatches ?? 0;
  const rankedWins = profile?.rankedWins ?? 0;
  const rankedLosses = profile?.rankedLosses ?? 0;
  const winRate =
    rankedMatches > 0 ? Math.round((rankedWins / rankedMatches) * 100) : 0;
  const alreadyClaimedSeason = profile?.lastSeasonClaimed === seasonKey;
  const canClaimSeason = Boolean(profile && rankedMatches >= 1 && !alreadyClaimedSeason);
  const daysLeft = Math.floor(seasonCountdown / 86_400_000);
  const remainderMs = seasonCountdown % 86_400_000;

  const handleClaim = async () => {
    if (!canClaimSeason || claiming) return;
    soundFx.playClick('primary');
    setClaiming(true);
    setClaimMsg(null);
    try {
      await onClaimSeasonReward();
      setClaimMsg(`Claimed ${leagueDef.name} Season Reward!`);
    } catch (err) {
      setClaimMsg(err instanceof Error ? err.message : 'Unable to claim reward.');
    } finally {
      setClaiming(false);
    }
  };

  const waitSec = Math.floor(queueStatus.waitMs / 1000);
  const timeoutSec = Math.max(
    0,
    Math.ceil((queueStatus.timeoutAtMs - Date.now()) / 1000)
  );

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-16">
      {/* Season & Hero Banner */}
      <section className="glass-panel-strong relative overflow-hidden rounded-3xl p-6 sm:p-8 border border-white/10">
        <div
          className="pointer-events-none absolute -top-20 -right-20 h-64 w-64 rounded-full blur-3xl opacity-25"
          style={{ background: leagueDef.color }}
        />
        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 border border-amber-400/35 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-amber-300">
                <Trophy size={12} /> {getSeasonDisplayName(seasonKey)}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-500/10 border border-cyan-400/25 px-3 py-1 text-[11px] font-mono text-cyan-200">
                <Clock size={12} /> {daysLeft}d {formatCountdownMs(remainderMs)}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-400/25 px-3 py-1 text-[11px] font-semibold text-emerald-300">
                <ShieldCheck size={12} /> {dict.arena.antiCheatProtected}
              </span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
              {dict.ranked.title}
            </h1>
            <p className="text-sm text-slate-300 max-w-2xl">
              {dict.ranked.subtitle}
            </p>
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400 pt-1">
              <span>
                In queue:{' '}
                <strong className="text-white font-mono">
                  {serverRankedInfo?.queueSize ?? queueStatus.queueSize}
                </strong>
              </span>
              <span>
                Active Ranked duels:{' '}
                <strong className="text-cyan-300 font-mono">
                  {serverRankedInfo?.activeRankedMatches ?? 0}
                </strong>
              </span>
              <button
                onClick={() => {
                  soundFx.playClick('subtle');
                  onOpenLeaderboard();
                }}
                className="inline-flex items-center min-h-[34px] py-1.5 text-cyan-300 hover:text-cyan-200 underline underline-offset-4 cursor-pointer"
              >
                View Global Top 100 →
              </button>
            </div>
          </div>

          {/* Current Standing Card */}
          <div className="rounded-2xl bg-[#070B19]/80 border border-white/10 p-5 w-full md:w-auto md:min-w-[270px] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">
                Current Tier
              </span>
              <LeagueBadge league={leagueDef.id} size="sm" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-4xl font-black text-white">
                {Math.round(mmr)}
              </span>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                MMR
              </span>
              {profile?.peakMmr && profile.peakMmr > mmr && (
                <span className="ml-auto text-[11px] font-mono text-amber-300">
                  Peak {Math.round(profile.peakMmr)}
                </span>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-[11px] text-slate-400">
                <span>{prog.next ? `To ${prog.next.name}` : 'Apex Division'}</span>
                <span className="font-mono text-slate-200">
                  {prog.next ? `${prog.mmrNeeded} MMR needed` : 'MAX TIER'}
                </span>
              </div>
              <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${prog.progressPct}%`,
                    background: `linear-gradient(90deg, ${leagueDef.color}, ${prog.next?.color || '#F5B731'})`,
                  }}
                />
              </div>
              {prog.inDemotionZone && (
                <div className="flex items-center gap-1.5 text-[11px] text-amber-300 pt-0.5">
                  <AlertTriangle size={12} /> Demotion shield low ({mmr - leagueDef.minMmr} pts above drop)
                </div>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2 pt-1 text-center">
              <div className="rounded-xl bg-white/5 py-1.5">
                <div className="font-mono text-sm font-bold text-emerald-300">{rankedWins}</div>
                <div className="text-[10px] uppercase text-slate-400">Wins</div>
              </div>
              <div className="rounded-xl bg-white/5 py-1.5">
                <div className="font-mono text-sm font-bold text-rose-300">{rankedLosses}</div>
                <div className="text-[10px] uppercase text-slate-400">Losses</div>
              </div>
              <div className="rounded-xl bg-white/5 py-1.5">
                <div className="font-mono text-sm font-bold text-cyan-300">{winRate}%</div>
                <div className="text-[10px] uppercase text-slate-400">Win Rate</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Matchmaking Controls & Queue Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 glass-panel rounded-3xl p-6 space-y-5 border border-white/10">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div>
              <h2 className="font-display text-xl font-bold text-white flex items-center gap-2">
                <Swords size={19} className="text-cyan-400" /> {dict.ranked.findMatch}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                1v1 Head-to-Head · 10 Questions · Lifelines disabled for strict competitive fairness
              </p>
            </div>
            <div className="flex items-center gap-1.5 rounded-xl bg-white/5 border border-white/10 p-1">
              <Globe size={13} className="text-slate-400 ml-1.5" />
              {(['en', 'ro'] as AppLanguage[]).map((lang) => (
                <button
                  key={lang}
                  onClick={() => {
                    soundFx.playClick('select');
                    onLanguageChange(lang);
                  }}
                  disabled={queueStatus.inQueue}
                  className={`px-3 py-1.5 min-h-[34px] min-w-[38px] rounded-lg text-xs font-bold uppercase cursor-pointer transition ${
                    language === lang
                      ? 'bg-blue-500 text-white shadow'
                      : 'text-slate-300 hover:text-white'
                  } disabled:opacity-50`}
                >
                  {lang}
                </button>
              ))}
            </div>
          </div>

          {/* Category selection */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-widest text-slate-400 mb-2">
              Preferred Category
            </label>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={queueStatus.inQueue}
                onClick={() => {
                  soundFx.playClick('select');
                  setSelectedCategory('All Categories');
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer transition ${
                  selectedCategory === 'All Categories'
                    ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                    : 'bg-white/5 border-white/10 text-slate-300 hover:border-white/25'
                } disabled:opacity-50`}
              >
                All Categories
              </button>
              {categories.slice(0, 8).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  disabled={queueStatus.inQueue}
                  onClick={() => {
                    soundFx.playClick('select');
                    setSelectedCategory(c.name);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer transition ${
                    selectedCategory === c.name
                      ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                      : 'bg-white/5 border-white/10 text-slate-300 hover:border-white/25'
                  } disabled:opacity-50`}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>

          {rankedError && (
            <div className="rounded-xl bg-rose-500/15 border border-rose-400/40 px-4 py-2.5 text-xs text-rose-200">
              {rankedError}
            </div>
          )}

          {!isSignedIn ? (
            <div className="rounded-2xl bg-blue-500/10 border border-blue-400/30 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <p className="text-sm text-slate-200">
                Sign in to track your Elo rating, league promotion, and seasonal rewards across devices.
              </p>
              <button
                onClick={() => {
                  soundFx.playClick('primary');
                  onSignIn();
                }}
                className="btn-electric shrink-0 rounded-xl px-5 py-2.5 text-sm font-bold text-white cursor-pointer"
              >
                Sign In to Queue
              </button>
            </div>
          ) : queueStatus.inQueue ? (
            <div className="rounded-2xl bg-gradient-to-br from-blue-600/20 via-indigo-600/15 to-purple-600/20 border border-cyan-400/40 p-6 space-y-4">
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <div className="flex items-center gap-3">
                  <Loader2 size={24} className="animate-spin text-cyan-300" />
                  <div>
                    <div className="font-display text-lg font-bold text-white">
                      {dict.ranked.searching}
                    </div>
                    <div className="text-xs text-slate-300 font-mono">
                      Wait {waitSec}s · Band ±{queueStatus.ratingRange} MMR · Lang {language.toUpperCase()} · Fallback in {timeoutSec}s
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => {
                    soundFx.playClick('subtle');
                    onLeaveQueue();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/5 hover:bg-white/10 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                >
                  <X size={14} /> {dict.ranked.cancelQueue}
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
                <span className="text-[11px] text-slate-300">
                  If no human challenger matches before timeout, a rated AI sparring opponent (0.45× Elo K-factor) launches automatically.
                </span>
                {queueStatus.canForceStart && (
                  <button
                    onClick={() => {
                      soundFx.playClick('primary');
                      onForceStartBot();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/45 px-4 py-2 text-xs font-bold text-amber-200 cursor-pointer"
                  >
                    <Bot size={14} /> {dict.ranked.forceStartAi}
                  </button>
                )}
              </div>
            </div>
          ) : (
            <button
              onClick={() => {
                soundFx.playClick('primary');
                onJoinQueue(selectedCategory);
              }}
              className="btn-electric w-full rounded-2xl py-4 font-display text-base font-extrabold tracking-wide text-white shadow-lg flex items-center justify-center gap-2.5 cursor-pointer"
            >
              <Swords size={20} /> {dict.ranked.findMatch} · {selectedCategory} ({language.toUpperCase()})
            </button>
          )}
        </section>

        {/* Seasonal Reward Claim Card */}
        <section className="glass-panel rounded-3xl p-6 space-y-4 border border-amber-400/20 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-amber-300">
              <Gift size={18} />
              <h3 className="font-display text-lg font-bold text-white">
                {dict.ranked.seasonRewards}
              </h3>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Complete at least 1 Ranked duel this season to claim your division reward crate and exclusive tier badge.
            </p>
            <div className="rounded-2xl bg-white/5 border border-white/10 p-4 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Your Division</span>
                <LeagueBadge league={leagueDef.id} size="xs" />
              </div>
              <div className="flex items-center justify-between text-sm font-bold">
                <span className="text-amber-300">+{leagueDef.seasonRewardCoins} Q-Coins</span>
                <span className="text-cyan-300">+{leagueDef.seasonRewardXp} XP</span>
              </div>
              <div className="text-[11px] text-slate-400 flex items-center gap-1">
                <Crown size={12} className="text-amber-400" /> Unlocks {leagueDef.name} Season Emblem
              </div>
            </div>
            {claimMsg && (
              <div className="text-xs text-emerald-300 font-semibold">{claimMsg}</div>
            )}
          </div>

          <button
            disabled={!canClaimSeason || claiming}
            onClick={handleClaim}
            className={`w-full rounded-xl py-3 text-sm font-bold transition cursor-pointer ${
              canClaimSeason
                ? 'bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 hover:brightness-110'
                : 'bg-white/5 border border-white/10 text-slate-500 cursor-not-allowed'
            }`}
          >
            {alreadyClaimedSeason
              ? 'Season Reward Claimed'
              : rankedMatches < 1
              ? 'Play 1 Ranked Match to Unlock'
              : claiming
              ? 'Claiming...'
              : `Claim ${leagueDef.name} Reward`}
          </button>
        </section>
      </div>

      {/* 5 Competitive Divisions Ladder */}
      <section className="glass-panel rounded-3xl p-6 space-y-4 border border-white/10">
        <div>
          <h3 className="font-display text-lg font-bold text-white">
            Five Competitive Divisions
          </h3>
          <p className="text-xs text-slate-400">
            Automatic promotion and demotion based on server-authoritative Elo rating (K-factor adapts for placements &amp; Elite tier).
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {LEAGUE_DIVISIONS.map((div) => {
            const isCurrent = div.id === leagueDef.id;
            return (
              <div
                key={div.id}
                className={`rounded-2xl p-4 border transition space-y-2 ${
                  isCurrent
                    ? 'bg-white/10 border-white/35 shadow-lg'
                    : 'bg-white/[0.03] border-white/10'
                }`}
                style={isCurrent ? { boxShadow: `0 0 24px ${div.glow}` } : undefined}
              >
                <div className="flex items-center justify-between gap-2">
                  <LeagueBadge league={div.id} size="xs" />
                  {isCurrent && (
                    <span className="text-[10px] font-bold uppercase text-emerald-300">You</span>
                  )}
                </div>
                <div className="font-mono text-xs text-slate-200 font-bold">
                  {div.maxMmr === null ? `${div.minMmr}+ MMR` : `${div.minMmr} – ${div.maxMmr} MMR`}
                </div>
                <p className="text-[11px] text-slate-400 leading-snug">{div.description}</p>
                <div className="pt-1 border-t border-white/10 text-[10px] font-mono text-amber-300">
                  +{div.seasonRewardCoins} Q · +{div.seasonRewardXp} XP
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
