import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import { z } from 'zod';
import { ALL_SEED_QUESTIONS } from './src/shared/questionsSeed';
import { TournamentManager } from './src/server/tournaments';
import crypto from 'crypto';
import { AntiCheatGuard } from './src/server/antiCheat';
import { AnalyticsStore } from './src/server/analytics';
import {
  MatchmakingService,
  createBotOpponent,
  type MatchPairing,
} from './src/server/matchmaking';
import { PresenceRegistry } from './src/server/presence';
import { requireAdminHttp, requireAuthHttp } from './src/server/authVerify';
import { StripeBillingService } from './src/server/stripeBilling';
import {
  DEFAULT_MMR,
  calculateRankedEloDelta,
  findDuplicateClusters,
  getCurrentSeasonKey,
  getLeagueForMmr,
  validateQuestionIntegrity,
} from './src/shared/competitive';
import {
  DEFAULT_CATEGORIES,
  DIFFICULTY_CONFIG,
  getEffectiveTimeLimitMs,
  getQuestionProgression,
  isValidAvatarGlowId,
  isValidReactionId,
  isValidVictoryEmoteId,
  normalizeQuestionText,
  toCategoryKey,
} from './src/shared/constants';
import type {
  ActiveRoomSummary,
  AppLanguage,
  ClientWsMessage,
  DifficultyLevel,
  DirectRoomInvite,
  FriendPresenceEntry,
  GameMode,
  LeagueId,
  LifelineNotice,
  MatchBreakdown,
  PlayerAnswerRecord,
  PublicLobbyListing,
  PublicRoomSnapshot,
  RematchInvite,
  RevealSummary,
  RewardReceipt,
  RoomPlayer,
  RoomReactionEvent,
  RoomStanding,
  RoomStatus,
  RoundCount,
  ServerWsMessage,
  StatBucket,
  TimerPreset,
  TriviaQuestion,
} from './src/shared/types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const COUNTDOWN_MS = 3200;
const REVEAL_MS = 3400;
const MAX_ROOM_PLAYERS = 8;
const MAX_ACTIVE_ROOMS = 500;
const ROOM_IDLE_TTL_MS = 1000 * 60 * 30; // 30 min idle cleanup

interface ServerPlayer extends RoomPlayer {
  socket: WebSocket | null;
  answers: Map<number, PlayerAnswerRecord>;
  usedLifelinesSet: Set<'fiftyFifty' | 'extraTime'>;
  lastSeenAt: number;
  botTargetAccuracy?: number;
  ratingDelta?: number;
  ratingAfter?: number;
}

interface ServerRoom {
  roomCode: string;
  hostId: string;
  mode: GameMode;
  category: string;
  language: AppLanguage;
  isPublic: boolean;
  questionCount: RoundCount;
  timerPreset: TimerPreset;
  isRanked: boolean;
  isBotMatch: boolean;
  seasonKey: string;
  packTitle: string | null;
  maxPlayers: number;
  status: RoomStatus;
  questions: TriviaQuestion[];
  currentQuestionIndex: number;
  currentQuestionToken: string | null;
  currentTurnPlayerId: string | null;
  turnOrder: string[];
  turnPointer: number;
  countdownEndsAt: number | null;
  questionStartedAt: number | null;
  questionEndsAt: number | null;
  revealEndsAt: number | null;
  startedAt: number | null;
  finishedAt: number | null;
  lastReveal: RevealSummary | null;
  lastLifelineNotice: LifelineNotice | null;
  rewardReceipts: Record<string, RewardReceipt>;
  rematchInvite: RematchInvite | null;
  sourceRoomCode?: string | null;
  players: Map<string, ServerPlayer>;
  timers: {
    countdown?: NodeJS.Timeout;
    question?: NodeJS.Timeout;
    reveal?: NodeJS.Timeout;
    botAnswer?: NodeJS.Timeout;
  };
  createdAt: number;
  updatedAt: number;
}

const rooms = new Map<string, ServerRoom>();
const socketMeta = new WeakMap<WebSocket, { roomCode: string; playerId: string }>();

// Active server question pool (EN + RO bilingual seed pool)
const serverQuestionPool: TriviaQuestion[] = [...ALL_SEED_QUESTIONS];
const tournamentManager = new TournamentManager(serverQuestionPool);
const antiCheat = new AntiCheatGuard();
const analytics = new AnalyticsStore();
const matchmaking = new MatchmakingService();
const presence = new PresenceRegistry();
const stripeBilling = new StripeBillingService();
const socketIds = new WeakMap<WebSocket, string>();

function clearRoomTimers(room: ServerRoom): void {
  if (room.timers.countdown) clearTimeout(room.timers.countdown);
  if (room.timers.question) clearTimeout(room.timers.question);
  if (room.timers.reveal) clearTimeout(room.timers.reveal);
  if (room.timers.botAnswer) clearTimeout(room.timers.botAnswer);
  room.timers = {};
}

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 25; attempt++) {
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    if (!rooms.has(code)) return code;
  }
  return `Q${Date.now().toString(36).slice(-5).toUpperCase()}`;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function selectMatchQuestions(
  category: string,
  customQuestions?: TriviaQuestion[],
  customPackOnly = false,
  language: AppLanguage = 'en',
  questionCount: RoundCount = 10
): TriviaQuestion[] {
  if (customPackOnly && customQuestions && customQuestions.length >= 4) {
    return shuffle(customQuestions).slice(0, 20);
  }

  const langPool = serverQuestionPool.filter((q) => (q.language || 'en') === language);
  const baseServerPool = langPool.length >= 10 ? langPool : serverQuestionPool;
  const pool =
    customQuestions && customQuestions.length >= 4
      ? [...customQuestions, ...baseServerPool]
      : [...baseServerPool];

  const uniqueByHash = new Map<string, TriviaQuestion>();
  for (const q of pool) {
    if (q.status === 'flagged') continue;
    const h = `${q.language || 'en'}:${q.normalizedHash || normalizeQuestionText(q.text)}`;
    if (!uniqueByHash.has(h)) uniqueByHash.set(h, q);
  }
  const cleanPool = Array.from(uniqueByHash.values());

  const isAll = !category || category === 'All Categories' || category === 'all';
  const categoryFiltered = isAll
    ? cleanPool
    : cleanPool.filter((q) => q.category.toLowerCase() === category.toLowerCase());

  const usedIds = new Set<string>();
  const usedEntities = new Set<string>();
  const picked: TriviaQuestion[] = [];
  const progression = getQuestionProgression(questionCount);

  const getEntityKey = (q: TriviaQuestion): string | null => {
    const match = q.id.match(/^mb-[a-z]+-([a-z0-9]+)-/);
    return match ? `${q.category}:${match[1]}` : null;
  };

  for (const targetDiff of progression) {
    const pickFrom = (candidates: TriviaQuestion[], avoidSameEntity: boolean): TriviaQuestion | null => {
      const avail = candidates.filter((q) => {
        if (usedIds.has(q.id)) return false;
        if (avoidSameEntity) {
          const ent = getEntityKey(q);
          if (ent && usedEntities.has(ent)) return false;
        }
        return true;
      });
      if (avail.length === 0) return null;
      return shuffle(avail)[0];
    };

    const chosen =
      pickFrom(categoryFiltered.filter((q) => q.difficulty === targetDiff), true) ||
      pickFrom(categoryFiltered.filter((q) => q.difficulty === targetDiff), false) ||
      pickFrom(cleanPool.filter((q) => q.difficulty === targetDiff), true) ||
      pickFrom(cleanPool.filter((q) => q.difficulty === targetDiff), false) ||
      pickFrom(categoryFiltered, true) ||
      pickFrom(categoryFiltered, false) ||
      pickFrom(cleanPool, false);

    if (chosen) {
      usedIds.add(chosen.id);
      const ent = getEntityKey(chosen);
      if (ent) usedEntities.add(ent);
      picked.push(chosen);
    }
  }

  return picked;
}

function addToBucket(
  map: Record<string, StatBucket>,
  key: string,
  points: number,
  isCorrect: boolean
): void {
  const prev = map[key] || { points: 0, correct: 0, total: 0 };
  map[key] = {
    points: prev.points + points,
    correct: prev.correct + (isCorrect ? 1 : 0),
    total: prev.total + 1,
  };
}

function computePlayerBreakdown(room: ServerRoom, player: ServerPlayer): MatchBreakdown {
  const byCategory: Record<string, StatBucket> = {};
  const byDifficulty: Partial<Record<DifficultyLevel, StatBucket>> = {};
  const byCombo: Record<string, StatBucket> = {};

  if (room.mode === 'multiplayer_turn') {
    for (const [qIdx, rec] of player.answers.entries()) {
      const q = room.questions[qIdx];
      if (!q) continue;
      const catKey = toCategoryKey(q.category);
      if (!catKey) continue;
      const pts = rec.isCorrect ? rec.pointsAwarded : 0;
      addToBucket(byCategory, catKey, pts, rec.isCorrect);
      addToBucket(byDifficulty as Record<string, StatBucket>, q.difficulty, pts, rec.isCorrect);
      addToBucket(byCombo, `${catKey}__${q.difficulty}`, pts, rec.isCorrect);
    }
  } else {
    for (let qIdx = 0; qIdx < room.questions.length; qIdx++) {
      const q = room.questions[qIdx];
      const catKey = toCategoryKey(q.category);
      if (!catKey) continue;
      const rec = player.answers.get(qIdx);
      const isCorrect = Boolean(rec?.isCorrect);
      const pts = isCorrect ? rec!.pointsAwarded : 0;
      addToBucket(byCategory, catKey, pts, isCorrect);
      addToBucket(byDifficulty as Record<string, StatBucket>, q.difficulty, pts, isCorrect);
      addToBucket(byCombo, `${catKey}__${q.difficulty}`, pts, isCorrect);
    }
  }

  return { byCategory, byDifficulty, byCombo };
}

function buildStandings(room: ServerRoom): RoomStanding[] {
  const list = Array.from(room.players.values());
  const totalQuestions = room.questions.length || 1;
  list.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.correctCount !== a.correctCount) return b.correctCount - a.correctCount;
    const aAvg = a.answeredCount > 0 ? a.totalResponseMs / a.answeredCount : Infinity;
    const bAvg = b.answeredCount > 0 ? b.totalResponseMs / b.answeredCount : Infinity;
    return aAvg - bAvg;
  });

  return list.map((p, idx) => {
    const answered = p.answeredCount || 0;
    const accuracyPct = Math.round((p.correctCount / totalQuestions) * 100);
    const avgResponseMs = answered > 0 ? Math.round(p.totalResponseMs / answered) : 0;
    return {
      rank: idx + 1,
      playerId: p.playerId,
      username: p.username,
      avatarId: p.avatarId,
      avatarColor: p.avatarColor,
      equippedFrame: p.equippedFrame,
      avatarGlow: p.avatarGlow,
      victoryEmote: p.victoryEmote,
      score: p.score,
      correctCount: p.correctCount,
      totalQuestions,
      accuracyPct,
      avgResponseMs,
      bestStreak: p.bestStreak,
      isBot: p.isBot,
      rating: p.rating,
      league: p.league,
      ratingDelta: p.ratingDelta,
      ratingAfter: p.ratingAfter,
      suspiciousFlags: p.suspiciousFlags,
      ...(room.status === 'finished' ? { breakdown: computePlayerBreakdown(room, p) } : {}),
    };
  });
}

function serializeRoom(room: ServerRoom): PublicRoomSnapshot {
  const currentQ =
    room.status === 'question' || room.status === 'reveal'
      ? room.questions[room.currentQuestionIndex] || null
      : null;

  const diffKey: DifficultyLevel = currentQ?.difficulty || 'easy';
  const diffCfg = DIFFICULTY_CONFIG[diffKey];

  const players: RoomPlayer[] = Array.from(room.players.values()).map((p) => ({
    playerId: p.playerId,
    username: p.username,
    avatarId: p.avatarId,
    avatarColor: p.avatarColor,
    equippedFrame: p.equippedFrame,
    avatarGlow: p.avatarGlow,
    victoryEmote: p.victoryEmote,
    isHost: p.isHost,
    isReady: p.isReady,
    connected: p.connected,
    isBot: p.isBot,
    rating: p.rating,
    league: p.league,
    score: p.score,
    streak: p.streak,
    bestStreak: p.bestStreak,
    correctCount: p.correctCount,
    totalResponseMs: p.totalResponseMs,
    answeredCount: p.answeredCount,
    hasAnsweredCurrent: p.answers.has(room.currentQuestionIndex),
    lastPointsDelta: p.lastPointsDelta,
    lastAnswerCorrect: p.lastAnswerCorrect,
    usedLifelines: Array.from(p.usedLifelinesSet),
    suspiciousFlags: p.suspiciousFlags,
  }));

  // NEVER leak correctIndex while status === 'question'
  return {
    roomCode: room.roomCode,
    hostId: room.hostId,
    mode: room.mode,
    category: room.category,
    language: room.language,
    isPublic: room.isPublic,
    questionCount: room.questionCount,
    timerPreset: room.timerPreset,
    isRanked: room.isRanked,
    isBotMatch: room.isBotMatch,
    seasonKey: room.seasonKey,
    packTitle: room.packTitle,
    maxPlayers: room.maxPlayers,
    status: room.status,
    totalQuestions: room.questions.length,
    currentQuestionIndex: room.currentQuestionIndex,
    currentTurnPlayerId: room.currentTurnPlayerId,
    countdownEndsAt: room.countdownEndsAt,
    questionStartedAt: room.questionStartedAt,
    questionEndsAt: room.questionEndsAt,
    revealEndsAt: room.revealEndsAt,
    serverNow: Date.now(),
    players,
    currentQuestion: currentQ
      ? {
          id: currentQ.id,
          text: currentQ.text,
          category: currentQ.category,
          difficulty: currentQ.difficulty,
          options: currentQ.options,
          basePoints: diffCfg.basePoints,
          timeLimitMs: getEffectiveTimeLimitMs(currentQ.difficulty, room.timerPreset),
          language: (currentQ.language || 'en') as AppLanguage,
          questionToken: room.status === 'question' ? room.currentQuestionToken || undefined : undefined,
        }
      : null,
    reveal: room.status === 'reveal' ? room.lastReveal : null,
    standings: buildStandings(room),
    lastLifelineNotice: room.lastLifelineNotice,
    rewardReceipts: room.status === 'finished' ? room.rewardReceipts : undefined,
    rematchInvite: room.status === 'finished' ? room.rematchInvite : null,
    startedAt: room.startedAt,
    finishedAt: room.finishedAt,
    createdAt: room.createdAt,
  };
}

function sendJson(ws: WebSocket | null, payload: ServerWsMessage): void {
  if (!ws || ws.readyState !== WebSocket.OPEN) return;
  try {
    ws.send(JSON.stringify(payload));
  } catch {
    // Ignore closed socket races
  }
}

function computePresenceEntry(playerId: string): FriendPresenceEntry {
  const now = Date.now();
  if (!presence.isOnline(playerId)) {
    return {
      playerId,
      status: 'offline',
      roomCode: null,
      isRoomPublic: false,
      updatedAt: now,
    };
  }

  for (const r of rooms.values()) {
    const p = r.players.get(playerId);
    if (p && p.connected) {
      if (r.status === 'waiting') {
        return {
          playerId,
          status: 'in_room',
          roomCode: r.isPublic ? r.roomCode : null,
          isRoomPublic: r.isPublic,
          updatedAt: now,
        };
      }
      if (r.status === 'countdown' || r.status === 'question' || r.status === 'reveal') {
        return {
          playerId,
          status: 'in_match',
          roomCode: null,
          isRoomPublic: r.isPublic,
          updatedAt: now,
        };
      }
    }
  }

  return {
    playerId,
    status: 'online',
    roomCode: null,
    isRoomPublic: false,
    updatedAt: now,
  };
}

function broadcastRoom(room: ServerRoom): void {
  room.updatedAt = Date.now();
  const snapshot = serializeRoom(room);
  const message: ServerWsMessage = { type: 'room:state', room: snapshot };
  const serialized = JSON.stringify(message);
  for (const player of room.players.values()) {
    if (player.socket && player.socket.readyState === WebSocket.OPEN) {
      const meta = socketMeta.get(player.socket);
      if (meta && meta.roomCode !== room.roomCode) continue;
      try {
        player.socket.send(serialized);
      } catch {
        // ignore closed sockets
      }
    }
    if (!player.isBot) {
      presence.notifyUserStateChange(player.playerId, computePresenceEntry(player.playerId));
    }
  }
}

function beginCountdown(
  room: ServerRoom,
  customQuestions?: TriviaQuestion[],
  keepExistingQuestions = false
): void {
  clearRoomTimers(room);
  if (!keepExistingQuestions) {
    room.questions = selectMatchQuestions(
      room.category,
      customQuestions,
      false,
      room.language,
      room.questionCount
    );
  }
  room.currentQuestionIndex = 0;
  room.currentQuestionToken = null;
  room.turnOrder = Array.from(room.players.keys());
  room.turnPointer = 0;
  room.currentTurnPlayerId =
    room.mode === 'multiplayer_turn' ? room.turnOrder[0] || null : null;
  room.lastReveal = null;
  room.lastLifelineNotice = null;
  room.rewardReceipts = {};
  room.rematchInvite = null;
  room.startedAt = Date.now();
  room.finishedAt = null;

  for (const p of room.players.values()) {
    p.score = 0;
    p.streak = 0;
    p.bestStreak = 0;
    p.correctCount = 0;
    p.totalResponseMs = 0;
    p.answeredCount = 0;
    p.hasAnsweredCurrent = false;
    p.lastPointsDelta = 0;
    p.lastAnswerCorrect = null;
    p.ratingDelta = undefined;
    p.ratingAfter = undefined;
    p.suspiciousFlags = 0;
    p.answers.clear();
    p.usedLifelinesSet.clear();
  }

  room.status = 'countdown';
  room.countdownEndsAt = Date.now() + COUNTDOWN_MS;
  room.questionStartedAt = null;
  room.questionEndsAt = null;
  room.revealEndsAt = null;
  broadcastRoom(room);

  room.timers.countdown = setTimeout(() => {
    startQuestion(room);
  }, COUNTDOWN_MS);
}

function scheduleBotAnswer(room: ServerRoom, qIdx: number): void {
  const bot = Array.from(room.players.values()).find((p) => p.isBot);
  if (!bot) return;
  const q = room.questions[qIdx];
  if (!q) return;
  const cfg = DIFFICULTY_CONFIG[q.difficulty];
  const effectiveTimeLimitMs = getEffectiveTimeLimitMs(q.difficulty, room.timerPreset);
  const delayMs = Math.min(
    effectiveTimeLimitMs - 1400,
    Math.max(1800, Math.round(2100 + Math.random() * 5800))
  );

  room.timers.botAnswer = setTimeout(() => {
    if (room.status !== 'question' || room.currentQuestionIndex !== qIdx) return;
    if (bot.answers.has(qIdx)) return;

    const acc = bot.botTargetAccuracy ?? 0.62;
    const isCorrect = Math.random() < acc;
    let selectedIndex = q.correctIndex;
    if (!isCorrect) {
      const wrong = [0, 1, 2, 3].filter((i) => i !== q.correctIndex);
      selectedIndex = wrong[Math.floor(Math.random() * wrong.length)];
    }

    const now = Date.now();
    const startedAt = room.questionStartedAt || now;
    const rawResponseMs = Math.max(400, Math.min(effectiveTimeLimitMs, now - startedAt));
    const remainingMs = Math.max(0, (room.questionEndsAt || now) - now);
    const basePoints = isCorrect ? cfg.basePoints : 0;
    const speedBonus = isCorrect
      ? Math.round(cfg.basePoints * 0.5 * (remainingMs / effectiveTimeLimitMs))
      : 0;
    const pointsAwarded = basePoints + speedBonus;

    bot.answers.set(qIdx, {
      questionIndex: qIdx,
      selectedIndex,
      isCorrect,
      responseMs: rawResponseMs,
      pointsAwarded,
      speedBonus,
      basePoints: cfg.basePoints,
    });
    bot.hasAnsweredCurrent = true;
    bot.answeredCount += 1;
    bot.totalResponseMs += rawResponseMs;
    bot.lastPointsDelta = pointsAwarded;
    bot.lastAnswerCorrect = isCorrect;
    if (isCorrect) {
      bot.score += pointsAwarded;
      bot.correctCount += 1;
      bot.streak += 1;
      if (bot.streak > bot.bestStreak) bot.bestStreak = bot.streak;
    } else {
      bot.streak = 0;
    }

    const allAnswered = Array.from(room.players.values())
      .filter((p) => p.connected)
      .every((p) => p.answers.has(qIdx));

    if (allAnswered) {
      revealQuestion(room);
    } else {
      broadcastRoom(room);
    }
  }, delayMs);
}

function startQuestion(room: ServerRoom): void {
  clearRoomTimers(room);
  if (room.currentQuestionIndex >= room.questions.length) {
    finishRoom(room);
    return;
  }

  const q = room.questions[room.currentQuestionIndex];
  const effectiveTimeLimitMs = getEffectiveTimeLimitMs(q.difficulty, room.timerPreset);
  const now = Date.now();

  if (room.mode === 'multiplayer_turn') {
    const activeIds = Array.from(room.players.keys());
    if (activeIds.length > 0) {
      room.currentTurnPlayerId = activeIds[room.turnPointer % activeIds.length];
    }
  } else {
    room.currentTurnPlayerId = null;
  }

  for (const p of room.players.values()) {
    p.hasAnsweredCurrent = false;
    p.lastPointsDelta = 0;
    p.lastAnswerCorrect = null;
  }

  room.status = 'question';
  room.currentQuestionToken = antiCheat.replayGuard.issueQuestionToken();
  room.countdownEndsAt = null;
  room.questionStartedAt = now;
  room.questionEndsAt = now + effectiveTimeLimitMs;
  room.revealEndsAt = null;
  room.lastReveal = null;
  room.lastLifelineNotice = null;
  broadcastRoom(room);

  if (room.isBotMatch) {
    scheduleBotAnswer(room, room.currentQuestionIndex);
  }

  room.timers.question = setTimeout(() => {
    revealQuestion(room);
  }, effectiveTimeLimitMs + 150);
}

function revealQuestion(room: ServerRoom): void {
  if (room.status !== 'question') return;
  clearRoomTimers(room);

  const qIdx = room.currentQuestionIndex;
  const q = room.questions[qIdx];
  const optionCounts: [number, number, number, number] = [0, 0, 0, 0];
  const playerResults: RevealSummary['playerResults'] = {};

  for (const p of room.players.values()) {
    const rec = p.answers.get(qIdx);
    if (rec) {
      if (rec.selectedIndex >= 0 && rec.selectedIndex <= 3) {
        optionCounts[rec.selectedIndex] += 1;
      }
      playerResults[p.playerId] = {
        selectedIndex: rec.selectedIndex,
        isCorrect: rec.isCorrect,
        responseMs: rec.responseMs,
        pointsAwarded: rec.pointsAwarded,
        speedBonus: rec.speedBonus,
        basePoints: rec.basePoints,
      };
    } else {
      const isTurnMiss = room.mode !== 'multiplayer_turn' || room.currentTurnPlayerId === p.playerId;
      if (isTurnMiss) {
        p.streak = 0;
        p.lastPointsDelta = 0;
        p.lastAnswerCorrect = false;
      }
      playerResults[p.playerId] = {
        selectedIndex: -1,
        isCorrect: false,
        responseMs: getEffectiveTimeLimitMs(q.difficulty, room.timerPreset),
        pointsAwarded: 0,
        speedBonus: 0,
        basePoints: DIFFICULTY_CONFIG[q.difficulty].basePoints,
      };
    }
  }

  room.status = 'reveal';
  room.questionEndsAt = null;
  room.revealEndsAt = Date.now() + REVEAL_MS;
  room.lastReveal = {
    questionIndex: qIdx,
    correctIndex: q.correctIndex,
    explanation: q.explanation,
    optionCounts,
    playerResults,
  };
  broadcastRoom(room);

  room.timers.reveal = setTimeout(() => {
    advanceFromReveal(room);
  }, REVEAL_MS);
}

function advanceFromReveal(room: ServerRoom): void {
  if (room.status !== 'reveal') return;
  clearRoomTimers(room);
  room.currentQuestionIndex += 1;
  room.turnPointer += 1;
  if (room.currentQuestionIndex >= room.questions.length) {
    finishRoom(room);
  } else {
    startQuestion(room);
  }
}

function finishRoom(room: ServerRoom): void {
  // Atomic guard: prevent double finalization, duplicate Elo deltas, or duplicate receipts
  if (room.status === 'finished') return;
  clearRoomTimers(room);
  room.status = 'finished';
  room.countdownEndsAt = null;
  room.questionEndsAt = null;
  room.revealEndsAt = null;
  room.currentTurnPlayerId = null;
  room.currentQuestionToken = null;
  room.finishedAt = Date.now();

  const durationMs = Math.max(0, room.finishedAt - (room.startedAt || room.createdAt));

  // Server-authoritative Elo rating changes for ranked matches
  if (room.isRanked && room.players.size >= 2) {
    const playersArr = Array.from(room.players.values()).sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.correctCount !== a.correctCount) return b.correctCount - a.correctCount;
      const aAvg = a.answeredCount > 0 ? a.totalResponseMs / a.answeredCount : Infinity;
      const bAvg = b.answeredCount > 0 ? b.totalResponseMs / b.answeredCount : Infinity;
      return aAvg - bAvg;
    });
    const p1 = playersArr[0];
    const p2 = playersArr[1];
    const tied = p1.score === p2.score && p1.correctCount === p2.correctCount;
    const score1 = tied ? 0.5 : 1;
    const score2 = tied ? 0.5 : 0;

    const r1 = p1.rating ?? DEFAULT_MMR;
    const r2 = p2.rating ?? DEFAULT_MMR;
    const out1 = calculateRankedEloDelta({
      playerRating: r1,
      opponentRating: r2,
      actualScore: score1,
      isBotFallback: room.isBotMatch,
    });
    const out2 = calculateRankedEloDelta({
      playerRating: r2,
      opponentRating: r1,
      actualScore: score2,
      isBotFallback: room.isBotMatch,
    });
    p1.ratingDelta = out1.delta;
    p1.ratingAfter = out1.ratingAfter;
    p1.league = out1.nextLeague;
    p2.ratingDelta = out2.delta;
    p2.ratingAfter = out2.ratingAfter;
    p2.league = out2.nextLeague;
  }

  // Sign HMAC-SHA256 reward receipts for every human participant
  const receipts: Record<string, RewardReceipt> = {};
  const humanIds: string[] = [];
  const winnerId = buildStandings(room)[0]?.playerId || '';
  for (const p of room.players.values()) {
    if (p.isBot) continue;
    humanIds.push(p.playerId);
    const isWin = p.playerId === winnerId;
    const xpAwarded = Math.min(1500, 40 + p.correctCount * 10 + (isWin ? 60 : 0));
    const qCoinsAwarded = Math.min(250, 15 + p.correctCount * 4 + (isWin ? 35 : 0));
    receipts[p.playerId] = antiCheat.receiptSigner.signReceipt({
      roomCode: room.roomCode,
      matchId: `${room.roomCode}-${room.finishedAt}`,
      playerId: p.playerId,
      score: p.score,
      xpAwarded,
      qCoinsAwarded,
      ratingDelta: p.ratingDelta ?? 0,
      issuedAt: room.finishedAt,
    });
  }
  room.rewardReceipts = receipts;

  analytics.recordMatchCompleted({
    isRanked: room.isRanked,
    durationMs,
    playerIds: humanIds,
  });

  broadcastRoom(room);
}

function handleAnswerSubmit(
  room: ServerRoom,
  player: ServerPlayer,
  questionIndex: number,
  selectedIndex: number,
  ws: WebSocket,
  questionToken?: string,
  clientNonce?: string
): void {
  // Anti-cheat rate limit: max 6 submissions per 3 seconds per player
  if (!antiCheat.rateLimiter.allow(`ans:${player.playerId}`, 6, 3000)) {
    antiCheat.recordEvent('rate_limit', player.playerId, `Answer burst in room ${room.roomCode}`, {
      matchId: room.roomCode,
      severity: 'medium',
      actionTaken: 'rate_limited',
    });
    sendJson(ws, { type: 'room:error', message: 'Submitting too fast. Please wait a moment.' });
    return;
  }

  // Reject invalid states, wrong question index, duplicate submissions, or wrong turn
  if (room.status !== 'question') return;
  if (questionIndex !== room.currentQuestionIndex) return;
  if (selectedIndex < 0 || selectedIndex > 3 || !Number.isInteger(selectedIndex)) return;
  if (player.answers.has(questionIndex)) {
    antiCheat.recordEvent('duplicate', player.playerId, `Duplicate answer Q${questionIndex + 1} in ${room.roomCode}`, {
      matchId: room.roomCode,
      severity: 'low',
      actionTaken: 'rejected',
    });
    sendJson(ws, { type: 'answer:ack', questionIndex, selectedIndex, accepted: false });
    return;
  }
  if (room.mode === 'multiplayer_turn' && room.currentTurnPlayerId !== player.playerId) {
    sendJson(ws, { type: 'room:error', message: 'Wait for your turn to answer.' });
    return;
  }

  // Replay protection via cryptographic questionToken + clientNonce
  const replayCheck = antiCheat.replayGuard.validateAndConsume({
    expectedToken: room.currentQuestionToken,
    providedToken: questionToken,
    playerId: player.playerId,
    clientNonce,
    requireToken: room.isRanked,
  });
  if (!replayCheck.ok) {
    antiCheat.recordEvent('replay', player.playerId, replayCheck.reason || 'Replay rejected', {
      matchId: room.roomCode,
      severity: 'high',
      actionTaken: 'rejected',
    });
    sendJson(ws, { type: 'answer:ack', questionIndex, selectedIndex, accepted: false });
    return;
  }

  const q = room.questions[questionIndex];
  const cfg = DIFFICULTY_CONFIG[q.difficulty];
  const effectiveTimeLimitMs = getEffectiveTimeLimitMs(q.difficulty, room.timerPreset);
  const now = Date.now();
  const startedAt = room.questionStartedAt || now;
  const rawResponseMs = Math.max(0, Math.min(effectiveTimeLimitMs, now - startedAt));
  const remainingMs = Math.max(0, Math.min(effectiveTimeLimitMs, (room.questionEndsAt || now) - now));
  const isCorrect = selectedIndex === q.correctIndex;
  const suspiciousSpeed = antiCheat.isSuspiciousSpeed(rawResponseMs);

  if (suspiciousSpeed) {
    // Flagged strictly as a review signal — never an automatic ban on a single fast answer
    player.suspiciousFlags = (player.suspiciousFlags || 0) + 1;
    antiCheat.recordEvent(
      'suspicious_speed',
      player.playerId,
      `${rawResponseMs}ms response on Q${questionIndex + 1} (${room.roomCode})`,
      {
        matchId: room.roomCode,
        severity: 'medium',
        actionTaken: 'flagged_for_review',
      }
    );
  }

  // Dynamic server-authoritative scoring: Base points + up to 50% speed bonus
  const basePoints = isCorrect ? cfg.basePoints : 0;
  const speedBonus = isCorrect
    ? Math.round(cfg.basePoints * 0.5 * (remainingMs / effectiveTimeLimitMs))
    : 0;
  const pointsAwarded = basePoints + speedBonus;

  const record: PlayerAnswerRecord = {
    questionIndex,
    selectedIndex,
    isCorrect,
    responseMs: rawResponseMs,
    pointsAwarded,
    speedBonus,
    basePoints: cfg.basePoints,
    suspiciousSpeed,
  };

  player.answers.set(questionIndex, record);
  player.hasAnsweredCurrent = true;
  player.answeredCount += 1;
  player.totalResponseMs += rawResponseMs;
  player.lastPointsDelta = pointsAwarded;
  player.lastAnswerCorrect = isCorrect;

  if (isCorrect) {
    player.score += pointsAwarded;
    player.correctCount += 1;
    player.streak += 1;
    if (player.streak > player.bestStreak) player.bestStreak = player.streak;
  } else {
    player.streak = 0;
  }

  analytics.recordQuestionAttempt(q.id, isCorrect, rawResponseMs);
  analytics.recordPlayerActivity(player.playerId);

  sendJson(ws, { type: 'answer:ack', questionIndex, selectedIndex, accepted: true });

  // Reveal immediately if solo, turn-based active player answered, or all connected players answered
  const shouldRevealNow =
    room.mode === 'solo' ||
    room.mode === 'multiplayer_turn' ||
    Array.from(room.players.values())
      .filter((p) => p.connected)
      .every((p) => p.answers.has(questionIndex));

  if (shouldRevealNow) {
    revealQuestion(room);
  } else {
    broadcastRoom(room);
  }
}

function createRankedRoomFromPairing(pairing: MatchPairing): void {
  const roomCode = generateRoomCode();
  const category = pairing.entryA.category || 'All Categories';
  const language: AppLanguage = pairing.entryA.language === 'ro' ? 'ro' : 'en';
  const questions = selectMatchQuestions(category, undefined, false, language);
  const seasonKey = getCurrentSeasonKey();

  const pA: ServerPlayer = {
    playerId: pairing.entryA.playerId,
    username: sanitizeText(pairing.entryA.username),
    avatarId: pairing.entryA.avatarId,
    avatarColor: pairing.entryA.avatarColor,
    equippedFrame: pairing.entryA.equippedFrame,
    avatarGlow: pairing.entryA.avatarGlow,
    victoryEmote: pairing.entryA.victoryEmote,
    isHost: true,
    isReady: true,
    connected: true,
    isBot: false,
    rating: pairing.entryA.rating,
    league: pairing.entryA.league,
    score: 0,
    streak: 0,
    bestStreak: 0,
    correctCount: 0,
    totalResponseMs: 0,
    answeredCount: 0,
    hasAnsweredCurrent: false,
    lastPointsDelta: 0,
    lastAnswerCorrect: null,
    suspiciousFlags: 0,
    socket: pairing.entryA.socket,
    answers: new Map(),
    usedLifelinesSet: new Set(),
    lastSeenAt: Date.now(),
  };

  const playersMap = new Map<string, ServerPlayer>([[pA.playerId, pA]]);
  const turnOrder = [pA.playerId];
  let oppName = '';
  let oppRating = DEFAULT_MMR;
  let oppLeague: LeagueId = 'silver';

  if (pairing.entryB) {
    const pB: ServerPlayer = {
      playerId: pairing.entryB.playerId,
      username: sanitizeText(pairing.entryB.username),
      avatarId: pairing.entryB.avatarId,
      avatarColor: pairing.entryB.avatarColor,
      equippedFrame: pairing.entryB.equippedFrame,
      avatarGlow: pairing.entryB.avatarGlow,
      victoryEmote: pairing.entryB.victoryEmote,
      isHost: false,
      isReady: true,
      connected: true,
      isBot: false,
      rating: pairing.entryB.rating,
      league: pairing.entryB.league,
      score: 0,
      streak: 0,
      bestStreak: 0,
      correctCount: 0,
      totalResponseMs: 0,
      answeredCount: 0,
      hasAnsweredCurrent: false,
      lastPointsDelta: 0,
      lastAnswerCorrect: null,
      suspiciousFlags: 0,
      socket: pairing.entryB.socket,
      answers: new Map(),
      usedLifelinesSet: new Set(),
      lastSeenAt: Date.now(),
    };
    playersMap.set(pB.playerId, pB);
    turnOrder.push(pB.playerId);
    oppName = pB.username;
    oppRating = pB.rating ?? DEFAULT_MMR;
    oppLeague = pB.league ?? 'silver';
  } else if (pairing.botOpponent) {
    const bot = pairing.botOpponent;
    const botPlayer: ServerPlayer = {
      playerId: bot.playerId,
      username: bot.username,
      avatarId: bot.avatarId,
      avatarColor: bot.avatarColor,
      isHost: false,
      isReady: true,
      connected: true,
      isBot: true,
      botTargetAccuracy: bot.targetAccuracy,
      rating: bot.rating,
      league: bot.league,
      score: 0,
      streak: 0,
      bestStreak: 0,
      correctCount: 0,
      totalResponseMs: 0,
      answeredCount: 0,
      hasAnsweredCurrent: false,
      lastPointsDelta: 0,
      lastAnswerCorrect: null,
      suspiciousFlags: 0,
      socket: null,
      answers: new Map(),
      usedLifelinesSet: new Set(),
      lastSeenAt: Date.now(),
    };
    playersMap.set(botPlayer.playerId, botPlayer);
    turnOrder.push(botPlayer.playerId);
    oppName = bot.username;
    oppRating = bot.rating;
    oppLeague = bot.league;
  }

  const room: ServerRoom = {
    roomCode,
    hostId: pA.playerId,
    mode: 'multiplayer_classic',
    category: sanitizeText(category),
    language,
    isPublic: false,
    questionCount: 10,
    timerPreset: 'standard',
    isRanked: true,
    isBotMatch: pairing.isBotFallback,
    seasonKey,
    packTitle: null,
    maxPlayers: 2,
    status: 'waiting',
    questions,
    currentQuestionIndex: 0,
    currentQuestionToken: null,
    currentTurnPlayerId: null,
    turnOrder,
    turnPointer: 0,
    countdownEndsAt: null,
    questionStartedAt: null,
    questionEndsAt: null,
    revealEndsAt: null,
    startedAt: null,
    finishedAt: null,
    lastReveal: null,
    lastLifelineNotice: null,
    rewardReceipts: {},
    rematchInvite: null,
    sourceRoomCode: null,
    players: playersMap,
    timers: {},
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  rooms.set(roomCode, room);
  socketMeta.set(pairing.entryA.socket, { roomCode, playerId: pA.playerId });
  if (pairing.entryB) {
    socketMeta.set(pairing.entryB.socket, { roomCode, playerId: pairing.entryB.playerId });
  }

  analytics.recordQueueMatched(pairing.waitMs, pairing.isBotFallback);

  sendJson(pairing.entryA.socket, {
    type: 'ranked:matched',
    roomCode,
    opponentName: oppName,
    opponentRating: oppRating,
    opponentLeague: oppLeague,
    isBotFallback: pairing.isBotFallback,
    waitMs: pairing.waitMs,
  });

  if (pairing.entryB) {
    sendJson(pairing.entryB.socket, {
      type: 'ranked:matched',
      roomCode,
      opponentName: pA.username,
      opponentRating: pA.rating ?? DEFAULT_MMR,
      opponentLeague: pA.league ?? 'silver',
      isBotFallback: false,
      waitMs: pairing.waitMs,
    });
  }

  beginCountdown(room, undefined, true);
}

// ---------- Input Validation Schemas ----------
const createRoomSchema = z.object({
  type: z.literal('room:create'),
  playerId: z.string().min(1).max(128).regex(/^[a-zA-Z0-9_-]+$/),
  username: z.string().trim().min(2).max(24),
  avatarId: z.string().min(1).max(32),
  avatarColor: z.string().min(4).max(16),
  equippedFrame: z.string().max(32).optional(),
  avatarGlow: z.string().max(32).optional(),
  victoryEmote: z.string().max(32).optional(),
  mode: z.enum(['solo', 'multiplayer_classic', 'multiplayer_turn']),
  category: z.string().min(2).max(64),
  language: z.enum(['en', 'ro']).optional(),
  isPublic: z.boolean().optional(),
  questionCount: z.union([z.literal(5), z.literal(10), z.literal(15)]).optional(),
  timerPreset: z.enum(['relaxed', 'standard', 'turbo']).optional(),
  maxPlayers: z.number().int().min(1).max(MAX_ROOM_PLAYERS).optional(),
  customQuestions: z.array(z.any()).max(100).optional(),
  packTitle: z.string().trim().max(64).optional(),
  customPackOnly: z.boolean().optional(),
});

const quickMatchSchema = z.object({
  type: z.literal('room:quick_match'),
  playerId: z.string().min(1).max(128).regex(/^[a-zA-Z0-9_-]+$/),
  username: z.string().trim().min(2).max(24),
  avatarId: z.string().min(1).max(32),
  avatarColor: z.string().min(4).max(16),
  equippedFrame: z.string().max(32).optional(),
  avatarGlow: z.string().max(32).optional(),
  victoryEmote: z.string().max(32).optional(),
  category: z.string().min(2).max(64),
  language: z.enum(['en', 'ro']).optional(),
  questionCount: z.union([z.literal(5), z.literal(10), z.literal(15)]).optional(),
  timerPreset: z.enum(['relaxed', 'standard', 'turbo']).optional(),
  rating: z.number().min(0).max(5000).optional(),
  customQuestions: z.array(z.any()).max(100).optional(),
});

const joinRoomSchema = z.object({
  type: z.literal('room:join'),
  roomCode: z.string().trim().min(4).max(12),
  playerId: z.string().min(1).max(128).regex(/^[a-zA-Z0-9_-]+$/),
  username: z.string().trim().min(2).max(24),
  avatarId: z.string().min(1).max(32),
  avatarColor: z.string().min(4).max(16),
  equippedFrame: z.string().max(32).optional(),
  avatarGlow: z.string().max(32).optional(),
  victoryEmote: z.string().max(32).optional(),
});

const rankedQueueJoinSchema = z.object({
  type: z.literal('ranked:queue_join'),
  playerId: z.string().min(1).max(128).regex(/^[a-zA-Z0-9_-]+$/),
  username: z.string().trim().min(2).max(24),
  avatarId: z.string().min(1).max(32),
  avatarColor: z.string().min(4).max(16),
  equippedFrame: z.string().max(32).optional(),
  avatarGlow: z.string().max(32).optional(),
  victoryEmote: z.string().max(32).optional(),
  rating: z.number().min(0).max(5000).optional(),
  league: z.enum(['bronze', 'silver', 'gold', 'diamond', 'elite']).optional(),
  category: z.string().min(2).max(64).optional(),
  language: z.enum(['en', 'ro']).optional(),
});

const checkDuplicateSchema = z.object({
  text: z.string().trim().min(4).max(320),
});

const presenceRegisterSchema = z.object({
  type: z.literal('presence:register'),
  playerId: z.string().min(1).max(128).regex(/^[a-zA-Z0-9_-]+$/),
  username: z.string().trim().min(2).max(24),
  avatarId: z.string().min(1).max(32),
  avatarColor: z.string().min(4).max(16),
  equippedFrame: z.string().max(32).optional(),
  friendIds: z.array(z.string().min(1).max(128).regex(/^[a-zA-Z0-9_-]+$/)).max(50),
});

const inviteSendSchema = z.object({
  type: z.literal('invite:send'),
  roomCode: z.string().trim().min(4).max(12),
  fromPlayerId: z.string().min(1).max(128).regex(/^[a-zA-Z0-9_-]+$/),
  toPlayerId: z.string().min(1).max(128).regex(/^[a-zA-Z0-9_-]+$/),
});

function sanitizeText(raw: string): string {
  return raw.replace(/[<>]/g, '').trim();
}

function validateCustomQuestions(rawList: unknown): TriviaQuestion[] {
  if (!Array.isArray(rawList)) return [];
  const valid: TriviaQuestion[] = [];
  for (const item of rawList.slice(0, 100)) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    if (
      typeof obj.text === 'string' &&
      obj.text.length >= 8 &&
      obj.text.length <= 320 &&
      typeof obj.category === 'string' &&
      ['easy', 'medium', 'hard', 'expert'].includes(String(obj.difficulty)) &&
      Array.isArray(obj.options) &&
      obj.options.length === 4 &&
      obj.options.every((o) => typeof o === 'string' && o.trim().length > 0) &&
      typeof obj.correctIndex === 'number' &&
      obj.correctIndex >= 0 &&
      obj.correctIndex <= 3
    ) {
      valid.push({
        id: typeof obj.id === 'string' && obj.id ? obj.id.slice(0, 64) : `cust-${valid.length}`,
        text: sanitizeText(obj.text),
        normalizedHash: normalizeQuestionText(obj.text),
        category: sanitizeText(obj.category).slice(0, 64),
        difficulty: obj.difficulty as DifficultyLevel,
        options: [
          sanitizeText(String(obj.options[0])).slice(0, 140),
          sanitizeText(String(obj.options[1])).slice(0, 140),
          sanitizeText(String(obj.options[2])).slice(0, 140),
          sanitizeText(String(obj.options[3])).slice(0, 140),
        ],
        correctIndex: Math.floor(obj.correctIndex),
        explanation: typeof obj.explanation === 'string' ? sanitizeText(obj.explanation).slice(0, 400) : '',
        status: 'approved',
        createdBy: 'admin',
      });
    }
  }
  return valid;
}

// Cleanup stale rooms periodically
const roomCleanupInterval = setInterval(() => {
  const now = Date.now();
  for (const [code, room] of rooms.entries()) {
    const anyConnected = Array.from(room.players.values()).some((p) => p.connected && !p.isBot);
    const idleMs = now - room.updatedAt;
    if ((!anyConnected && idleMs > 1000 * 60 * 5) || idleMs > ROOM_IDLE_TTL_MS) {
      clearRoomTimers(room);
      rooms.delete(code);
    }
  }
}, 60 * 1000);

// Global ranked matchmaking loop (1s resolution)
const matchmakingInterval = setInterval(() => {
  const now = Date.now();
  const pairings = matchmaking.tick(now);
  for (const pairing of pairings) {
    createRankedRoomFromPairing(pairing);
  }
  for (const entry of matchmaking.getEntries()) {
    if (entry.socket.readyState === WebSocket.OPEN) {
      sendJson(entry.socket, {
        type: 'ranked:queue_status',
        ...matchmaking.getStatusPayload(entry.playerId, now),
      });
    }
  }
}, 1000);

async function bootstrap() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Security headers compatible with AI Studio iframe preview
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  // Stripe webhook MUST receive raw body BEFORE express.json() for HMAC-SHA256 verification
  app.post(
    '/api/stripe/webhook',
    express.raw({ type: 'application/json', limit: '256kb' }),
    (req, res) => {
      const sig = req.headers['stripe-signature'];
      const verification = stripeBilling.verifyWebhookSignature(
        req.body as Buffer,
        typeof sig === 'string' ? sig : undefined
      );
      if (!verification.ok || !verification.event) {
        res.status(400).json({ error: verification.reason || 'Webhook verification failed.' });
        return;
      }
      const outcome = stripeBilling.processWebhookEvent(verification.event);
      res.json({ received: true, ...outcome });
    }
  );

  app.use(express.json({ limit: '256kb' }));

  // ---------- REST API Routes ----------
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      activeRooms: rooms.size,
      activeTournaments: tournamentManager.getActiveSummaries().length,
      seededQuestions: serverQuestionPool.length,
      categories: DEFAULT_CATEGORIES.length,
    });
  });

  app.get('/api/tournaments/active', (_req, res) => {
    res.json({ tournaments: tournamentManager.getActiveSummaries() });
  });

  app.get('/api/categories', (_req, res) => {
    res.json({ categories: DEFAULT_CATEGORIES });
  });

  // Public waiting-room browser: exposes ONLY non-sensitive room summaries for opt-in public lobbies
  app.get('/api/rooms/public', (_req, res) => {
    const listings: PublicLobbyListing[] = [];
    for (const room of rooms.values()) {
      if (!room.isPublic || room.isRanked || room.status !== 'waiting' || room.mode === 'solo') {
        continue;
      }
      const connectedCount = Array.from(room.players.values()).filter((p) => !p.isBot).length;
      if (connectedCount <= 0 || connectedCount >= room.maxPlayers) continue;
      const host = room.players.get(room.hostId);
      listings.push({
        roomCode: room.roomCode,
        hostName: host?.username || 'Host',
        mode: room.mode,
        category: room.category,
        language: room.language,
        questionCount: room.questionCount,
        timerPreset: room.timerPreset,
        playerCount: connectedCount,
        maxPlayers: room.maxPlayers,
        packTitle: room.packTitle,
        createdAt: room.createdAt,
      });
    }
    listings.sort((a, b) => b.createdAt - a.createdAt);
    res.json({ rooms: listings.slice(0, 24), serverNow: Date.now() });
  });

  // Safe deep-link preview metadata for a room code (no player IDs, tokens, or answers)
  app.get('/api/rooms/:code/info', (req, res) => {
    const clean = String(req.params.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
    const room = clean ? rooms.get(clean) : undefined;
    if (!room || room.status === 'finished') {
      res.status(404).json({ exists: false });
      return;
    }
    const host = room.players.get(room.hostId);
    res.json({
      exists: true,
      roomCode: room.roomCode,
      hostName: host?.username || 'Host',
      mode: room.mode,
      category: room.category,
      language: room.language,
      questionCount: room.questionCount,
      timerPreset: room.timerPreset,
      status: room.status,
      playerCount: Array.from(room.players.values()).filter((p) => !p.isBot).length,
      maxPlayers: room.maxPlayers,
    });
  });

  // iOS Universal Links verification manifest (set APPLE_TEAM_ID in production env)
  app.get('/.well-known/apple-app-site-association', (_req, res) => {
    const teamId = process.env.APPLE_TEAM_ID || 'TEAMID_PLACEHOLDER';
    res.setHeader('Content-Type', 'application/json');
    res.json({
      applinks: {
        details: [
          {
            appIDs: [`${teamId}.com.qvizora.app`],
            components: [
              { '/': '/room/*', comment: 'Join QVIZORA multiplayer rooms natively' },
            ],
          },
        ],
      },
    });
  });

  // Android App Links verification manifest (set ANDROID_SHA256_FINGERPRINT in production env)
  app.get('/.well-known/assetlinks.json', (_req, res) => {
    const fp = process.env.ANDROID_SHA256_FINGERPRINT || 'SHA256_FINGERPRINT_PLACEHOLDER';
    res.setHeader('Content-Type', 'application/json');
    res.json([
      {
        relation: ['delegate_permission/common.handle_all_urls'],
        target: {
          namespace: 'android_app',
          package_name: 'com.qvizora.app',
          sha256_cert_fingerprints: [fp],
        },
      },
    ]);
  });

  app.get('/api/questions/summary', (_req, res) => {
    const byCategory: Record<string, number> = {};
    const byDifficulty: Record<DifficultyLevel, number> = {
      easy: 0,
      medium: 0,
      hard: 0,
      expert: 0,
    };
    const byLanguage: Record<AppLanguage, number> = { en: 0, ro: 0 };
    for (const q of serverQuestionPool) {
      byCategory[q.category] = (byCategory[q.category] || 0) + 1;
      byDifficulty[q.difficulty] += 1;
      const lang: AppLanguage = q.language === 'ro' ? 'ro' : 'en';
      byLanguage[lang] += 1;
    }
    res.json({
      total: serverQuestionPool.length,
      byCategory,
      byDifficulty,
      byLanguage,
    });
  });

  app.get('/api/ranked/status', (_req, res) => {
    res.json({
      seasonKey: getCurrentSeasonKey(),
      queueSize: matchmaking.getSize(),
      activeRankedMatches: Array.from(rooms.values()).filter(
        (r) => r.isRanked && r.status !== 'finished'
      ).length,
      rewardSigningPersistent: antiCheat.receiptSigner.hasPersistentSecret(),
      rewardKeyRotationReady: antiCheat.receiptSigner.hasRotationSecret(),
      multiInstanceScalingReady: false,
      scalingNote: 'Single-instance in-memory queue & telemetry. Configure Redis for horizontal multi-instance deployment.',
    });
  });

  app.get('/api/stripe/status', (_req, res) => {
    res.json(stripeBilling.getStatus());
  });

  app.post('/api/stripe/create-checkout-session', requireAuthHttp, async (req, res) => {
    const appUrl =
      process.env.APP_URL?.trim() || `${req.protocol}://${req.get('host') || 'localhost:3000'}`;
    const result = await stripeBilling.createCheckoutSession({
      uid: req.authUser!.uid,
      email: req.authUser!.email,
      appUrl,
    });
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ url: result.url });
  });

  app.post('/api/rewards/verify', requireAuthHttp, (req, res) => {
    const receipt = req.body?.receipt;
    const redeem = Boolean(req.body?.redeem);
    const result = redeem
      ? antiCheat.receiptSigner.redeemReceipt(receipt, req.authUser!.uid)
      : antiCheat.receiptSigner.verifyReceipt(receipt);
    if (!result.ok) {
      antiCheat.recordEvent(
        'receipt_invalid',
        req.authUser!.uid,
        result.reason || 'Receipt verification failed',
        { severity: 'high', actionTaken: 'rejected' }
      );
      res.status(result.alreadyRedeemed ? 409 : 400).json(result);
      return;
    }
    res.json(result);
  });

  app.get('/api/questions/intelligence', requireAdminHttp, (_req, res) => {
    const telemetry = analytics.getQuestionTelemetry(serverQuestionPool);
    const duplicateClusters = findDuplicateClusters(serverQuestionPool, 0.72);
    const integrityIssues = serverQuestionPool
      .map((q) => validateQuestionIntegrity(q))
      .filter((item): item is NonNullable<typeof item> => Boolean(item));

    const byLanguage: Record<AppLanguage, number> = { en: 0, ro: 0 };
    for (const q of serverQuestionPool) {
      const lang: AppLanguage = q.language === 'ro' ? 'ro' : 'en';
      byLanguage[lang] += 1;
    }

    telemetry.sort((a, b) => b.attempts - a.attempts);

    res.json({
      generatedAt: Date.now(),
      totalQuestions: serverQuestionPool.length,
      byLanguage,
      duplicateClusters,
      integrityIssues,
      telemetry: telemetry.slice(0, 120),
    });
  });

  app.get('/api/admin/analytics', requireAdminHttp, (_req, res) => {
    res.json(
      analytics.buildSnapshot({
        currentQueueSize: matchmaking.getSize(),
        antiCheat,
        stripeStatus: stripeBilling.getStatus(),
      })
    );
  });

  app.get('/api/rooms/active', requireAdminHttp, (_req, res) => {
    const list: ActiveRoomSummary[] = Array.from(rooms.values())
      .filter((r) => r.mode !== 'solo')
      .map((r) => ({
        roomCode: r.roomCode,
        mode: r.mode,
        category: r.category,
        status: r.status,
        playerCount: Array.from(r.players.values()).filter((p) => p.connected).length,
        maxPlayers: r.maxPlayers,
        currentQuestionIndex: r.currentQuestionIndex,
        totalQuestions: r.questions.length,
        createdAt: r.createdAt,
      }));
    res.json({ rooms: list });
  });

  app.post('/api/admin/check-duplicate', requireAdminHttp, (req, res) => {
    const parsed = checkDuplicateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid question text.' });
      return;
    }
    const candidateHash = normalizeQuestionText(parsed.data.text);
    const candidateTokens = new Set(candidateHash.split(' ').filter((w) => w.length > 2));
    const matches: Array<{ id: string; text: string; similarity: number; category: string }> = [];

    for (const q of serverQuestionPool) {
      const qHash = q.normalizedHash || normalizeQuestionText(q.text);
      if (qHash === candidateHash) {
        matches.push({ id: q.id, text: q.text, similarity: 1, category: q.category });
        continue;
      }
      const qTokens = new Set(qHash.split(' ').filter((w) => w.length > 2));
      if (candidateTokens.size === 0 || qTokens.size === 0) continue;
      let overlap = 0;
      for (const tok of candidateTokens) {
        if (qTokens.has(tok)) overlap += 1;
      }
      const similarity = overlap / Math.max(candidateTokens.size, qTokens.size);
      if (similarity >= 0.6) {
        matches.push({
          id: q.id,
          text: q.text,
          similarity: Math.round(similarity * 100) / 100,
          category: q.category,
        });
      }
    }

    matches.sort((a, b) => b.similarity - a.similarity);
    res.json({ duplicate: matches.length > 0, matches: matches.slice(0, 5) });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 64 * 1024 });

  wss.on('connection', (ws: WebSocket) => {
    const wsId = `ws_${crypto.randomBytes(6).toString('hex')}`;
    socketIds.set(ws, wsId);

    ws.on('message', (raw) => {
      // Per-socket flood protection (cannot be bypassed by rotating playerId)
      if (!antiCheat.rateLimiter.allow(`wsflood:${wsId}`, 35, 5000)) {
        antiCheat.recordEvent('ws_flood', wsId, 'WebSocket frame rate limit exceeded', {
          severity: 'medium',
          actionTaken: 'rate_limited',
        });
        sendJson(ws, { type: 'room:error', message: 'Rate limit exceeded. Slow down.' });
        return;
      }

      let msg: ClientWsMessage;
      try {
        msg = JSON.parse(String(raw)) as ClientWsMessage;
      } catch {
        sendJson(ws, { type: 'room:error', message: 'Malformed message payload.' });
        return;
      }

      if (!msg || typeof msg.type !== 'string') return;

      if (msg.type === 'ping') {
        sendJson(ws, { type: 'pong', clientTime: msg.clientTime || 0, serverNow: Date.now() });
        return;
      }

      // ---------- Live Friend Presence & Direct Room Invites ----------
      if (msg.type === 'presence:register') {
        const parsed = presenceRegisterSchema.safeParse(msg);
        if (!parsed.success) return;
        const d = parsed.data;
        if (!antiCheat.rateLimiter.allow(`pres:${d.playerId}`, 12, 5000)) return;
        const entries = presence.register(
          ws,
          {
            playerId: d.playerId,
            username: sanitizeText(d.username) || 'Player',
            avatarId: d.avatarId,
            avatarColor: d.avatarColor,
            equippedFrame: d.equippedFrame,
          },
          d.friendIds,
          computePresenceEntry
        );
        sendJson(ws, { type: 'presence:snapshot', entries });
        return;
      }

      if (msg.type === 'invite:send') {
        const parsed = inviteSendSchema.safeParse(msg);
        if (!parsed.success) return;
        const { fromPlayerId, toPlayerId } = parsed.data;
        const roomCode = parsed.data.roomCode.toUpperCase();

        if (!antiCheat.rateLimiter.allow(`inv:${fromPlayerId}`, 6, 10000)) {
          sendJson(ws, {
            type: 'invite:ack',
            toPlayerId,
            roomCode,
            delivered: false,
            reason: 'rate_limited',
          });
          return;
        }
        if (fromPlayerId === toPlayerId) return;

        const targetRoom = rooms.get(roomCode);
        if (!targetRoom || targetRoom.status !== 'waiting') {
          sendJson(ws, {
            type: 'invite:ack',
            toPlayerId,
            roomCode,
            delivered: false,
            reason: 'room_unavailable',
          });
          return;
        }
        const senderPlayer = targetRoom.players.get(fromPlayerId);
        if (!senderPlayer || senderPlayer.socket !== ws) {
          sendJson(ws, {
            type: 'invite:ack',
            toPlayerId,
            roomCode,
            delivered: false,
            reason: 'not_in_room',
          });
          return;
        }
        if (targetRoom.players.size >= targetRoom.maxPlayers) {
          sendJson(ws, {
            type: 'invite:ack',
            toPlayerId,
            roomCode,
            delivered: false,
            reason: 'room_full',
          });
          return;
        }
        if (targetRoom.players.has(toPlayerId)) {
          sendJson(ws, {
            type: 'invite:ack',
            toPlayerId,
            roomCode,
            delivered: false,
            reason: 'already_in_room',
          });
          return;
        }
        if (!presence.isOnline(toPlayerId)) {
          sendJson(ws, {
            type: 'invite:ack',
            toPlayerId,
            roomCode,
            delivered: false,
            reason: 'offline',
          });
          return;
        }
        if (!presence.canSendInvite(fromPlayerId, toPlayerId, roomCode, 8000)) {
          sendJson(ws, {
            type: 'invite:ack',
            toPlayerId,
            roomCode,
            delivered: false,
            reason: 'cooldown',
          });
          return;
        }

        const now = Date.now();
        const invite: DirectRoomInvite = {
          inviteId: `inv_${crypto.randomBytes(6).toString('hex')}`,
          roomCode,
          fromPlayerId,
          fromUsername: senderPlayer.username,
          fromAvatarId: senderPlayer.avatarId,
          fromAvatarColor: senderPlayer.avatarColor,
          fromFrame: senderPlayer.equippedFrame,
          category: targetRoom.packTitle || targetRoom.category,
          mode: targetRoom.mode,
          questionCount: targetRoom.questionCount,
          timerPreset: targetRoom.timerPreset,
          playerCount: targetRoom.players.size,
          maxPlayers: targetRoom.maxPlayers,
          language: targetRoom.language,
          sentAt: now,
          expiresAt: now + 30000,
        };

        const delivered = presence.sendToUser(toPlayerId, {
          type: 'invite:received',
          invite,
        });
        sendJson(ws, {
          type: 'invite:ack',
          toPlayerId,
          roomCode,
          delivered,
          reason: delivered ? undefined : 'offline',
        });
        return;
      }

      // ---------- Bracket Tournament Events ----------
      if (msg.type === 'tournament:create') {
        tournamentManager.handleCreate(ws, msg);
        return;
      }
      if (msg.type === 'tournament:join') {
        tournamentManager.handleJoin(ws, msg);
        return;
      }
      if (msg.type === 'tournament:leave') {
        tournamentManager.handleLeave(ws, String(msg.tournamentCode || ''), String(msg.playerId || ''));
        return;
      }
      if (msg.type === 'tournament:start') {
        tournamentManager.handleStart(ws, String(msg.tournamentCode || ''), String(msg.playerId || ''));
        return;
      }
      if (msg.type === 'tournament:next_round') {
        tournamentManager.handleNextRound(ws, String(msg.tournamentCode || ''), String(msg.playerId || ''));
        return;
      }
      if (msg.type === 'tournament:answer') {
        tournamentManager.handleAnswer(
          ws,
          String(msg.tournamentCode || ''),
          String(msg.matchId || ''),
          String(msg.playerId || ''),
          Number(msg.questionIndex),
          Number(msg.selectedIndex)
        );
        return;
      }

      // ---------- Global Ranked Matchmaking Events ----------
      if (msg.type === 'ranked:queue_join') {
        const parsed = rankedQueueJoinSchema.safeParse(msg);
        if (!parsed.success) {
          sendJson(ws, { type: 'ranked:error', message: 'Invalid matchmaking parameters.' });
          return;
        }
        const d = parsed.data;
        if (!antiCheat.rateLimiter.allow(`qjoin:${d.playerId}`, 5, 10000)) {
          antiCheat.recordEvent('rate_limit', d.playerId, 'Ranked queue join spam blocked', {
            severity: 'low',
            actionTaken: 'rate_limited',
          });
          sendJson(ws, { type: 'ranked:error', message: 'Too many queue requests. Please pause.' });
          return;
        }
        // Block entering ranked queue while already participating in an active ranked match
        for (const r of rooms.values()) {
          if (r.isRanked && r.status !== 'finished') {
            const p = r.players.get(d.playerId);
            if (p && p.connected) {
              sendJson(ws, {
                type: 'ranked:error',
                message: 'You are already in an active ranked match.',
              });
              return;
            }
          }
        }
        const rating = d.rating ?? DEFAULT_MMR;
        const league = getLeagueForMmr(rating).id;
        const enqueued = matchmaking.enqueue({
          playerId: d.playerId,
          username: sanitizeText(d.username),
          avatarId: d.avatarId,
          avatarColor: d.avatarColor,
          equippedFrame: d.equippedFrame ? sanitizeText(d.equippedFrame) : undefined,
          avatarGlow: isValidAvatarGlowId(d.avatarGlow) ? d.avatarGlow : 'none',
          victoryEmote: isValidVictoryEmoteId(d.victoryEmote) ? d.victoryEmote : 'crown',
          rating,
          league,
          category: d.category ? sanitizeText(d.category) : 'All Categories',
          language: d.language === 'ro' ? 'ro' : 'en',
          socket: ws,
          joinedAt: Date.now(),
        });
        if (!enqueued.ok) {
          sendJson(ws, { type: 'ranked:error', message: enqueued.reason });
          return;
        }
        analytics.recordQueueJoin();
        analytics.recordPlayerActivity(d.playerId);
        sendJson(ws, {
          type: 'ranked:queue_status',
          ...matchmaking.getStatusPayload(d.playerId),
        });
        return;
      }

      if (msg.type === 'ranked:queue_leave') {
        const pid = String(msg.playerId || '');
        matchmaking.removeByOwner(pid, ws);
        sendJson(ws, {
          type: 'ranked:queue_status',
          inQueue: false,
          waitMs: 0,
          queueSize: matchmaking.getSize(),
          ratingRange: 0,
          canForceStart: false,
          timeoutAtMs: 0,
        });
        return;
      }

      if (msg.type === 'ranked:force_start') {
        const pid = String(msg.playerId || '');
        const pairing = matchmaking.forceStartBot(pid, ws);
        if (!pairing) {
          sendJson(ws, {
            type: 'ranked:error',
            message: 'Wait a few seconds before launching a sparring opponent match.',
          });
          return;
        }
        createRankedRoomFromPairing(pairing);
        return;
      }

      if (msg.type === 'room:create') {
        if (!antiCheat.rateLimiter.allow(`rcreate:${wsId}`, 4, 10000)) {
          antiCheat.recordEvent('rate_limit', wsId, 'Room creation rate limit exceeded', {
            severity: 'medium',
            actionTaken: 'rate_limited',
          });
          sendJson(ws, { type: 'room:error', message: 'Creating rooms too quickly. Please wait a moment.' });
          return;
        }
        if (rooms.size >= MAX_ACTIVE_ROOMS) {
          sendJson(ws, { type: 'room:error', message: 'Server is at capacity. Please try again shortly.' });
          return;
        }
        const parsed = createRoomSchema.safeParse(msg);
        if (!parsed.success) {
          sendJson(ws, { type: 'room:error', message: 'Invalid room creation parameters.' });
          return;
        }
        const data = parsed.data;
        const roomCode = generateRoomCode();
        const language: AppLanguage = data.language === 'ro' ? 'ro' : 'en';
        const questionCount: RoundCount = data.questionCount ?? 10;
        const timerPreset: TimerPreset = data.timerPreset ?? 'standard';
        const isPublic = data.mode === 'solo' ? false : Boolean(data.isPublic);
        const customQs = validateCustomQuestions(data.customQuestions);
        const questions = selectMatchQuestions(
          data.category,
          customQs,
          Boolean(data.customPackOnly && customQs.length >= 4),
          language,
          questionCount
        );
        const maxPlayers =
          data.mode === 'solo' ? 1 : Math.min(MAX_ROOM_PLAYERS, Math.max(2, data.maxPlayers || 8));

        analytics.recordPlayerActivity(data.playerId);

        const host: ServerPlayer = {
          playerId: data.playerId,
          username: sanitizeText(data.username),
          avatarId: data.avatarId,
          avatarColor: data.avatarColor,
          equippedFrame: data.equippedFrame ? sanitizeText(data.equippedFrame) : undefined,
          avatarGlow: isValidAvatarGlowId(data.avatarGlow) ? data.avatarGlow : 'none',
          victoryEmote: isValidVictoryEmoteId(data.victoryEmote) ? data.victoryEmote : 'crown',
          isHost: true,
          isReady: true,
          connected: true,
          score: 0,
          streak: 0,
          bestStreak: 0,
          correctCount: 0,
          totalResponseMs: 0,
          answeredCount: 0,
          hasAnsweredCurrent: false,
          lastPointsDelta: 0,
          lastAnswerCorrect: null,
          socket: ws,
          answers: new Map(),
          usedLifelinesSet: new Set(),
          lastSeenAt: Date.now(),
        };

        const room: ServerRoom = {
          roomCode,
          hostId: host.playerId,
          mode: data.mode,
          category: sanitizeText(data.category),
          language,
          isPublic,
          questionCount,
          timerPreset,
          isRanked: false,
          isBotMatch: false,
          seasonKey: getCurrentSeasonKey(),
          packTitle: data.packTitle ? sanitizeText(data.packTitle) : null,
          maxPlayers,
          status: 'waiting',
          questions,
          currentQuestionIndex: 0,
          currentQuestionToken: null,
          currentTurnPlayerId: null,
          turnOrder: [host.playerId],
          turnPointer: 0,
          countdownEndsAt: null,
          questionStartedAt: null,
          questionEndsAt: null,
          revealEndsAt: null,
          startedAt: null,
          finishedAt: null,
          lastReveal: null,
          lastLifelineNotice: null,
          rewardReceipts: {},
          rematchInvite: null,
          sourceRoomCode: null,
          players: new Map([[host.playerId, host]]),
          timers: {},
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };

        const prevMeta = socketMeta.get(ws);
        if (prevMeta && prevMeta.roomCode !== roomCode) {
          const prevRoom = rooms.get(prevMeta.roomCode);
          const prevPlayer = prevRoom?.players.get(prevMeta.playerId);
          if (prevPlayer && prevPlayer.socket === ws) {
            prevPlayer.socket = null;
            prevPlayer.connected = false;
            prevPlayer.lastSeenAt = Date.now();
            if (prevRoom) broadcastRoom(prevRoom);
          }
        }
        rooms.set(roomCode, room);
        socketMeta.set(ws, { roomCode, playerId: host.playerId });

        if (data.mode === 'solo') {
          beginCountdown(room, customQs, Boolean(data.customPackOnly && customQs.length >= 4));
        } else {
          broadcastRoom(room);
        }
        return;
      }

      if (msg.type === 'room:quick_match') {
        if (!antiCheat.rateLimiter.allow(`qmatch:${wsId}`, 4, 10000)) {
          antiCheat.recordEvent('rate_limit', wsId, 'Quick match rate limit exceeded', {
            severity: 'low',
            actionTaken: 'rate_limited',
          });
          sendJson(ws, { type: 'room:error', message: 'Starting matches too quickly. Please wait a moment.' });
          return;
        }
        const parsed = quickMatchSchema.safeParse(msg);
        if (!parsed.success) {
          sendJson(ws, { type: 'room:error', message: 'Invalid quick match parameters.' });
          return;
        }
        const data = parsed.data;
        const language: AppLanguage = data.language === 'ro' ? 'ro' : 'en';
        const questionCount: RoundCount = data.questionCount ?? 10;
        const timerPreset: TimerPreset = data.timerPreset ?? 'standard';
        const safeCategory = sanitizeText(data.category);
        analytics.recordPlayerActivity(data.playerId);

        // Detach previous socket room binding if switching rooms
        const detachPreviousSocket = (nextRoomCode: string) => {
          const prevMeta = socketMeta.get(ws);
          if (prevMeta && prevMeta.roomCode !== nextRoomCode) {
            const prevRoom = rooms.get(prevMeta.roomCode);
            const prevPlayer = prevRoom?.players.get(prevMeta.playerId);
            if (prevPlayer && prevPlayer.socket === ws) {
              prevPlayer.socket = null;
              prevPlayer.connected = false;
              prevPlayer.lastSeenAt = Date.now();
              if (prevRoom) broadcastRoom(prevRoom);
            }
          }
        };

        // Prefer joining a real open public waiting lobby in the same language
        let bestLobby: ServerRoom | null = null;
        let bestScore = -1;
        for (const candidate of rooms.values()) {
          if (candidate.status !== 'waiting' || !candidate.isPublic || candidate.isRanked) continue;
          if (candidate.language !== language) continue;
          if (candidate.players.size >= candidate.maxPlayers) continue;
          if (candidate.players.has(data.playerId)) continue;
          const humanCount = Array.from(candidate.players.values()).filter((p) => !p.isBot && p.connected).length;
          if (humanCount === 0) continue;

          let score = 1;
          if (candidate.category === safeCategory) score += 10;
          else if (candidate.category === 'All Categories' || safeCategory === 'All Categories') score += 5;
          if (candidate.questionCount === questionCount) score += 2;
          if (score > bestScore) {
            bestScore = score;
            bestLobby = candidate;
          }
        }

        if (bestLobby) {
          const joiner: ServerPlayer = {
            playerId: data.playerId,
            username: sanitizeText(data.username),
            avatarId: data.avatarId,
            avatarColor: data.avatarColor,
            equippedFrame: data.equippedFrame ? sanitizeText(data.equippedFrame) : undefined,
            avatarGlow: isValidAvatarGlowId(data.avatarGlow) ? data.avatarGlow : 'none',
            victoryEmote: isValidVictoryEmoteId(data.victoryEmote) ? data.victoryEmote : 'crown',
            isHost: false,
            isReady: true,
            connected: true,
            isBot: false,
            score: 0,
            streak: 0,
            bestStreak: 0,
            correctCount: 0,
            totalResponseMs: 0,
            answeredCount: 0,
            hasAnsweredCurrent: false,
            lastPointsDelta: 0,
            lastAnswerCorrect: null,
            socket: ws,
            answers: new Map(),
            usedLifelinesSet: new Set(),
            lastSeenAt: Date.now(),
          };
          detachPreviousSocket(bestLobby.roomCode);
          bestLobby.players.set(joiner.playerId, joiner);
          bestLobby.turnOrder.push(joiner.playerId);
          socketMeta.set(ws, { roomCode: bestLobby.roomCode, playerId: joiner.playerId });
          broadcastRoom(bestLobby);
          return;
        }

        // No open human lobby — launch an instant 1v1 casual match vs an AI challenger
        if (rooms.size >= MAX_ACTIVE_ROOMS) {
          sendJson(ws, { type: 'room:error', message: 'Server is at capacity. Please try again shortly.' });
          return;
        }
        const roomCode = generateRoomCode();
        const customQs = validateCustomQuestions(data.customQuestions);
        const questions = selectMatchQuestions(safeCategory, customQs, false, language, questionCount);
        const bot = createBotOpponent(data.rating ?? DEFAULT_MMR);

        const host: ServerPlayer = {
          playerId: data.playerId,
          username: sanitizeText(data.username),
          avatarId: data.avatarId,
          avatarColor: data.avatarColor,
          equippedFrame: data.equippedFrame ? sanitizeText(data.equippedFrame) : undefined,
          avatarGlow: isValidAvatarGlowId(data.avatarGlow) ? data.avatarGlow : 'none',
          victoryEmote: isValidVictoryEmoteId(data.victoryEmote) ? data.victoryEmote : 'crown',
          isHost: true,
          isReady: true,
          connected: true,
          isBot: false,
          score: 0,
          streak: 0,
          bestStreak: 0,
          correctCount: 0,
          totalResponseMs: 0,
          answeredCount: 0,
          hasAnsweredCurrent: false,
          lastPointsDelta: 0,
          lastAnswerCorrect: null,
          socket: ws,
          answers: new Map(),
          usedLifelinesSet: new Set(),
          lastSeenAt: Date.now(),
        };

        const botPlayer: ServerPlayer = {
          playerId: bot.playerId,
          username: bot.username,
          avatarId: bot.avatarId,
          avatarColor: bot.avatarColor,
          isHost: false,
          isReady: true,
          connected: true,
          isBot: true,
          botTargetAccuracy: bot.targetAccuracy,
          rating: bot.rating,
          league: bot.league,
          score: 0,
          streak: 0,
          bestStreak: 0,
          correctCount: 0,
          totalResponseMs: 0,
          answeredCount: 0,
          hasAnsweredCurrent: false,
          lastPointsDelta: 0,
          lastAnswerCorrect: null,
          suspiciousFlags: 0,
          socket: null,
          answers: new Map(),
          usedLifelinesSet: new Set(),
          lastSeenAt: Date.now(),
        };

        const room: ServerRoom = {
          roomCode,
          hostId: host.playerId,
          mode: 'multiplayer_classic',
          category: safeCategory,
          language,
          isPublic: false,
          questionCount,
          timerPreset,
          isRanked: false,
          isBotMatch: true,
          seasonKey: getCurrentSeasonKey(),
          packTitle: null,
          maxPlayers: 2,
          status: 'waiting',
          questions,
          currentQuestionIndex: 0,
          currentQuestionToken: null,
          currentTurnPlayerId: null,
          turnOrder: [host.playerId, botPlayer.playerId],
          turnPointer: 0,
          countdownEndsAt: null,
          questionStartedAt: null,
          questionEndsAt: null,
          revealEndsAt: null,
          startedAt: null,
          finishedAt: null,
          lastReveal: null,
          lastLifelineNotice: null,
          rewardReceipts: {},
          rematchInvite: null,
          sourceRoomCode: null,
          players: new Map([
            [host.playerId, host],
            [botPlayer.playerId, botPlayer],
          ]),
          timers: {},
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };

        detachPreviousSocket(roomCode);
        rooms.set(roomCode, room);
        socketMeta.set(ws, { roomCode, playerId: host.playerId });
        beginCountdown(room, customQs, false);
        return;
      }

      if (msg.type === 'room:join') {
        const parsed = joinRoomSchema.safeParse(msg);
        if (!parsed.success) {
          sendJson(ws, { type: 'room:error', message: 'Invalid join request.' });
          return;
        }
        const data = parsed.data;
        const code = data.roomCode.toUpperCase();
        const room = rooms.get(code);
        if (!room) {
          sendJson(ws, { type: 'room:error', message: `Room ${code} was not found.`, code: 'NOT_FOUND' });
          return;
        }

        const existingPlayer = room.players.get(data.playerId);
        if (existingPlayer) {
          if (
            existingPlayer.connected &&
            existingPlayer.socket &&
            existingPlayer.socket !== ws &&
            existingPlayer.socket.readyState === WebSocket.OPEN
          ) {
            antiCheat.recordEvent(
              'auth_mismatch',
              data.playerId,
              `Rejected duplicate live socket hijack attempt on room ${code}`,
              { matchId: code, severity: 'high', actionTaken: 'rejected' }
            );
            sendJson(ws, {
              type: 'room:error',
              message: 'This player is already connected in this match on another session.',
              code: 'SESSION_CONFLICT',
            });
            return;
          }
          // Seamless reconnection only when previous socket disconnected
          existingPlayer.socket = ws;
          existingPlayer.connected = true;
          existingPlayer.username = sanitizeText(data.username);
          existingPlayer.avatarId = data.avatarId;
          existingPlayer.avatarColor = data.avatarColor;
          existingPlayer.equippedFrame = data.equippedFrame ? sanitizeText(data.equippedFrame) : undefined;
          if (isValidAvatarGlowId(data.avatarGlow)) existingPlayer.avatarGlow = data.avatarGlow;
          if (isValidVictoryEmoteId(data.victoryEmote)) existingPlayer.victoryEmote = data.victoryEmote;
          existingPlayer.lastSeenAt = Date.now();
          socketMeta.set(ws, { roomCode: code, playerId: existingPlayer.playerId });
          broadcastRoom(room);
          return;
        }

        if (room.status !== 'waiting') {
          sendJson(ws, { type: 'room:error', message: 'This match is already in progress.', code: 'IN_PROGRESS' });
          return;
        }
        if (room.players.size >= room.maxPlayers) {
          sendJson(ws, { type: 'room:error', message: 'This room is full (8 players max).', code: 'ROOM_FULL' });
          return;
        }

        const player: ServerPlayer = {
          playerId: data.playerId,
          username: sanitizeText(data.username),
          avatarId: data.avatarId,
          avatarColor: data.avatarColor,
          equippedFrame: data.equippedFrame ? sanitizeText(data.equippedFrame) : undefined,
          avatarGlow: isValidAvatarGlowId(data.avatarGlow) ? data.avatarGlow : 'none',
          victoryEmote: isValidVictoryEmoteId(data.victoryEmote) ? data.victoryEmote : 'crown',
          isHost: false,
          isReady: true,
          connected: true,
          score: 0,
          streak: 0,
          bestStreak: 0,
          correctCount: 0,
          totalResponseMs: 0,
          answeredCount: 0,
          hasAnsweredCurrent: false,
          lastPointsDelta: 0,
          lastAnswerCorrect: null,
          socket: ws,
          answers: new Map(),
          usedLifelinesSet: new Set(),
          lastSeenAt: Date.now(),
        };

        room.players.set(player.playerId, player);
        room.turnOrder.push(player.playerId);
        const prevMeta = socketMeta.get(ws);
        if (prevMeta && prevMeta.roomCode !== code) {
          const prevRoom = rooms.get(prevMeta.roomCode);
          const prevPlayer = prevRoom?.players.get(prevMeta.playerId);
          if (prevPlayer && prevPlayer.socket === ws) {
            prevPlayer.socket = null;
          }
        }
        socketMeta.set(ws, { roomCode: code, playerId: player.playerId });
        if (room.sourceRoomCode) {
          const srcRoom = rooms.get(room.sourceRoomCode);
          if (srcRoom?.rematchInvite && srcRoom.rematchInvite.newRoomCode === code) {
            if (!srcRoom.rematchInvite.joinedPlayerIds.includes(player.playerId)) {
              srcRoom.rematchInvite.joinedPlayerIds.push(player.playerId);
            }
            broadcastRoom(srcRoom);
          }
        }
        broadcastRoom(room);
        return;
      }

      const roomCode = 'roomCode' in msg ? String(msg.roomCode || '').toUpperCase() : '';
      const room = rooms.get(roomCode);
      if (!room) {
        sendJson(ws, { type: 'room:error', message: 'Room no longer exists.' });
        return;
      }

      const player = 'playerId' in msg ? room.players.get(String(msg.playerId)) : undefined;
      if (!player) return;
      // Strict socket ownership check: prevent taking over either live OR disconnected players
      // Reconnection MUST flow through room:join explicitly.
      if (player.socket !== ws) {
        antiCheat.recordEvent(
          'auth_mismatch',
          player.playerId,
          `Blocked cross-socket impersonation (${msg.type}) in room ${room.roomCode}`,
          { matchId: room.roomCode, severity: 'high', actionTaken: 'rejected' }
        );
        sendJson(ws, { type: 'room:error', message: 'Session mismatch. Rejoin the room first.' });
        return;
      }
      player.connected = true;
      player.lastSeenAt = Date.now();

      switch (msg.type) {
        case 'room:leave': {
          const leavingHost = player.isHost;
          room.players.delete(player.playerId);
          room.turnOrder = room.turnOrder.filter((id) => id !== player.playerId);
          presence.notifyUserStateChange(player.playerId, computePresenceEntry(player.playerId));
          sendJson(ws, { type: 'room:left', roomCode: room.roomCode });
          if (room.players.size === 0) {
            clearRoomTimers(room);
            rooms.delete(room.roomCode);
            return;
          }
          if (leavingHost) {
            const nextHost = Array.from(room.players.values())[0];
            if (nextHost) {
              nextHost.isHost = true;
              room.hostId = nextHost.playerId;
            }
          }
          if (room.status === 'question') {
            if (room.mode === 'multiplayer_turn' && room.currentTurnPlayerId === player.playerId) {
              revealQuestion(room);
              break;
            }
            const remainingOnline = Array.from(room.players.values()).filter((p) => p.connected);
            if (
              remainingOnline.length > 0 &&
              remainingOnline.every((p) => p.answers.has(room.currentQuestionIndex))
            ) {
              revealQuestion(room);
              break;
            }
          }
          broadcastRoom(room);
          break;
        }
        case 'room:toggle_ready': {
          if (room.status !== 'waiting') return;
          player.isReady = !player.isReady;
          broadcastRoom(room);
          break;
        }
        case 'room:settings': {
          if (room.status !== 'waiting' || !player.isHost) return;
          let shouldReselect = false;
          if (msg.mode === 'multiplayer_classic' || msg.mode === 'multiplayer_turn') {
            room.mode = msg.mode;
          }
          if (typeof msg.category === 'string' && msg.category.length >= 2) {
            const nextCat = sanitizeText(msg.category).slice(0, 64);
            if (nextCat !== room.category) {
              room.category = nextCat;
              shouldReselect = true;
            }
          }
          if (typeof msg.isPublic === 'boolean' && room.mode !== 'solo' && !room.isRanked) {
            room.isPublic = msg.isPublic;
          }
          if (msg.questionCount === 5 || msg.questionCount === 10 || msg.questionCount === 15) {
            if (msg.questionCount !== room.questionCount) {
              room.questionCount = msg.questionCount;
              shouldReselect = true;
            }
          }
          if (
            msg.timerPreset === 'relaxed' ||
            msg.timerPreset === 'standard' ||
            msg.timerPreset === 'turbo'
          ) {
            room.timerPreset = msg.timerPreset;
          }
          if (shouldReselect && !room.packTitle) {
            room.questions = selectMatchQuestions(
              room.category,
              undefined,
              false,
              room.language,
              room.questionCount
            );
          }
          broadcastRoom(room);
          break;
        }
        case 'room:reaction': {
          if (!isValidReactionId(msg.reactionId)) return;
          // Rate limit quick emoji reactions per player (max 1 per 700ms)
          if (!antiCheat.rateLimiter.allow(`react:${room.roomCode}:${player.playerId}`, 1, 700)) {
            return;
          }
          const reactionEvent: RoomReactionEvent = {
            id: `${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`,
            roomCode: room.roomCode,
            playerId: player.playerId,
            username: player.username,
            reactionId: msg.reactionId,
            sentAt: Date.now(),
          };
          const payload = JSON.stringify({ type: 'room:reaction', reaction: reactionEvent });
          for (const target of room.players.values()) {
            if (target.socket && target.socket.readyState === WebSocket.OPEN) {
              const meta = socketMeta.get(target.socket);
              if (meta && meta.roomCode !== room.roomCode) continue;
              try {
                target.socket.send(payload);
              } catch {
                // ignore closed sockets
              }
            }
          }
          break;
        }
        case 'room:customize': {
          if (room.status !== 'waiting') return;
          if (!antiCheat.rateLimiter.allow(`custom:${room.roomCode}:${player.playerId}`, 8, 2000)) {
            return;
          }
          let changed = false;
          if (isValidAvatarGlowId(msg.avatarGlow) && msg.avatarGlow !== player.avatarGlow) {
            player.avatarGlow = msg.avatarGlow;
            changed = true;
          }
          if (isValidVictoryEmoteId(msg.victoryEmote) && msg.victoryEmote !== player.victoryEmote) {
            player.victoryEmote = msg.victoryEmote;
            changed = true;
          }
          if (changed) {
            broadcastRoom(room);
          }
          break;
        }
        case 'room:start': {
          if (!player.isHost || room.status !== 'waiting') return;
          beginCountdown(room, undefined, Boolean(room.packTitle));
          break;
        }
        case 'room:restart': {
          if (!player.isHost || room.status !== 'finished') return;
          beginCountdown(room, undefined, Boolean(room.packTitle));
          break;
        }
        case 'room:rematch': {
          if (room.status !== 'finished') return;

          // Idempotency: if a rematch lobby for this room already exists in waiting state, join it directly
          if (room.rematchInvite) {
            const existingTarget = rooms.get(room.rematchInvite.newRoomCode);
            if (existingTarget && existingTarget.status === 'waiting') {
              const alreadyIn = existingTarget.players.get(player.playerId);
              if (alreadyIn) {
                alreadyIn.socket = ws;
                alreadyIn.connected = true;
                alreadyIn.lastSeenAt = Date.now();
              } else if (existingTarget.players.size < existingTarget.maxPlayers) {
                existingTarget.players.set(player.playerId, {
                  playerId: player.playerId,
                  username: player.username,
                  avatarId: player.avatarId,
                  avatarColor: player.avatarColor,
                  equippedFrame: player.equippedFrame,
                  avatarGlow: player.avatarGlow,
                  victoryEmote: player.victoryEmote,
                  isHost: false,
                  isReady: true,
                  connected: true,
                  score: 0,
                  streak: 0,
                  bestStreak: 0,
                  correctCount: 0,
                  totalResponseMs: 0,
                  answeredCount: 0,
                  hasAnsweredCurrent: false,
                  lastPointsDelta: 0,
                  lastAnswerCorrect: null,
                  socket: ws,
                  answers: new Map(),
                  usedLifelinesSet: new Set(),
                  lastSeenAt: Date.now(),
                });
                existingTarget.turnOrder.push(player.playerId);
              } else {
                sendJson(ws, { type: 'room:error', message: 'The rematch lobby is already full.', code: 'ROOM_FULL' });
                return;
              }
              if (!room.rematchInvite.joinedPlayerIds.includes(player.playerId)) {
                room.rematchInvite.joinedPlayerIds.push(player.playerId);
              }
              player.socket = null;
              socketMeta.set(ws, { roomCode: existingTarget.roomCode, playerId: player.playerId });
              broadcastRoom(existingTarget);
              broadcastRoom(room);
              break;
            }
          }

          // Create a brand-new rematch lobby room preserving category, language, mode & custom pack
          const humanParticipants = Array.from(room.players.values()).filter((p) => !p.isBot);
          const invitedPlayerIds = humanParticipants.map((p) => p.playerId);
          const newRoomCode = generateRoomCode();
          const newMode: GameMode =
            room.mode === 'solo'
              ? 'solo'
              : room.mode === 'multiplayer_turn'
              ? 'multiplayer_turn'
              : 'multiplayer_classic';
          const newMaxPlayers =
            newMode === 'solo'
              ? 1
              : Math.min(MAX_ROOM_PLAYERS, Math.max(room.maxPlayers, humanParticipants.length, 2));
          const customPackQs = room.packTitle ? [...room.questions] : undefined;
          const rematchQuestions = selectMatchQuestions(
            room.category,
            customPackQs,
            Boolean(room.packTitle && customPackQs && customPackQs.length >= 4),
            room.language,
            room.questionCount
          );

          const newHost: ServerPlayer = {
            playerId: player.playerId,
            username: player.username,
            avatarId: player.avatarId,
            avatarColor: player.avatarColor,
            equippedFrame: player.equippedFrame,
            avatarGlow: player.avatarGlow,
            victoryEmote: player.victoryEmote,
            isHost: true,
            isReady: true,
            connected: true,
            score: 0,
            streak: 0,
            bestStreak: 0,
            correctCount: 0,
            totalResponseMs: 0,
            answeredCount: 0,
            hasAnsweredCurrent: false,
            lastPointsDelta: 0,
            lastAnswerCorrect: null,
            socket: ws,
            answers: new Map(),
            usedLifelinesSet: new Set(),
            lastSeenAt: Date.now(),
          };

          const rematchRoom: ServerRoom = {
            roomCode: newRoomCode,
            hostId: newHost.playerId,
            mode: newMode,
            category: room.category,
            language: room.language,
            isPublic: false,
            questionCount: room.questionCount,
            timerPreset: room.timerPreset,
            isRanked: false,
            isBotMatch: false,
            seasonKey: getCurrentSeasonKey(),
            packTitle: room.packTitle,
            maxPlayers: newMaxPlayers,
            status: 'waiting',
            questions: rematchQuestions,
            currentQuestionIndex: 0,
            currentQuestionToken: null,
            currentTurnPlayerId: null,
            turnOrder: [newHost.playerId],
            turnPointer: 0,
            countdownEndsAt: null,
            questionStartedAt: null,
            questionEndsAt: null,
            revealEndsAt: null,
            startedAt: null,
            finishedAt: null,
            lastReveal: null,
            lastLifelineNotice: null,
            rewardReceipts: {},
            rematchInvite: null,
            sourceRoomCode: room.roomCode,
            players: new Map([[newHost.playerId, newHost]]),
            timers: {},
            createdAt: Date.now(),
            updatedAt: Date.now(),
          };

          const invite: RematchInvite = {
            newRoomCode,
            sourceRoomCode: room.roomCode,
            createdById: player.playerId,
            createdByName: player.username,
            mode: newMode,
            category: room.category,
            language: room.language,
            invitedPlayerIds,
            joinedPlayerIds: [player.playerId],
            createdAt: Date.now(),
          };

          rooms.set(newRoomCode, rematchRoom);
          room.rematchInvite = invite;

          // Detach initiator's socket from the finished room before broadcasting both rooms
          player.socket = null;
          socketMeta.set(ws, { roomCode: newRoomCode, playerId: newHost.playerId });

          // Push instant real-time rematch invitations to all other connected room participants
          for (const other of humanParticipants) {
            if (other.playerId === player.playerId) continue;
            if (other.socket && other.socket.readyState === WebSocket.OPEN) {
              const otherMeta = socketMeta.get(other.socket);
              if (!otherMeta || otherMeta.roomCode === room.roomCode) {
                sendJson(other.socket, { type: 'room:rematch_invite', invite });
              }
            }
          }

          if (newMode === 'solo') {
            beginCountdown(rematchRoom, customPackQs, Boolean(rematchRoom.packTitle));
          } else {
            broadcastRoom(rematchRoom);
          }
          broadcastRoom(room);
          break;
        }
        case 'answer:submit': {
          handleAnswerSubmit(
            room,
            player,
            Number(msg.questionIndex),
            Number(msg.selectedIndex),
            ws,
            typeof msg.questionToken === 'string' ? msg.questionToken : undefined,
            typeof msg.clientNonce === 'string' ? msg.clientNonce : undefined
          );
          break;
        }
        case 'lifeline:use': {
          if (room.isRanked) {
            sendJson(ws, {
              type: 'lifeline:ack',
              lifeline: msg.lifeline === 'extraTime' ? 'extraTime' : 'fiftyFifty',
              questionIndex: Number(msg.questionIndex),
              accepted: false,
              reason: 'Lifelines are disabled in Ranked Arena for strict fair play.',
            });
            break;
          }
          const qIdx = Number(msg.questionIndex);
          const lifeline = msg.lifeline;
          if (
            (lifeline !== 'fiftyFifty' && lifeline !== 'extraTime') ||
            room.status !== 'question' ||
            qIdx !== room.currentQuestionIndex ||
            player.answers.has(qIdx) ||
            (room.mode === 'multiplayer_turn' && room.currentTurnPlayerId !== player.playerId) ||
            player.usedLifelinesSet.has(lifeline)
          ) {
            sendJson(ws, {
              type: 'lifeline:ack',
              lifeline: lifeline === 'extraTime' ? 'extraTime' : 'fiftyFifty',
              questionIndex: qIdx,
              accepted: false,
              reason: 'Lifeline unavailable right now.',
            });
            break;
          }

          player.usedLifelinesSet.add(lifeline);
          if (lifeline === 'fiftyFifty') {
            const q = room.questions[qIdx];
            const wrongIndices = [0, 1, 2, 3].filter((idx) => idx !== q.correctIndex);
            const eliminatedOptions = shuffle(wrongIndices).slice(0, 2);
            sendJson(ws, {
              type: 'lifeline:ack',
              lifeline: 'fiftyFifty',
              questionIndex: qIdx,
              accepted: true,
              eliminatedOptions,
            });
            room.lastLifelineNotice = {
              playerId: player.playerId,
              username: player.username,
              lifeline: 'fiftyFifty',
              at: Date.now(),
            };
            broadcastRoom(room);
          } else {
            const bonusMs = 5000;
            const now = Date.now();
            room.questionEndsAt = Math.max(now + 1000, (room.questionEndsAt || now) + bonusMs);
            if (room.timers.question) clearTimeout(room.timers.question);
            const remainingMs = Math.max(500, room.questionEndsAt - now);
            room.timers.question = setTimeout(() => {
              revealQuestion(room);
            }, remainingMs + 150);
            room.lastLifelineNotice = {
              playerId: player.playerId,
              username: player.username,
              lifeline: 'extraTime',
              at: now,
            };
            sendJson(ws, {
              type: 'lifeline:ack',
              lifeline: 'extraTime',
              questionIndex: qIdx,
              accepted: true,
            });
            broadcastRoom(room);
          }
          break;
        }
        case 'question:advance': {
          if (room.status === 'reveal' && (player.isHost || room.mode === 'solo')) {
            advanceFromReveal(room);
          }
          break;
        }
      }
    });

    ws.on('close', () => {
      tournamentManager.handleDisconnect(ws);
      matchmaking.removeBySocket(ws);
      presence.unregisterSocket(ws, computePresenceEntry);
      const meta = socketMeta.get(ws);
      if (!meta) return;
      const room = rooms.get(meta.roomCode);
      if (!room) return;
      const player = room.players.get(meta.playerId);
      if (!player) return;
      if (player.socket === ws) {
        player.socket = null;
        player.connected = false;
        player.lastSeenAt = Date.now();
        if (room.status === 'question' && room.mode !== 'multiplayer_turn') {
          const online = Array.from(room.players.values()).filter((p) => p.connected && !p.isBot);
          if (
            online.length > 0 &&
            Array.from(room.players.values())
              .filter((p) => p.connected)
              .every((p) => p.answers.has(room.currentQuestionIndex))
          ) {
            revealQuestion(room);
            return;
          }
        }
        broadcastRoom(room);
      }
    });
  });

  // ---------- Vite Middleware (Dev) or Static Assets (Prod) ----------
  const isProd = process.env.NODE_ENV === 'production';
  const distPath = path.resolve(__dirname, 'dist');

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, ws: false, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distPath)) {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`QVIZORA server listening on http://localhost:${PORT}`);
  });

  const gracefulShutdown = () => {
    clearInterval(roomCleanupInterval);
    clearInterval(matchmakingInterval);
    tournamentManager.dispose();
    for (const room of rooms.values()) {
      clearRoomTimers(room);
    }
    wss.close();
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 3000).unref();
  };
  process.once('SIGTERM', gracefulShutdown);
  process.once('SIGINT', gracefulShutdown);
}

bootstrap().catch((err) => {
  console.error('Failed to start QVIZORA server:', err);
  process.exit(1);
});
