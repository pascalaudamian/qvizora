import { useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  Clock,
  Coins,
  Copy,
  Crown,
  GitBranch,
  LogOut,
  Play,
  RefreshCw,
  Sparkles,
  Swords,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  XCircle,
  Zap,
} from 'lucide-react';
import { PlayerAvatar } from './PlayerAvatar';
import { SocialShareButtons } from './SocialShareButtons';
import { DIFFICULTY_CONFIG, translateCategoryName } from '../shared/constants';
import { getUiDict } from '../shared/i18n';
import { soundFx } from '../lib/audio';
import type {
  ActiveTournamentSummary,
  AppLanguage,
  PublicTournamentSnapshot,
  TournamentActiveMatchState,
  TournamentMatchSummary,
  TournamentSize,
  TriviaCategoryMeta,
} from '../shared/types';

const OPTION_LABELS = ['A', 'B', 'C', 'D'] as const;

interface TournamentViewProps {
  tournament: PublicTournamentSnapshot | null;
  currentPlayerId: string;
  categories: TriviaCategoryMeta[];
  language?: AppLanguage;
  getServerNow: () => number;
  selectedOption: number | null;
  rewardSummary?: { xp: number; qCoins: number; badges: string[] } | null;
  muted: boolean;
  errorBanner: string | null;
  onToggleMute: () => void;
  onCreateTournament: (payload: {
    name: string;
    size: TournamentSize;
    category: string;
    questionsPerMatch: number;
  }) => void;
  onJoinTournament: (code: string) => void;
  onStartTournament: () => void;
  onNextRound: () => void;
  onSubmitAnswer: (matchId: string, questionIndex: number, optionIndex: number) => void;
  onLeaveTournament: () => void;
}

export function TournamentView({
  tournament,
  currentPlayerId,
  categories,
  language = 'en',
  getServerNow,
  selectedOption,
  rewardSummary,
  muted,
  errorBanner,
  onToggleMute,
  onCreateTournament,
  onJoinTournament,
  onStartTournament,
  onNextRound,
  onSubmitAnswer,
  onLeaveTournament,
}: TournamentViewProps) {
  const dict = getUiDict(language);
  const isRo = language === 'ro';
  const [name, setName] = useState('QVIZORA Knockout Cup');
  const [size, setSize] = useState<TournamentSize>(8);
  const [category, setCategory] = useState('All Categories');
  const [questionsPerMatch, setQuestionsPerMatch] = useState(5);
  const [joinCode, setJoinCode] = useState('');
  const [openList, setOpenList] = useState<ActiveTournamentSummary[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [copied, setCopied] = useState(false);
  const [viewBracketWhilePlaying, setViewBracketWhilePlaying] = useState(false);

  const loadActiveTournaments = async () => {
    setLoadingList(true);
    try {
      const res = await fetch('/api/tournaments/active');
      if (res.ok) {
        const json = (await res.json()) as { tournaments?: ActiveTournamentSummary[] };
        setOpenList(json.tournaments || []);
      }
    } catch {
      // keep existing
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    if (tournament) return;
    void loadActiveTournaments();
    const timer = setInterval(() => void loadActiveTournaments(), 12000);
    return () => clearInterval(timer);
  }, [tournament]);

  useEffect(() => {
    if (tournament?.status === 'finished' && tournament.championId) {
      soundFx.playVictory();
      try {
        void confetti({
          particleCount: 95,
          spread: 80,
          origin: { y: 0.5 },
          colors: ['#F5B731', '#22D3EE', '#A855F7', '#3B82F6'],
        });
      } catch {
        // confetti optional
      }
    }
  }, [tournament?.status, tournament?.championId]);

  // Reset peek toggle when a new match starts
  useEffect(() => {
    if (tournament?.activeMatch) {
      setViewBracketWhilePlaying(false);
    }
  }, [tournament?.activeMatch?.matchId]);

  // ---------- 1. Tournament Hub (Create / Join / Browse) ----------
  if (!tournament) {
    return (
      <div className="space-y-8 animate-qv-enter">
        {errorBanner && (
          <div className="rounded-xl bg-rose-500/12 border border-rose-500/40 px-4 py-3 text-sm text-rose-200">
            {errorBanner}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Create Bracket Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onCreateTournament({
                name: name.trim() || 'QVIZORA Knockout Cup',
                size,
                category,
                questionsPerMatch,
              });
            }}
            className="lg:col-span-7 qvizora-panel rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-6"
          >
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs text-[#9AA7C7]">
                <span className="text-[#F5B731] font-semibold">{dict.tournaments.title}</span>
                <span aria-hidden="true">·</span>
                <span>{isRo ? '8 sau 16 Jucători' : '8 or 16 Players'}</span>
                <span aria-hidden="true">·</span>
                <span>{isRo ? 'Eliminare Directă' : 'Single Elimination'}</span>
              </div>
              <h1 className="font-display font-extrabold text-3xl text-white">
                {dict.tournaments.createTitle}
              </h1>
              <p className="text-sm text-[#9AA7C7] leading-relaxed">
                {dict.tournaments.subtitle}
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label htmlFor="t-name" className="block text-xs font-semibold text-[#9AA7C7] mb-1.5">
                  {dict.tournaments.nameLabel}
                </label>
                <input
                  id="t-name"
                  type="text"
                  maxLength={48}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-[#070C1B] border border-[#1F2B4D] focus:border-[#3B82F6] text-sm text-white focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <span className="block text-xs font-semibold text-[#9AA7C7] mb-1.5">
                    {dict.tournaments.sizeLabel}
                  </span>
                  <div className="grid grid-cols-2 gap-1 p-1 bg-[#070C1B] border border-[#1F2B4D] rounded-xl">
                    {([8, 16] as TournamentSize[]).map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          soundFx.playLobbyClick('select');
                          setSize(opt);
                        }}
                        className={`py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                          size === opt
                            ? 'bg-[#1D2B54] text-[#F5B731]'
                            : 'text-[#9AA7C7] hover:text-white'
                        }`}
                      >
                        {opt} {dict.lobby.openSlots}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label htmlFor="t-category" className="block text-xs font-semibold text-[#9AA7C7] mb-1.5">
                    {dict.common.category}
                  </label>
                  <select
                    id="t-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#070C1B] border border-[#1F2B4D] text-sm text-white focus:outline-none"
                  >
                    <option value="All Categories">{translateCategoryName('All Categories', language)}</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.name}>
                        {translateCategoryName(c.name, language)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="t-qcount" className="block text-xs font-semibold text-[#9AA7C7] mb-1.5">
                    {isRo ? 'Întrebări / Duel' : 'Questions / Match'}
                  </label>
                  <select
                    id="t-qcount"
                    value={questionsPerMatch}
                    onChange={(e) => setQuestionsPerMatch(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#070C1B] border border-[#1F2B4D] text-sm text-white focus:outline-none"
                  >
                    <option value={3}>3 {dict.common.questions} (Sprint)</option>
                    <option value={5}>5 {dict.common.questions} (Standard)</option>
                    <option value={7}>7 {dict.common.questions} ({isRo ? 'Finală' : 'Championship'})</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[#1F2B4D]">
              <div className="text-xs text-[#647499]">
                {size === 8
                  ? isRo
                    ? '3 Runde: Sferturi → Semifinale → Finală'
                    : '3 Rounds: Quarterfinals → Semifinals → Final'
                  : isRo
                  ? '4 Runde: Optimi → Sferturi → Semifinale → Finală'
                  : '4 Rounds: Round of 16 → QF → SF → Final'}
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-display font-bold text-sm text-white qvizora-gradient-btn whitespace-nowrap cursor-pointer"
              >
                <GitBranch size={16} />
                {dict.tournaments.createBtn} ({size})
              </button>
            </div>
          </form>

          {/* Join by Code */}
          <section className="lg:col-span-5 qvizora-panel rounded-2xl p-6 flex flex-col justify-between gap-6">
            <div className="space-y-2">
              <h2 className="font-display font-bold text-xl text-white">{dict.tournaments.joinTitle}</h2>
              <p className="text-sm text-[#9AA7C7] leading-relaxed">
                {isRo
                  ? 'Ai un cod de 6 caractere? Introdu-l mai jos pentru a intra înainte de start.'
                  : 'Got a 6-character bracket invite code? Enter it below to claim your seed before kickoff.'}
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (joinCode.trim().length >= 4) onJoinTournament(joinCode.trim().toUpperCase());
              }}
              className="space-y-3"
            >
              <input
                type="text"
                value={joinCode}
                onChange={(e) =>
                  setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))
                }
                placeholder={dict.tournaments.codePlaceholder}
                aria-label={dict.tournaments.codePlaceholder}
                className="w-full px-4 py-3.5 rounded-xl bg-[#070C1B] border border-[#1F2B4D] focus:border-[#F5B731] font-mono-nums font-bold text-lg tracking-[0.22em] text-white placeholder:text-[#4F6085] placeholder:tracking-normal placeholder:font-normal focus:outline-none uppercase text-center"
              />
              <button
                type="submit"
                disabled={joinCode.trim().length < 4}
                className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl font-display font-bold text-sm text-[#050814] bg-[#F5B731] hover:bg-[#fbbf24] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                {dict.tournaments.joinBtn}
                <ArrowRight size={16} />
              </button>
            </form>

            <div className="text-xs text-[#647499] pt-3 border-t border-[#1F2B4D]">
              {isRo
                ? 'Departajare: Scor mai mare → Mai multe corecte → Viteză mai bună.'
                : 'Tie-breaker: Higher score → More correct answers → Faster response speed.'}
            </div>
          </section>
        </div>

        {/* Open Live Tournaments List */}
        <section className="qvizora-panel rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#1F2B4D] flex items-center justify-between">
            <h2 className="font-display font-bold text-base text-white flex items-center gap-2">
              <Trophy size={17} className="text-[#F5B731]" />
              {dict.tournaments.activeTitle} ({openList.length})
            </h2>
            <button
              type="button"
              onClick={() => {
                soundFx.playLobbyClick('default');
                void loadActiveTournaments();
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[34px] rounded-lg text-xs font-semibold text-[#9AA7C7] hover:text-white hover:bg-[#101933] transition-colors cursor-pointer"
            >
              <RefreshCw size={13} className={loadingList ? 'animate-spin' : ''} />
              {dict.common.refresh}
            </button>
          </div>
          {openList.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#9AA7C7]">
              {dict.tournaments.noActive}
            </div>
          ) : (
            <div className="divide-y divide-[#182341]">
              {openList.map((item) => (
                <div
                  key={item.tournamentCode}
                  className="p-4 flex flex-wrap items-center justify-between gap-4 hover:bg-[#0D152C]"
                >
                  <div className="space-y-0.5">
                    <div className="font-display font-bold text-sm text-white flex items-center gap-2">
                      <span>{item.name}</span>
                      <span className="font-mono-nums text-xs text-[#22D3EE]">
                        {item.tournamentCode}
                      </span>
                    </div>
                    <div className="text-xs text-[#9AA7C7]">
                      <span>{translateCategoryName(item.category, language)}</span>
                      <span aria-hidden="true"> · </span>
                      <span className="font-mono-nums">
                        {item.playerCount}/{item.size} {dict.lobby.openSlots}
                      </span>
                      <span aria-hidden="true"> · </span>
                      <span className="capitalize">{item.status.replace('_', ' ')}</span>
                    </div>
                  </div>
                  {item.status === 'waiting' && (
                    <button
                      type="button"
                      onClick={() => onJoinTournament(item.tournamentCode)}
                      className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#2563EB] hover:bg-[#3B82F6] transition-colors cursor-pointer"
                    >
                      {dict.common.join}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    );
  }

  // ---------- 2. Active Head-to-Head Match Duel Arena ----------
  if (tournament.activeMatch && !viewBracketWhilePlaying) {
    return (
      <TournamentMatchArena
        tournament={tournament}
        match={tournament.activeMatch}
        currentPlayerId={currentPlayerId}
        getServerNow={getServerNow}
        selectedOption={selectedOption}
        muted={muted}
        onToggleMute={onToggleMute}
        onSubmitAnswer={onSubmitAnswer}
        onShowBracket={() => setViewBracketWhilePlaying(true)}
      />
    );
  }

  const isHost = tournament.hostId === currentPlayerId;
  const champion = tournament.championId
    ? tournament.players.find((p) => p.playerId === tournament.championId) || null
    : null;
  const runnerUp = tournament.runnerUpId
    ? tournament.players.find((p) => p.playerId === tournament.runnerUpId) || null
    : null;

  const handleCopyCode = async () => {
    soundFx.playLobbyClick('default');
    try {
      await navigator.clipboard.writeText(tournament.tournamentCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  // ---------- 3. Waiting Room OR Live Bracket View OR Champion View ----------
  return (
    <div className="min-h-screen w-full arena-backdrop px-4 sm:px-6 py-6 flex flex-col">
      <div className="w-full max-w-7xl mx-auto flex-1 flex flex-col gap-6">
        {/* Top bar */}
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2 text-xs text-[#9AA7C7]">
              <span className="text-[#F5B731] font-semibold">
                {tournament.size}-{isRo ? 'Jucători' : 'Player'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{translateCategoryName(tournament.category, language)}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-nums">{tournament.questionsPerMatch} {dict.lobby.questionsShort} / Duel</span>
            </div>
            <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-white">
              {tournament.name}
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            {tournament.activeMatch && (
              <button
                type="button"
                onClick={() => {
                  soundFx.playLobbyClick('default');
                  setViewBracketWhilePlaying(false);
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-white qvizora-gradient-btn cursor-pointer"
              >
                <Swords size={15} />
                {isRo ? 'Înapoi la duel' : 'Return to Live Match'}
              </button>
            )}
            <button
              type="button"
              onClick={onLeaveTournament}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold text-[#9AA7C7] hover:text-white bg-[#0B1124] border border-[#1F2B4D] hover:border-rose-500/50 transition-colors cursor-pointer"
            >
              <LogOut size={14} />
              {dict.tournaments.leaveBtn}
            </button>
          </div>
        </header>

        {errorBanner && (
          <div className="rounded-xl bg-rose-500/12 border border-rose-500/40 px-4 py-2.5 text-sm text-rose-200">
            {errorBanner}
          </div>
        )}

        {/* Champion Celebration Banner */}
        {tournament.status === 'finished' && champion && (
          <section className="qvizora-panel rounded-2xl p-6 sm:p-8 qvizora-gold-glow border-[#F5B731]/60 flex flex-col sm:flex-row items-center justify-between gap-6 animate-qv-enter">
            <div className="flex items-center gap-5">
              <div className="relative">
                <PlayerAvatar
                  username={champion.username}
                  avatarId={champion.avatarId}
                  color={champion.avatarColor}
                  frameId={champion.equippedFrame}
                  size="lg"
                />
                <span className="absolute -top-2 -right-2 h-7 w-7 rounded-full bg-[#F5B731] text-[#050814] flex items-center justify-center shadow">
                  <Crown size={15} />
                </span>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#F5B731]">
                  Tournament Champion
                </p>
                <h2 className="font-display font-extrabold text-3xl text-white">
                  {champion.username}
                </h2>
                <p className="text-sm text-[#9AA7C7] mt-0.5">
                  <span className="font-mono-nums text-white font-semibold">
                    {champion.totalPoints.toLocaleString()} pts
                  </span>
                  {runnerUp ? ` · Runner-up: ${runnerUp.username}` : ''}
                </p>
                {rewardSummary && (
                  <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs font-mono-nums font-bold">
                    <span className="inline-flex items-center gap-1 text-[#22D3EE]">
                      <Sparkles size={13} />
                      +{rewardSummary.xp} XP
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#F5B731]">
                      <Coins size={13} />
                      +{rewardSummary.qCoins} Q-Coins
                    </span>
                    {rewardSummary.badges.includes('tournament-champ') && (
                      <span className="inline-flex items-center gap-1 text-[#F5B731]">
                        <Award size={13} />
                        Bracket Champion Badge Unlocked
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
            <div className="flex flex-col items-center sm:items-end gap-3 shrink-0">
              <button
                type="button"
                onClick={onLeaveTournament}
                className="px-6 py-3 rounded-xl font-display font-bold text-sm text-[#050814] bg-[#F5B731] hover:bg-[#fbbf24] transition-colors whitespace-nowrap cursor-pointer"
              >
                Back to Tournaments
              </button>
              <SocialShareButtons
                compact
                title={`${tournament.name} — Tournament Champion: ${champion.username}!`}
                text={`🏆 QVIZORA Tournament Complete — ${tournament.name}\n👑 Champion: ${champion.username} (${champion.totalPoints.toLocaleString()} pts)${runnerUp ? ` · Runner-up: ${runnerUp.username}` : ''}\nTHINK FAST. PLAY SMART. WIN BIG.`}
              />
            </div>
          </section>
        )}

        {/* Waiting Room Lobby */}
        {tournament.status === 'waiting' && (
          <div className="space-y-6">
            <section className="qvizora-panel rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#22D3EE] mb-1">
                  Tournament Invite Code
                </p>
                <div className="flex items-center gap-4">
                  <span className="font-mono-nums font-bold text-4xl sm:text-5xl tracking-[0.22em] text-white">
                    {tournament.tournamentCode}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopyCode()}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#101933] border border-[#2F4273] hover:border-[#22D3EE] cursor-pointer"
                  >
                    {copied ? <Check size={16} className="text-emerald-400" /> : <Copy size={16} />}
                    {copied ? 'Copied' : 'Copy Code'}
                  </button>
                </div>
                <p className="text-sm text-[#9AA7C7] mt-2">
                  Start anytime with 2 or more players — empty seeds convert automatically into balanced BYEs.
                </p>
              </div>

              <div className="flex flex-col items-center md:items-end gap-3 shrink-0">
                <div className="inline-flex items-center gap-2 text-sm text-white font-mono-nums">
                  <Users size={16} className="text-[#3B82F6]" />
                  {tournament.players.length} / {tournament.size} Seeds Filled
                </div>
                {isHost ? (
                  <button
                    type="button"
                    disabled={tournament.players.length < 2}
                    onClick={onStartTournament}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-display font-bold text-sm text-white qvizora-gradient-btn disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <Play size={16} fill="currentColor" />
                    {dict.tournaments.startBtn}
                  </button>
                ) : (
                  <span className="text-xs text-[#9AA7C7]">{dict.waiting.waitingHost}</span>
                )}
              </div>
            </section>

            {/* Seed slots grid */}
            <section className="qvizora-panel rounded-2xl p-6">
              <h2 className="font-display font-bold text-base text-white mb-4">
                Registered Seeds ({tournament.players.length}/{tournament.size})
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {Array.from({ length: tournament.size }).map((_, i) => {
                  const seedNum = i + 1;
                  const p = tournament.players.find((pl) => pl.seed === seedNum);
                  return p ? (
                    <div
                      key={p.playerId}
                      className={`flex items-center gap-3 p-3 rounded-xl border ${
                        p.playerId === currentPlayerId
                          ? 'bg-[#101933] border-[#3B82F6]/60'
                          : 'bg-[#080E20] border-[#1F2B4D]'
                      }`}
                    >
                      <span className="font-mono-nums text-xs font-bold text-[#647499] w-6">
                        #{seedNum}
                      </span>
                      <PlayerAvatar
                        username={p.username}
                        avatarId={p.avatarId}
                        color={p.avatarColor}
                        frameId={p.equippedFrame}
                        size="sm"
                        isHost={p.isHost}
                        disconnected={!p.connected}
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-white truncate">{p.username}</div>
                        <div className="text-[11px] text-[#647499]">
                          {p.connected ? 'Ready' : 'Offline'}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div
                      key={`open-${seedNum}`}
                      className="flex items-center gap-3 p-3 rounded-xl border border-dashed border-[#1F2B4D] bg-[#050814]/40"
                    >
                      <span className="font-mono-nums text-xs text-[#4F6085] w-6">#{seedNum}</span>
                      <span className="text-xs text-[#4F6085]">Open seed (BYE if empty)</span>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* Round Complete Bar */}
        {tournament.status === 'round_complete' && (
          <section className="qvizora-panel-elevated rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 border-[#3B82F6]/50">
            <div>
              <div className="font-display font-bold text-base text-white">
                {tournament.roundNames[tournament.currentRoundIndex]} Complete!
              </div>
              <div className="text-xs text-[#9AA7C7]">
                Next up: {tournament.roundNames[tournament.currentRoundIndex + 1]}
              </div>
            </div>
            {isHost ? (
              <button
                type="button"
                onClick={onNextRound}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl font-display font-bold text-sm text-white qvizora-gradient-btn cursor-pointer"
              >
                {dict.tournaments.nextRoundBtn}
                <ArrowRight size={16} />
              </button>
            ) : (
              <span className="text-xs text-[#9AA7C7]">
                {dict.waiting.waitingHost}
              </span>
            )}
          </section>
        )}

        {/* Live Multi-Round Knockout Bracket Tree */}
        {tournament.status !== 'waiting' && (
          <section className="qvizora-panel rounded-2xl p-5 sm:p-6 overflow-x-auto">
            <div className="flex items-stretch gap-6 min-w-[720px]">
              {tournament.rounds.map((roundMatches, rIdx) => {
                const isCurrentRound =
                  tournament.status === 'in_progress' && tournament.currentRoundIndex === rIdx;
                return (
                  <div key={rIdx} className="flex-1 min-w-[210px] flex flex-col">
                    <div className="flex items-center justify-between mb-4 pb-2 border-b border-[#1F2B4D]">
                      <span
                        className={`font-display font-bold text-xs uppercase tracking-[0.14em] ${
                          isCurrentRound ? 'text-[#22D3EE]' : 'text-[#9AA7C7]'
                        }`}
                      >
                        {tournament.roundNames[rIdx]}
                      </span>
                      <span className="text-[11px] font-mono-nums text-[#647499]">
                        {roundMatches.length} {roundMatches.length === 1 ? 'Match' : 'Matches'}
                      </span>
                    </div>

                    <div className="flex-1 flex flex-col justify-around gap-4">
                      {roundMatches.map((m) => (
                        <BracketMatchCard
                          key={m.matchId}
                          match={m}
                          currentPlayerId={currentPlayerId}
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

function BracketMatchCard({
  match,
  currentPlayerId,
}: {
  match: TournamentMatchSummary;
  currentPlayerId: string;
}) {
  const isLive =
    match.status === 'countdown' || match.status === 'question' || match.status === 'reveal';
  const statusLabel =
    match.status === 'bye'
      ? 'BYE'
      : match.status === 'finished'
      ? 'Final'
      : isLive
      ? `Live · Q${Math.min(match.currentQuestionIndex + 1, match.totalQuestions)}/${match.totalQuestions}`
      : 'Pending';

  const renderSlot = (
    p: TournamentMatchSummary['playerA'],
    isWinner: boolean,
    isByeEmpty: boolean
  ) => {
    const isMe = p?.playerId === currentPlayerId;
    return (
      <div
        className={`flex items-center justify-between gap-2 px-3 py-2.5 text-xs ${
          isWinner
            ? 'bg-[#F5B731]/12 text-[#F5B731] font-bold'
            : isMe
            ? 'bg-[#101D3D] text-white font-semibold'
            : 'text-[#CBD5E1]'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          {p ? (
            <>
              <PlayerAvatar
                username={p.username}
                avatarId={p.avatarId}
                color={p.avatarColor}
                frameId={p.equippedFrame}
                size="xs"
                disconnected={!p.connected}
              />
              <span className="truncate">{p.username}</span>
            </>
          ) : (
            <span className="text-[#4F6085] italic">{isByeEmpty ? 'BYE' : 'TBD'}</span>
          )}
        </div>
        <span className="font-mono-nums shrink-0">
          {p && (match.status !== 'pending' || p.score > 0) ? p.score.toLocaleString() : '—'}
        </span>
      </div>
    );
  };

  return (
    <div
      className={`rounded-xl border overflow-hidden ${
        isLive
          ? 'border-[#22D3EE]/60 bg-[#0A132A]'
          : match.status === 'finished'
          ? 'border-[#263761] bg-[#080E20]'
          : 'border-[#1A2542] bg-[#070C1B]'
      }`}
    >
      <div className="px-3 py-1.5 bg-[#050814]/60 border-b border-[#1A2542] flex items-center justify-between text-[10px]">
        <span className="text-[#647499] font-medium">{match.label}</span>
        <span className={isLive ? 'text-[#22D3EE] font-semibold' : 'text-[#647499]'}>
          {statusLabel}
        </span>
      </div>
      <div className="divide-y divide-[#182341]">
        {renderSlot(
          match.playerA,
          Boolean(match.winnerId && match.playerA?.playerId === match.winnerId),
          match.status === 'bye' && !match.playerA
        )}
        {renderSlot(
          match.playerB,
          Boolean(match.winnerId && match.playerB?.playerId === match.winnerId),
          match.status === 'bye' && !match.playerB
        )}
      </div>
    </div>
  );
}

function TournamentMatchArena({
  tournament,
  match,
  currentPlayerId,
  getServerNow,
  selectedOption,
  muted,
  onToggleMute,
  onSubmitAnswer,
  onShowBracket,
}: {
  tournament: PublicTournamentSnapshot;
  match: TournamentActiveMatchState;
  currentPlayerId: string;
  getServerNow: () => number;
  selectedOption: number | null;
  muted: boolean;
  onToggleMute: () => void;
  onSubmitAnswer: (matchId: string, questionIndex: number, optionIndex: number) => void;
  onShowBracket: () => void;
}) {
  const [remainingMs, setRemainingMs] = useState(12000);
  const [countdownNum, setCountdownNum] = useState(3);
  const lastRevealRef = useRef(-1);
  const lastCountdownRef = useRef(-1);
  const lastTickRef = useRef(-1);
  const streakRef = useRef(0);
  const streakTimerRef = useRef<number | null>(null);

  useEffect(() => {
    lastRevealRef.current = -1;
    lastCountdownRef.current = -1;
    lastTickRef.current = -1;
    streakRef.current = 0;
  }, [match.matchId]);

  useEffect(() => {
    if (match.status === 'countdown') {
      lastCountdownRef.current = -1;
    } else if (match.status === 'question') {
      lastTickRef.current = -1;
    }
  }, [match.status, match.currentQuestionIndex]);

  useEffect(() => {
    return () => {
      if (streakTimerRef.current !== null) {
        window.clearTimeout(streakTimerRef.current);
      }
    };
  }, []);

  const me =
    match.playerA.playerId === currentPlayerId ? match.playerA : match.playerB;
  const opp =
    match.playerA.playerId === currentPlayerId ? match.playerB : match.playerA;
  const q = match.currentQuestion;
  const diffCfg = q ? DIFFICULTY_CONFIG[q.difficulty] : DIFFICULTY_CONFIG.easy;
  const totalMs = q?.timeLimitMs || 12000;
  const isLocked =
    match.status !== 'question' || selectedOption !== null || me.hasAnsweredCurrent;

  useEffect(() => {
    let rafId = 0;
    const tick = () => {
      const now = getServerNow();
      if (match.status === 'countdown' && match.countdownEndsAt) {
        const num = Math.max(1, Math.ceil(Math.max(0, match.countdownEndsAt - now) / 1000));
        setCountdownNum(num);
        if (lastCountdownRef.current !== num) {
          lastCountdownRef.current = num;
          soundFx.playCountdownTick(num === 1);
        }
      } else if (match.status === 'question' && match.questionEndsAt) {
        const left = Math.max(0, match.questionEndsAt - now);
        setRemainingMs(left);
        const wholeSec = Math.ceil(left / 1000);
        if (wholeSec > 0 && lastTickRef.current !== wholeSec) {
          if (wholeSec <= 4) {
            lastTickRef.current = wholeSec;
            soundFx.playUrgentTick(wholeSec);
          } else if (wholeSec <= 6) {
            lastTickRef.current = wholeSec;
            soundFx.playTimerTick();
          }
        }
      } else {
        setRemainingMs(0);
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [match.status, match.countdownEndsAt, match.questionEndsAt, getServerNow]);

  useEffect(() => {
    if (match.status === 'reveal' && match.reveal && lastRevealRef.current !== match.reveal.questionIndex) {
      lastRevealRef.current = match.reveal.questionIndex;
      const myRes = match.reveal.playerResults[currentPlayerId];
      if (myRes?.isCorrect) {
        streakRef.current += 1;
        const streak = streakRef.current;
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
      } else {
        const brokenStreak = streakRef.current;
        streakRef.current = 0;
        soundFx.playWrong(brokenStreak);
      }
    }
  }, [match.status, match.reveal, currentPlayerId]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (match.status === 'question' && !isLocked) {
        const keyMap: Record<string, number> = { '1': 0, '2': 1, '3': 2, '4': 3 };
        const idx = keyMap[e.key];
        if (idx !== undefined) {
          e.preventDefault();
          onSubmitAnswer(match.matchId, match.currentQuestionIndex, idx);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [match.status, match.matchId, match.currentQuestionIndex, isLocked, onSubmitAnswer]);

  if (match.status === 'countdown') {
    return (
      <div className="min-h-screen w-full arena-backdrop flex flex-col items-center justify-center p-6 text-center gap-6">
        <div className="text-xs font-semibold uppercase tracking-[0.22em] text-[#F5B731]">
          {tournament.name} · {match.roundLabel}
        </div>
        <div className="flex items-center justify-center gap-6 sm:gap-10">
          <div className="flex flex-col items-center gap-2">
            <PlayerAvatar username={me.username} avatarId={me.avatarId} color={me.avatarColor} frameId={me.equippedFrame} size="lg" />
            <span className="font-display font-bold text-white">{me.username}</span>
          </div>
          <span className="font-display font-extrabold text-2xl text-[#647499]">VS</span>
          <div className="flex flex-col items-center gap-2">
            <PlayerAvatar username={opp.username} avatarId={opp.avatarId} color={opp.avatarColor} frameId={opp.equippedFrame} size="lg" />
            <span className="font-display font-bold text-white">{opp.username}</span>
          </div>
        </div>
        <div
          key={countdownNum}
          className="animate-qv-pop font-display font-extrabold text-[100px] leading-none qvizora-text-gradient"
        >
          {countdownNum}
        </div>
      </div>
    );
  }

  const progressRatio = Math.max(0, Math.min(1, remainingMs / totalMs));
  const secondsDisplay = Math.ceil(remainingMs / 1000);
  const timerColor = secondsDisplay <= 3 ? '#F43F5E' : secondsDisplay <= 6 ? '#F5B731' : diffCfg.color;
  const myReveal = match.reveal?.playerResults[currentPlayerId] || null;

  return (
    <div className="min-h-screen w-full arena-backdrop px-4 sm:px-6 py-5 flex flex-col">
      <div className="w-full max-w-4xl mx-auto flex-1 flex flex-col gap-5">
        {/* Head-to-Head Header */}
        <header className="qvizora-panel rounded-2xl px-4 sm:px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <PlayerAvatar username={me.username} avatarId={me.avatarId} color={me.avatarColor} frameId={me.equippedFrame} size="sm" />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-white truncate">{me.username} (You)</div>
              <div className="font-mono-nums font-bold text-lg text-[#F5B731] leading-tight">
                {me.score.toLocaleString()}
              </div>
            </div>
          </div>

          <div className="text-center shrink-0">
            <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#22D3EE]">
              {match.roundLabel}
            </div>
            <div className="font-mono-nums text-xs text-[#9AA7C7]">
              Q{match.currentQuestionIndex + 1} / {match.totalQuestions}
            </div>
          </div>

          <div className="flex items-center gap-3 min-w-0">
            <div className="text-right min-w-0">
              <div className="text-xs font-semibold text-white truncate">{opp.username}</div>
              <div className="font-mono-nums font-bold text-lg text-[#9AA7C7] leading-tight">
                {opp.score.toLocaleString()}
              </div>
            </div>
            <PlayerAvatar username={opp.username} avatarId={opp.avatarId} color={opp.avatarColor} frameId={opp.equippedFrame} size="sm" />
          </div>
        </header>

        {/* Controls row */}
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              soundFx.playLobbyClick('default');
              onShowBracket();
            }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9AA7C7] hover:text-white cursor-pointer"
          >
            <GitBranch size={14} />
            Peek Bracket
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="h-8 w-8 rounded-lg bg-[#0B1124] border border-[#1F2B4D] text-[#9AA7C7] hover:text-white flex items-center justify-center cursor-pointer"
          >
            {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
          </button>
        </div>

        {/* Question card */}
        <section className="qvizora-panel rounded-2xl p-6 sm:p-8 relative overflow-hidden animate-qv-enter">
          <div className="absolute top-0 left-0 right-0 h-1 bg-[#162140]">
            <div
              className="h-full origin-left transition-transform duration-75"
              style={{
                transform: `scaleX(${match.status === 'question' ? progressRatio : 0})`,
                backgroundColor: timerColor,
              }}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2 text-xs font-medium">
              <span style={{ color: diffCfg.color }} className="font-semibold">{diffCfg.label}</span>
              <span className="text-[#647499]">·</span>
              <span className="text-[#9AA7C7]">{q?.category}</span>
              <span className="text-[#647499]">·</span>
              <span className="text-[#F5B731] font-mono-nums">{q?.basePoints} pts + Speed Bonus</span>
            </div>
            <div
              className="inline-flex items-center gap-1.5 font-mono-nums font-bold text-lg"
              style={{ color: match.status === 'question' ? timerColor : '#647499' }}
            >
              <Clock size={17} />
              {match.status === 'question' ? `${secondsDisplay}s` : 'Locked'}
            </div>
          </div>
          <h2 className="font-display font-bold text-2xl sm:text-3xl text-white leading-snug text-balance">
            {q?.text}
          </h2>
        </section>

        {/* Answer buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {q?.options.map((opt, idx) => {
            const isSelected = selectedOption === idx || myReveal?.selectedIndex === idx;
            const isCorrect = match.status === 'reveal' && match.reveal?.correctIndex === idx;
            const isWrong = match.status === 'reveal' && isSelected && !isCorrect;
            return (
              <button
                key={idx}
                type="button"
                disabled={isLocked}
                onClick={() => onSubmitAnswer(match.matchId, match.currentQuestionIndex, idx)}
                className={`min-h-[68px] p-4 rounded-2xl border text-left flex items-center gap-4 transition-colors cursor-pointer disabled:cursor-default ${
                  match.status === 'reveal'
                    ? isCorrect
                      ? 'border-emerald-400 bg-emerald-500/15 text-emerald-100'
                      : isWrong
                      ? 'border-rose-400 bg-rose-500/15 text-rose-100'
                      : 'border-[#1A2542] bg-[#070C1A] opacity-60 text-[#9AA7C7]'
                    : isSelected
                    ? 'border-[#3B82F6] bg-[#13224A] text-white'
                    : 'border-[#233259] bg-[#0B1124]/95 hover:border-[#3B82F6] text-white'
                }`}
              >
                <span className="h-10 w-10 rounded-xl bg-[#131E3B] font-display font-bold flex items-center justify-center shrink-0">
                  {OPTION_LABELS[idx]}
                </span>
                <span className="flex-1 font-medium text-base leading-snug">{opt}</span>
                {match.status === 'reveal' && isCorrect && (
                  <CheckCircle2 size={20} className="text-emerald-400 shrink-0" />
                )}
                {match.status === 'reveal' && isWrong && (
                  <XCircle size={20} className="text-rose-400 shrink-0" />
                )}
              </button>
            );
          })}
        </div>

        {/* Reveal banner */}
        {match.status === 'reveal' && match.reveal && (
          <div className="qvizora-panel-elevated rounded-2xl p-4 sm:p-5 space-y-1 animate-qv-enter">
            <div className="flex items-center gap-2 font-display font-bold text-sm">
              {myReveal?.isCorrect ? (
                <>
                  <span className="text-emerald-400">Correct!</span>
                  <span className="font-mono-nums text-[#F5B731] inline-flex items-center gap-1">
                    <Zap size={14} />+{myReveal.pointsAwarded} pts
                  </span>
                </>
              ) : (
                <span className="text-rose-300">0 pts — next question incoming</span>
              )}
            </div>
            {match.reveal.explanation && (
              <p className="text-xs sm:text-sm text-[#9AA7C7]">{match.reveal.explanation}</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
