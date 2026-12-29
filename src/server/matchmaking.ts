import type { WebSocket } from 'ws';
import {
  DEFAULT_MMR,
  RANKED_FORCE_START_MS,
  RANKED_QUEUE_TIMEOUT_MS,
  getLeagueForMmr,
} from '../shared/competitive';
import type { AppLanguage, AvatarGlowId, LeagueId, VictoryEmoteId } from '../shared/types';

export interface RankedQueueEntry {
  playerId: string;
  username: string;
  avatarId: string;
  avatarColor: string;
  equippedFrame?: string;
  avatarGlow?: AvatarGlowId;
  victoryEmote?: VictoryEmoteId;
  rating: number;
  league: LeagueId;
  category: string;
  language: AppLanguage;
  socket: WebSocket;
  joinedAt: number;
}

export interface BotOpponentProfile {
  playerId: string;
  username: string;
  avatarId: string;
  avatarColor: string;
  rating: number;
  league: LeagueId;
  isBot: true;
  targetAccuracy: number;
}

export interface MatchPairing {
  entryA: RankedQueueEntry;
  entryB: RankedQueueEntry | null;
  botOpponent: BotOpponentProfile | null;
  isBotFallback: boolean;
  waitMs: number;
}

const BOT_CALLSIGNS: Record<LeagueId, string[]> = {
  bronze: ['Sparring Bot Rookie', 'Sparring Bot Scout'],
  silver: ['Sparring Bot Vector', 'Sparring Bot Pulse'],
  gold: ['Sparring Bot Aegis', 'Sparring Bot Apex'],
  diamond: ['Sparring Bot Cipher', 'Sparring Bot Nova'],
  elite: ['Sparring Bot Oracle', 'Sparring Bot Sovereign'],
};

const BOT_ACCURACY: Record<LeagueId, number> = {
  bronze: 0.48,
  silver: 0.62,
  gold: 0.72,
  diamond: 0.81,
  elite: 0.88,
};

export function getRatingBandForWait(waitMs: number): number {
  if (waitMs < 4000) return 120;
  if (waitMs < 8000) return 250;
  if (waitMs < 13000) return 450;
  return 900;
}

export function createBotOpponent(targetRating: number): BotOpponentProfile {
  const safeRating = Math.max(400, Math.min(2600, Math.round(targetRating + (Math.random() * 80 - 40))));
  const leagueDef = getLeagueForMmr(safeRating);
  const names = BOT_CALLSIGNS[leagueDef.id];
  const username = names[Math.floor(Math.random() * names.length)];
  const avatars = ['nova', 'volt', 'orbit', 'apex'];
  const colors = ['#22D3EE', '#A855F7', '#3B82F6', '#F5B731'];
  const idx = Math.floor(Math.random() * avatars.length);
  return {
    playerId: `bot_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    username,
    avatarId: avatars[idx],
    avatarColor: colors[idx],
    rating: safeRating,
    league: leagueDef.id,
    isBot: true,
    targetAccuracy: BOT_ACCURACY[leagueDef.id],
  };
}

export class MatchmakingService {
  private readonly queue = new Map<string, RankedQueueEntry>();

  getSize(): number {
    return this.queue.size;
  }

  getEntries(): RankedQueueEntry[] {
    return Array.from(this.queue.values());
  }

  hasPlayer(playerId: string): boolean {
    return this.queue.has(playerId);
  }

  enqueue(entry: RankedQueueEntry): { ok: true; entry: RankedQueueEntry } | { ok: false; reason: string } {
    const existing = this.queue.get(entry.playerId);
    if (existing && existing.socket !== entry.socket && existing.socket.readyState === 1) {
      return { ok: false, reason: 'This player account is already queued on another active connection.' };
    }
    // Remove any stale entry tied to this same socket under a different ID
    this.removeBySocket(entry.socket);

    const safeRating = Math.max(0, Math.min(4000, Math.round(entry.rating || DEFAULT_MMR)));
    const normalized: RankedQueueEntry = {
      ...entry,
      rating: safeRating,
      league: getLeagueForMmr(safeRating).id,
      joinedAt: existing?.socket === entry.socket ? existing.joinedAt : Date.now(),
    };
    this.queue.set(normalized.playerId, normalized);
    return { ok: true, entry: normalized };
  }

  remove(playerId: string): RankedQueueEntry | null {
    const existing = this.queue.get(playerId) || null;
    if (existing) this.queue.delete(playerId);
    return existing;
  }

  removeByOwner(playerId: string, ws: WebSocket): RankedQueueEntry | null {
    const existing = this.queue.get(playerId);
    if (!existing || existing.socket !== ws) return null;
    this.queue.delete(playerId);
    return existing;
  }

  removeBySocket(ws: WebSocket): RankedQueueEntry | null {
    for (const [pid, entry] of this.queue.entries()) {
      if (entry.socket === ws) {
        this.queue.delete(pid);
        return entry;
      }
    }
    return null;
  }

  forceStartBot(playerId: string, ws?: WebSocket): MatchPairing | null {
    const entry = this.queue.get(playerId);
    if (!entry) return null;
    if (ws && entry.socket !== ws) return null;
    const waitMs = Date.now() - entry.joinedAt;
    if (waitMs < RANKED_FORCE_START_MS) return null;
    this.queue.delete(playerId);
    return {
      entryA: entry,
      entryB: null,
      botOpponent: createBotOpponent(entry.rating),
      isBotFallback: true,
      waitMs,
    };
  }

  tick(now: number = Date.now()): MatchPairing[] {
    const pairings: MatchPairing[] = [];
    const entries = Array.from(this.queue.values()).sort((a, b) => a.joinedAt - b.joinedAt);
    const consumed = new Set<string>();

    // First pass: human-to-human matchmaking with expanding MMR band + language affinity
    for (let i = 0; i < entries.length; i++) {
      const a = entries[i];
      if (consumed.has(a.playerId)) continue;
      if (a.socket.readyState !== 1) {
        consumed.add(a.playerId);
        this.queue.delete(a.playerId);
        continue;
      }

      const waitA = now - a.joinedAt;
      const bandA = getRatingBandForWait(waitA);

      let bestCandidate: RankedQueueEntry | null = null;
      let bestScore = Infinity;

      for (let j = i + 1; j < entries.length; j++) {
        const b = entries[j];
        if (consumed.has(b.playerId)) continue;
        if (b.socket.readyState !== 1) {
          consumed.add(b.playerId);
          this.queue.delete(b.playerId);
          continue;
        }
        // Prefer same language, allow cross-language fallback only after 10s wait? No, keep questions consistent per language.
        if (a.language !== b.language) continue;

        const waitB = now - b.joinedAt;
        const allowedBand = Math.max(bandA, getRatingBandForWait(waitB));
        const ratingDiff = Math.abs(a.rating - b.rating);
        if (ratingDiff > allowedBand) continue;

        // Slight preference for matching category request
        const catPenalty = a.category === b.category || a.category === 'All Categories' || b.category === 'All Categories' ? 0 : 100;
        const matchCost = ratingDiff + catPenalty;
        if (matchCost < bestScore) {
          bestScore = matchCost;
          bestCandidate = b;
        }
      }

      if (bestCandidate) {
        consumed.add(a.playerId);
        consumed.add(bestCandidate.playerId);
        this.queue.delete(a.playerId);
        this.queue.delete(bestCandidate.playerId);
        pairings.push({
          entryA: a,
          entryB: bestCandidate,
          botOpponent: null,
          isBotFallback: false,
          waitMs: Math.round((now - a.joinedAt + (now - bestCandidate.joinedAt)) / 2),
        });
      }
    }

    // Second pass: timeout fallback to explicitly labeled rated sparring AI
    for (const a of entries) {
      if (consumed.has(a.playerId)) continue;
      if (!this.queue.has(a.playerId)) continue;
      const waitMs = now - a.joinedAt;
      if (waitMs >= RANKED_QUEUE_TIMEOUT_MS) {
        consumed.add(a.playerId);
        this.queue.delete(a.playerId);
        pairings.push({
          entryA: a,
          entryB: null,
          botOpponent: createBotOpponent(a.rating),
          isBotFallback: true,
          waitMs,
        });
      }
    }

    return pairings;
  }

  getStatusPayload(playerId: string, now: number = Date.now()) {
    const entry = this.queue.get(playerId);
    if (!entry) {
      return {
        inQueue: false,
        waitMs: 0,
        queueSize: this.queue.size,
        ratingRange: 0,
        canForceStart: false,
        timeoutAtMs: 0,
      };
    }
    const waitMs = Math.max(0, now - entry.joinedAt);
    return {
      inQueue: true,
      waitMs,
      queueSize: this.queue.size,
      ratingRange: getRatingBandForWait(waitMs),
      canForceStart: waitMs >= RANKED_FORCE_START_MS,
      timeoutAtMs: entry.joinedAt + RANKED_QUEUE_TIMEOUT_MS,
    };
  }
}
