import { WebSocket } from 'ws';
import { z } from 'zod';
import { DIFFICULTY_CONFIG, normalizeQuestionText } from '../shared/constants';
import type {
  ActiveTournamentSummary,
  DifficultyLevel,
  PlayerAnswerRecord,
  PublicTournamentSnapshot,
  RevealSummary,
  ServerWsMessage,
  TournamentActiveMatchState,
  TournamentMatchPlayerSummary,
  TournamentMatchStatus,
  TournamentMatchSummary,
  TournamentPlayer,
  TournamentSize,
  TournamentStatus,
  TriviaQuestion,
} from '../shared/types';

const COUNTDOWN_MS = 3200;
const REVEAL_MS = 2800;
const QUESTION_TIME_MS = 12000;
const TOURNAMENT_IDLE_TTL_MS = 1000 * 60 * 45;

interface MatchPlayerRuntime {
  playerId: string;
  score: number;
  correctCount: number;
  totalResponseMs: number;
  answeredCount: number;
  answers: Map<number, PlayerAnswerRecord>;
}

interface ServerTournamentMatch {
  matchId: string;
  roundIndex: number;
  matchIndex: number;
  label: string;
  status: TournamentMatchStatus;
  playerAId: string | null;
  playerBId: string | null;
  runtimeA: MatchPlayerRuntime | null;
  runtimeB: MatchPlayerRuntime | null;
  winnerId: string | null;
  questions: TriviaQuestion[];
  currentQuestionIndex: number;
  countdownEndsAt: number | null;
  questionStartedAt: number | null;
  questionEndsAt: number | null;
  revealEndsAt: number | null;
  lastReveal: RevealSummary | null;
  timers: {
    countdown?: NodeJS.Timeout;
    question?: NodeJS.Timeout;
    reveal?: NodeJS.Timeout;
  };
}

interface ServerTournamentPlayer extends TournamentPlayer {
  socket: WebSocket | null;
  lastSeenAt: number;
}

interface ServerTournament {
  tournamentCode: string;
  name: string;
  hostId: string;
  size: TournamentSize;
  category: string;
  questionsPerMatch: number;
  status: TournamentStatus;
  currentRoundIndex: number;
  totalRounds: number;
  roundNames: string[];
  players: Map<string, ServerTournamentPlayer>;
  rounds: ServerTournamentMatch[][];
  championId: string | null;
  runnerUpId: string | null;
  createdAt: number;
  updatedAt: number;
}

export const createTournamentSchema = z.object({
  type: z.literal('tournament:create'),
  playerId: z.string().min(1).max(128).regex(/^[a-zA-Z0-9_-]+$/),
  username: z.string().trim().min(2).max(24),
  avatarId: z.string().min(1).max(32),
  avatarColor: z.string().min(4).max(16),
  equippedFrame: z.string().max(32).optional(),
  name: z.string().trim().min(2).max(48),
  size: z.union([z.literal(8), z.literal(16)]),
  category: z.string().min(2).max(64),
  questionsPerMatch: z.number().int().min(3).max(7).optional(),
});

export const joinTournamentSchema = z.object({
  type: z.literal('tournament:join'),
  tournamentCode: z.string().trim().min(4).max(12),
  playerId: z.string().min(1).max(128).regex(/^[a-zA-Z0-9_-]+$/),
  username: z.string().trim().min(2).max(24),
  avatarId: z.string().min(1).max(32),
  avatarColor: z.string().min(4).max(16),
  equippedFrame: z.string().max(32).optional(),
});

function sanitizeText(raw: string): string {
  return raw.replace(/[<>]/g, '').trim();
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function getRoundNames(size: TournamentSize): string[] {
  return size === 16
    ? ['Round of 16', 'Quarterfinals', 'Semifinals', 'Grand Final']
    : ['Quarterfinals', 'Semifinals', 'Grand Final'];
}

function getRoundShortLabel(size: TournamentSize, roundIndex: number, matchIndex: number): string {
  const names = getRoundNames(size);
  const round = names[roundIndex] || `Round ${roundIndex + 1}`;
  if (round === 'Grand Final') return 'Grand Final';
  const prefix =
    round === 'Round of 16' ? 'R16' : round === 'Quarterfinals' ? 'QF' : 'SF';
  return `${prefix} #${matchIndex + 1}`;
}

// Standard balanced bracket pairing order so top seeds meet late and BYEs distribute evenly
function buildBracketSeedOrder(size: TournamentSize): number[] {
  if (size === 8) return [0, 7, 3, 4, 2, 5, 1, 6];
  return [0, 15, 7, 8, 3, 12, 4, 11, 1, 14, 6, 9, 2, 13, 5, 10];
}

function makeRuntime(playerId: string): MatchPlayerRuntime {
  return {
    playerId,
    score: 0,
    correctCount: 0,
    totalResponseMs: 0,
    answeredCount: 0,
    answers: new Map(),
  };
}

function pickMatchQuestions(
  pool: TriviaQuestion[],
  category: string,
  count: number
): TriviaQuestion[] {
  const unique = new Map<string, TriviaQuestion>();
  for (const q of pool) {
    if (q.status === 'flagged') continue;
    const h = q.normalizedHash || normalizeQuestionText(q.text);
    if (!unique.has(h)) unique.set(h, q);
  }
  const cleanPool = Array.from(unique.values());
  const isAll = !category || category === 'All Categories' || category === 'all';
  const catFiltered = isAll
    ? cleanPool
    : cleanPool.filter((q) => q.category.toLowerCase() === category.toLowerCase());

  const diffPlan: DifficultyLevel[] =
    count <= 3
      ? ['easy', 'medium', 'hard']
      : count <= 5
      ? ['easy', 'easy', 'medium', 'hard', 'expert']
      : ['easy', 'easy', 'medium', 'medium', 'hard', 'hard', 'expert'];

  const used = new Set<string>();
  const picked: TriviaQuestion[] = [];
  for (let i = 0; i < count; i++) {
    const targetDiff = diffPlan[i] || 'medium';
    const tryPick = (cands: TriviaQuestion[]) => {
      const avail = cands.filter((q) => !used.has(q.id));
      return avail.length > 0 ? shuffle(avail)[0] : null;
    };
    const chosen =
      tryPick(catFiltered.filter((q) => q.difficulty === targetDiff)) ||
      tryPick(cleanPool.filter((q) => q.difficulty === targetDiff)) ||
      tryPick(catFiltered) ||
      tryPick(cleanPool);
    if (chosen) {
      used.add(chosen.id);
      picked.push(chosen);
    }
  }
  return picked;
}

export class TournamentManager {
  private tournaments = new Map<string, ServerTournament>();
  private socketMeta = new WeakMap<WebSocket, { tournamentCode: string; playerId: string }>();
  private questionPool: TriviaQuestion[];
  private cleanupTimer: NodeJS.Timeout;

  constructor(questionPool: TriviaQuestion[]) {
    this.questionPool = questionPool;
    this.cleanupTimer = setInterval(() => this.cleanupStale(), 60 * 1000);
  }

  public dispose(): void {
    clearInterval(this.cleanupTimer);
    for (const t of this.tournaments.values()) {
      this.clearAllTimers(t);
    }
  }

  private generateCode(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    for (let i = 0; i < 30; i++) {
      let code = 'T';
      for (let j = 0; j < 5; j++) {
        code += chars[Math.floor(Math.random() * chars.length)];
      }
      if (!this.tournaments.has(code)) return code;
    }
    return `T${Date.now().toString(36).slice(-5).toUpperCase()}`;
  }

  private clearMatchTimers(match: ServerTournamentMatch): void {
    if (match.timers.countdown) clearTimeout(match.timers.countdown);
    if (match.timers.question) clearTimeout(match.timers.question);
    if (match.timers.reveal) clearTimeout(match.timers.reveal);
    match.timers = {};
  }

  private clearAllTimers(t: ServerTournament): void {
    for (const round of t.rounds) {
      for (const m of round) {
        this.clearMatchTimers(m);
      }
    }
  }

  private sendJson(ws: WebSocket | null, payload: ServerWsMessage): void {
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    try {
      ws.send(JSON.stringify(payload));
    } catch {
      // ignore closed socket
    }
  }

  private serializePlayerSummary(
    t: ServerTournament,
    playerId: string | null,
    rt: MatchPlayerRuntime | null,
    currentQIdx: number
  ): TournamentMatchPlayerSummary | null {
    if (!playerId) return null;
    const p = t.players.get(playerId);
    if (!p) return null;
    const answered = rt?.answeredCount || 0;
    const avgMs = answered > 0 ? Math.round((rt?.totalResponseMs || 0) / answered) : 0;
    return {
      playerId: p.playerId,
      username: p.username,
      avatarId: p.avatarId,
      avatarColor: p.avatarColor,
      equippedFrame: p.equippedFrame,
      score: rt?.score || 0,
      correctCount: rt?.correctCount || 0,
      avgResponseMs: avgMs,
      hasAnsweredCurrent: Boolean(rt?.answers.has(currentQIdx)),
      connected: p.connected,
    };
  }

  private serializeMatchSummary(t: ServerTournament, m: ServerTournamentMatch): TournamentMatchSummary {
    return {
      matchId: m.matchId,
      roundIndex: m.roundIndex,
      matchIndex: m.matchIndex,
      label: m.label,
      status: m.status,
      playerA: this.serializePlayerSummary(t, m.playerAId, m.runtimeA, m.currentQuestionIndex),
      playerB: this.serializePlayerSummary(t, m.playerBId, m.runtimeB, m.currentQuestionIndex),
      winnerId: m.winnerId,
      currentQuestionIndex: m.currentQuestionIndex,
      totalQuestions: m.questions.length || t.questionsPerMatch,
    };
  }

  private findActiveMatchForPlayer(
    t: ServerTournament,
    playerId: string
  ): ServerTournamentMatch | null {
    if (t.status !== 'in_progress') return null;
    const round = t.rounds[t.currentRoundIndex];
    if (!round) return null;
    for (const m of round) {
      if (
        (m.playerAId === playerId || m.playerBId === playerId) &&
        (m.status === 'countdown' || m.status === 'question' || m.status === 'reveal')
      ) {
        return m;
      }
    }
    return null;
  }

  private serializeForPlayer(t: ServerTournament, playerId: string): PublicTournamentSnapshot {
    const active = this.findActiveMatchForPlayer(t, playerId);
    let activeMatchState: TournamentActiveMatchState | null = null;

    if (active && active.playerAId && active.playerBId) {
      const pA = this.serializePlayerSummary(t, active.playerAId, active.runtimeA, active.currentQuestionIndex);
      const pB = this.serializePlayerSummary(t, active.playerBId, active.runtimeB, active.currentQuestionIndex);
      const q =
        active.status === 'question' || active.status === 'reveal'
          ? active.questions[active.currentQuestionIndex] || null
          : null;
      const diffCfg = q ? DIFFICULTY_CONFIG[q.difficulty] : DIFFICULTY_CONFIG.easy;

      if (pA && pB) {
        activeMatchState = {
          matchId: active.matchId,
          roundLabel: `${t.roundNames[active.roundIndex]} · ${active.label}`,
          status: active.status,
          currentQuestionIndex: active.currentQuestionIndex,
          totalQuestions: active.questions.length,
          countdownEndsAt: active.countdownEndsAt,
          questionEndsAt: active.questionEndsAt,
          revealEndsAt: active.revealEndsAt,
          playerA: pA,
          playerB: pB,
          currentQuestion: q
            ? {
                id: q.id,
                text: q.text,
                category: q.category,
                difficulty: q.difficulty,
                options: q.options,
                basePoints: diffCfg.basePoints,
                timeLimitMs: QUESTION_TIME_MS,
              }
            : null,
          reveal: active.status === 'reveal' ? active.lastReveal : null,
          winnerId: active.winnerId,
        };
      }
    }

    const players: TournamentPlayer[] = Array.from(t.players.values())
      .sort((a, b) => a.seed - b.seed)
      .map((p) => ({
        playerId: p.playerId,
        username: p.username,
        avatarId: p.avatarId,
        avatarColor: p.avatarColor,
        equippedFrame: p.equippedFrame,
        seed: p.seed,
        isHost: p.isHost,
        connected: p.connected,
        eliminated: p.eliminated,
        totalPoints: p.totalPoints,
        wins: p.wins,
      }));

    return {
      tournamentCode: t.tournamentCode,
      name: t.name,
      hostId: t.hostId,
      size: t.size,
      category: t.category,
      questionsPerMatch: t.questionsPerMatch,
      status: t.status,
      currentRoundIndex: t.currentRoundIndex,
      totalRounds: t.totalRounds,
      roundNames: t.roundNames,
      players,
      rounds: t.rounds.map((r) => r.map((m) => this.serializeMatchSummary(t, m))),
      championId: t.championId,
      runnerUpId: t.runnerUpId,
      activeMatch: activeMatchState,
      serverNow: Date.now(),
      createdAt: t.createdAt,
    };
  }

  private broadcast(t: ServerTournament): void {
    t.updatedAt = Date.now();
    for (const player of t.players.values()) {
      if (player.socket && player.socket.readyState === WebSocket.OPEN) {
        this.sendJson(player.socket, {
          type: 'tournament:state',
          tournament: this.serializeForPlayer(t, player.playerId),
        });
      }
    }
  }

  private buildEmptyBracket(size: TournamentSize, code: string): ServerTournamentMatch[][] {
    const totalRounds = size === 16 ? 4 : 3;
    const rounds: ServerTournamentMatch[][] = [];
    for (let r = 0; r < totalRounds; r++) {
      const matchCount = size / Math.pow(2, r + 1);
      const roundMatches: ServerTournamentMatch[] = [];
      for (let m = 0; m < matchCount; m++) {
        roundMatches.push({
          matchId: `${code}-r${r}-m${m}`,
          roundIndex: r,
          matchIndex: m,
          label: getRoundShortLabel(size, r, m),
          status: 'pending',
          playerAId: null,
          playerBId: null,
          runtimeA: null,
          runtimeB: null,
          winnerId: null,
          questions: [],
          currentQuestionIndex: 0,
          countdownEndsAt: null,
          questionStartedAt: null,
          questionEndsAt: null,
          revealEndsAt: null,
          lastReveal: null,
          timers: {},
        });
      }
      rounds.push(roundMatches);
    }
    return rounds;
  }

  private assignWinnerToNextRound(
    t: ServerTournament,
    match: ServerTournamentMatch,
    winnerId: string,
    loserId: string | null
  ): void {
    match.winnerId = winnerId;
    const winner = t.players.get(winnerId);
    if (winner && match.status !== 'bye') {
      winner.wins += 1;
    }
    if (loserId) {
      const loser = t.players.get(loserId);
      if (loser) loser.eliminated = true;
    }

    const nextRound = t.rounds[match.roundIndex + 1];
    if (!nextRound) {
      // Grand Final finished
      t.championId = winnerId;
      t.runnerUpId = loserId;
      t.status = 'finished';
      return;
    }

    const nextMatch = nextRound[Math.floor(match.matchIndex / 2)];
    if (!nextMatch) return;
    if (match.matchIndex % 2 === 0) {
      nextMatch.playerAId = winnerId;
      nextMatch.runtimeA = makeRuntime(winnerId);
    } else {
      nextMatch.playerBId = winnerId;
      nextMatch.runtimeB = makeRuntime(winnerId);
    }
  }

  private launchRound(t: ServerTournament, roundIndex: number): void {
    const round = t.rounds[roundIndex];
    if (!round) return;

    t.currentRoundIndex = roundIndex;
    t.status = 'in_progress';
    let liveCount = 0;

    for (const match of round) {
      this.clearMatchTimers(match);
      const hasA = Boolean(match.playerAId);
      const hasB = Boolean(match.playerBId);

      if (!hasA && !hasB) {
        match.status = 'bye';
        continue;
      }

      if (hasA && !hasB) {
        match.status = 'bye';
        this.assignWinnerToNextRound(t, match, match.playerAId!, null);
        continue;
      }

      if (!hasA && hasB) {
        match.status = 'bye';
        this.assignWinnerToNextRound(t, match, match.playerBId!, null);
        continue;
      }

      // Live head-to-head match
      liveCount += 1;
      match.runtimeA = makeRuntime(match.playerAId!);
      match.runtimeB = makeRuntime(match.playerBId!);
      match.questions = pickMatchQuestions(this.questionPool, t.category, t.questionsPerMatch);
      match.currentQuestionIndex = 0;
      match.lastReveal = null;
      match.status = 'countdown';
      match.countdownEndsAt = Date.now() + COUNTDOWN_MS;
      match.questionStartedAt = null;
      match.questionEndsAt = null;
      match.revealEndsAt = null;

      match.timers.countdown = setTimeout(() => {
        this.startMatchQuestion(t, match);
      }, COUNTDOWN_MS);
    }

    if (liveCount === 0) {
      if (roundIndex + 1 < t.totalRounds) {
        this.launchRound(t, roundIndex + 1);
      } else {
        this.checkRoundCompletion(t);
      }
    } else {
      this.broadcast(t);
    }
  }

  private startMatchQuestion(t: ServerTournament, match: ServerTournamentMatch): void {
    this.clearMatchTimers(match);
    if (match.currentQuestionIndex >= match.questions.length) {
      this.finishMatch(t, match);
      return;
    }

    const now = Date.now();
    match.status = 'question';
    match.countdownEndsAt = null;
    match.questionStartedAt = now;
    match.questionEndsAt = now + QUESTION_TIME_MS;
    match.revealEndsAt = null;
    match.lastReveal = null;
    this.broadcast(t);

    match.timers.question = setTimeout(() => {
      this.revealMatchQuestion(t, match);
    }, QUESTION_TIME_MS + 120);
  }

  private revealMatchQuestion(t: ServerTournament, match: ServerTournamentMatch): void {
    if (match.status !== 'question') return;
    this.clearMatchTimers(match);

    const qIdx = match.currentQuestionIndex;
    const q = match.questions[qIdx];
    const diffCfg = DIFFICULTY_CONFIG[q.difficulty];
    const optionCounts: [number, number, number, number] = [0, 0, 0, 0];
    const playerResults: RevealSummary['playerResults'] = {};

    for (const rt of [match.runtimeA, match.runtimeB]) {
      if (!rt) continue;
      const rec = rt.answers.get(qIdx);
      if (rec) {
        if (rec.selectedIndex >= 0 && rec.selectedIndex <= 3) optionCounts[rec.selectedIndex] += 1;
        playerResults[rt.playerId] = {
          selectedIndex: rec.selectedIndex,
          isCorrect: rec.isCorrect,
          responseMs: rec.responseMs,
          pointsAwarded: rec.pointsAwarded,
          speedBonus: rec.speedBonus,
          basePoints: rec.basePoints,
        };
      } else {
        playerResults[rt.playerId] = {
          selectedIndex: -1,
          isCorrect: false,
          responseMs: QUESTION_TIME_MS,
          pointsAwarded: 0,
          speedBonus: 0,
          basePoints: diffCfg.basePoints,
        };
      }
    }

    match.status = 'reveal';
    match.questionEndsAt = null;
    match.revealEndsAt = Date.now() + REVEAL_MS;
    match.lastReveal = {
      questionIndex: qIdx,
      correctIndex: q.correctIndex,
      explanation: q.explanation,
      optionCounts,
      playerResults,
    };
    this.broadcast(t);

    match.timers.reveal = setTimeout(() => {
      match.currentQuestionIndex += 1;
      if (match.currentQuestionIndex >= match.questions.length) {
        this.finishMatch(t, match);
      } else {
        this.startMatchQuestion(t, match);
      }
    }, REVEAL_MS);
  }

  private finishMatch(t: ServerTournament, match: ServerTournamentMatch): void {
    this.clearMatchTimers(match);
    match.status = 'finished';
    match.countdownEndsAt = null;
    match.questionEndsAt = null;
    match.revealEndsAt = null;

    const rtA = match.runtimeA;
    const rtB = match.runtimeB;
    const pA = match.playerAId ? t.players.get(match.playerAId) : null;
    const pB = match.playerBId ? t.players.get(match.playerBId) : null;

    if (pA && rtA) pA.totalPoints += rtA.score;
    if (pB && rtB) pB.totalPoints += rtB.score;

    let winnerId = match.playerAId!;
    let loserId = match.playerBId;

    if (rtA && rtB && match.playerAId && match.playerBId) {
      if (rtB.score !== rtA.score) {
        winnerId = rtB.score > rtA.score ? match.playerBId : match.playerAId;
      } else if (rtB.correctCount !== rtA.correctCount) {
        winnerId = rtB.correctCount > rtA.correctCount ? match.playerBId : match.playerAId;
      } else {
        const avgA = rtA.answeredCount > 0 ? rtA.totalResponseMs / rtA.answeredCount : Infinity;
        const avgB = rtB.answeredCount > 0 ? rtB.totalResponseMs / rtB.answeredCount : Infinity;
        if (avgB < avgA) {
          winnerId = match.playerBId;
        } else if (avgA === avgB && (pB?.seed || 99) < (pA?.seed || 99)) {
          winnerId = match.playerBId;
        }
      }
      loserId = winnerId === match.playerAId ? match.playerBId : match.playerAId;
    }

    this.assignWinnerToNextRound(t, match, winnerId, loserId);
    this.checkRoundCompletion(t);
  }

  private checkRoundCompletion(t: ServerTournament): void {
    if (t.status === 'finished') {
      this.broadcast(t);
      return;
    }

    const round = t.rounds[t.currentRoundIndex];
    if (!round) return;

    const allDone = round.every((m) => m.status === 'finished' || m.status === 'bye');
    if (allDone) {
      if (t.currentRoundIndex + 1 >= t.totalRounds) {
        t.status = 'finished';
      } else {
        t.status = 'round_complete';
      }
    }
    this.broadcast(t);
  }

  public getActiveSummaries(): ActiveTournamentSummary[] {
    return Array.from(this.tournaments.values()).map((t) => ({
      tournamentCode: t.tournamentCode,
      name: t.name,
      size: t.size,
      category: t.category,
      status: t.status,
      playerCount: Array.from(t.players.values()).filter((p) => p.connected).length,
      currentRoundIndex: t.currentRoundIndex,
      totalRounds: t.totalRounds,
      createdAt: t.createdAt,
    }));
  }

  public handleCreate(ws: WebSocket, raw: unknown): void {
    const parsed = createTournamentSchema.safeParse(raw);
    if (!parsed.success) {
      this.sendJson(ws, { type: 'tournament:error', message: 'Invalid tournament setup options.' });
      return;
    }
    const d = parsed.data;
    const code = this.generateCode();
    const totalRounds = d.size === 16 ? 4 : 3;

    const host: ServerTournamentPlayer = {
      playerId: d.playerId,
      username: sanitizeText(d.username),
      avatarId: d.avatarId,
      avatarColor: d.avatarColor,
      equippedFrame: d.equippedFrame ? sanitizeText(d.equippedFrame) : undefined,
      seed: 1,
      isHost: true,
      connected: true,
      eliminated: false,
      totalPoints: 0,
      wins: 0,
      socket: ws,
      lastSeenAt: Date.now(),
    };

    const tournament: ServerTournament = {
      tournamentCode: code,
      name: sanitizeText(d.name),
      hostId: host.playerId,
      size: d.size,
      category: sanitizeText(d.category),
      questionsPerMatch: d.questionsPerMatch || 5,
      status: 'waiting',
      currentRoundIndex: 0,
      totalRounds,
      roundNames: getRoundNames(d.size),
      players: new Map([[host.playerId, host]]),
      rounds: this.buildEmptyBracket(d.size, code),
      championId: null,
      runnerUpId: null,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    this.tournaments.set(code, tournament);
    this.socketMeta.set(ws, { tournamentCode: code, playerId: host.playerId });
    this.broadcast(tournament);
  }

  public handleJoin(ws: WebSocket, raw: unknown): void {
    const parsed = joinTournamentSchema.safeParse(raw);
    if (!parsed.success) {
      this.sendJson(ws, { type: 'tournament:error', message: 'Invalid tournament join code.' });
      return;
    }
    const d = parsed.data;
    const code = d.tournamentCode.toUpperCase();
    const t = this.tournaments.get(code);
    if (!t) {
      this.sendJson(ws, { type: 'tournament:error', message: `Tournament ${code} not found.` });
      return;
    }

    const existing = t.players.get(d.playerId);
    if (existing) {
      if (existing.connected && existing.socket && existing.socket !== ws && existing.socket.readyState === WebSocket.OPEN) {
        this.sendJson(ws, {
          type: 'tournament:error',
          message: 'This player is already connected in this tournament on another session.',
        });
        return;
      }
      existing.socket = ws;
      existing.connected = true;
      existing.username = sanitizeText(d.username);
      existing.avatarId = d.avatarId;
      existing.avatarColor = d.avatarColor;
      existing.equippedFrame = d.equippedFrame ? sanitizeText(d.equippedFrame) : undefined;
      existing.lastSeenAt = Date.now();
      this.socketMeta.set(ws, { tournamentCode: code, playerId: existing.playerId });
      this.broadcast(t);
      return;
    }

    if (t.status !== 'waiting') {
      this.sendJson(ws, { type: 'tournament:error', message: 'This tournament has already started.' });
      return;
    }
    if (t.players.size >= t.size) {
      this.sendJson(ws, {
        type: 'tournament:error',
        message: `Tournament bracket is full (${t.size} players max).`,
      });
      return;
    }

    const player: ServerTournamentPlayer = {
      playerId: d.playerId,
      username: sanitizeText(d.username),
      avatarId: d.avatarId,
      avatarColor: d.avatarColor,
      equippedFrame: d.equippedFrame ? sanitizeText(d.equippedFrame) : undefined,
      seed: t.players.size + 1,
      isHost: false,
      connected: true,
      eliminated: false,
      totalPoints: 0,
      wins: 0,
      socket: ws,
      lastSeenAt: Date.now(),
    };

    t.players.set(player.playerId, player);
    this.socketMeta.set(ws, { tournamentCode: code, playerId: player.playerId });
    this.broadcast(t);
  }

  public handleLeave(ws: WebSocket, code: string, playerId: string): void {
    const t = this.tournaments.get(code.toUpperCase());
    if (!t) return;
    const leaving = t.players.get(playerId);
    if (!leaving || leaving.socket !== ws) return;

    this.sendJson(ws, { type: 'tournament:left', tournamentCode: t.tournamentCode });

    if (t.status === 'waiting') {
      const wasHost = leaving.isHost;
      t.players.delete(playerId);
      // Reseed cleanly
      let seed = 1;
      for (const p of t.players.values()) {
        p.seed = seed++;
      }
      if (t.players.size === 0) {
        this.clearAllTimers(t);
        this.tournaments.delete(t.tournamentCode);
        return;
      }
      if (wasHost) {
        const nextHost = Array.from(t.players.values())[0];
        if (nextHost) {
          nextHost.isHost = true;
          t.hostId = nextHost.playerId;
        }
      }
      this.broadcast(t);
    } else {
      const wasHost = leaving.isHost;
      leaving.isHost = false;
      leaving.socket = null;
      leaving.connected = false;
      if (wasHost) {
        const nextHost =
          Array.from(t.players.values()).find((p) => p.connected) ||
          Array.from(t.players.values()).find((p) => p.playerId !== playerId);
        if (nextHost) {
          nextHost.isHost = true;
          t.hostId = nextHost.playerId;
        }
      }
      this.broadcast(t);
    }
  }

  public handleStart(ws: WebSocket, code: string, playerId: string): void {
    const t = this.tournaments.get(code.toUpperCase());
    if (!t) return;
    const host = t.players.get(t.hostId);
    if (t.hostId !== playerId || t.status !== 'waiting' || !host || host.socket !== ws) return;
    if (t.players.size < 2) {
      this.sendJson(ws, {
        type: 'tournament:error',
        message: 'At least 2 players must join before starting the bracket.',
      });
      return;
    }

    // Seed players in balanced tournament slots (unfilled slots become BYEs)
    const playersSorted = Array.from(t.players.values()).sort((a, b) => a.seed - b.seed);
    const seedOrder = buildBracketSeedOrder(t.size);
    const firstRound = t.rounds[0];

    for (let slot = 0; slot < t.size; slot++) {
      const seedIdx = seedOrder[slot];
      const p = playersSorted[seedIdx] || null;
      const match = firstRound[Math.floor(slot / 2)];
      if (!match) continue;
      if (slot % 2 === 0) {
        match.playerAId = p ? p.playerId : null;
        match.runtimeA = p ? makeRuntime(p.playerId) : null;
      } else {
        match.playerBId = p ? p.playerId : null;
        match.runtimeB = p ? makeRuntime(p.playerId) : null;
      }
    }

    this.launchRound(t, 0);
  }

  public handleNextRound(ws: WebSocket, code: string, playerId: string): void {
    const t = this.tournaments.get(code.toUpperCase());
    if (!t || t.hostId !== playerId || t.status !== 'round_complete') return;
    const host = t.players.get(t.hostId);
    if (!host || host.socket !== ws) return;
    this.launchRound(t, t.currentRoundIndex + 1);
  }

  public handleAnswer(
    ws: WebSocket,
    code: string,
    matchId: string,
    playerId: string,
    questionIndex: number,
    selectedIndex: number
  ): void {
    const t = this.tournaments.get(code.toUpperCase());
    if (!t || t.status !== 'in_progress') return;
    const round = t.rounds[t.currentRoundIndex];
    if (!round) return;
    const match = round.find((m) => m.matchId === matchId);
    if (!match || match.status !== 'question') return;
    if (questionIndex !== match.currentQuestionIndex) return;
    if (!Number.isInteger(selectedIndex) || selectedIndex < 0 || selectedIndex > 3) return;

    const rt =
      match.runtimeA?.playerId === playerId
        ? match.runtimeA
        : match.runtimeB?.playerId === playerId
        ? match.runtimeB
        : null;
    if (!rt) return;
    const playerRec = t.players.get(playerId);
    if (!playerRec || playerRec.socket !== ws) return;

    if (rt.answers.has(questionIndex)) {
      this.sendJson(ws, {
        type: 'tournament:answer_ack',
        matchId,
        questionIndex,
        selectedIndex,
        accepted: false,
      });
      return;
    }

    const q = match.questions[questionIndex];
    const diffCfg = DIFFICULTY_CONFIG[q.difficulty];
    const now = Date.now();
    const startedAt = match.questionStartedAt || now;
    const responseMs = Math.max(0, Math.min(QUESTION_TIME_MS, now - startedAt));
    const remainingMs = Math.max(0, (match.questionEndsAt || now) - now);
    const isCorrect = selectedIndex === q.correctIndex;
    const basePoints = isCorrect ? diffCfg.basePoints : 0;
    const speedBonus = isCorrect
      ? Math.round(diffCfg.basePoints * 0.5 * (remainingMs / QUESTION_TIME_MS))
      : 0;
    const pointsAwarded = basePoints + speedBonus;

    rt.answers.set(questionIndex, {
      questionIndex,
      selectedIndex,
      isCorrect,
      responseMs,
      pointsAwarded,
      speedBonus,
      basePoints: diffCfg.basePoints,
    });
    rt.answeredCount += 1;
    rt.totalResponseMs += responseMs;
    if (isCorrect) {
      rt.score += pointsAwarded;
      rt.correctCount += 1;
    }

    this.sendJson(ws, {
      type: 'tournament:answer_ack',
      matchId,
      questionIndex,
      selectedIndex,
      accepted: true,
    });

    const bothDone =
      Boolean(match.runtimeA?.answers.has(questionIndex)) &&
      Boolean(match.runtimeB?.answers.has(questionIndex));

    if (bothDone) {
      this.revealMatchQuestion(t, match);
    } else {
      this.broadcast(t);
    }
  }

  public handleDisconnect(ws: WebSocket): void {
    const meta = this.socketMeta.get(ws);
    if (!meta) return;
    const t = this.tournaments.get(meta.tournamentCode);
    if (!t) return;
    const p = t.players.get(meta.playerId);
    if (p && p.socket === ws) {
      p.socket = null;
      p.connected = false;
      p.lastSeenAt = Date.now();
      this.broadcast(t);
    }
  }

  private cleanupStale(): void {
    const now = Date.now();
    for (const [code, t] of this.tournaments.entries()) {
      const anyOnline = Array.from(t.players.values()).some((p) => p.connected);
      const idleMs = now - t.updatedAt;
      if ((!anyOnline && idleMs > 1000 * 60 * 10) || idleMs > TOURNAMENT_IDLE_TTL_MS) {
        this.clearAllTimers(t);
        this.tournaments.delete(code);
      }
    }
  }
}
