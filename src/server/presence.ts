import { WebSocket } from 'ws';
import type { FriendPresenceEntry, ServerWsMessage } from '../shared/types';

export interface PresenceIdentity {
  playerId: string;
  username: string;
  avatarId: string;
  avatarColor: string;
  equippedFrame?: string;
}

export class PresenceRegistry {
  private socketsByUser = new Map<string, Set<WebSocket>>();
  private userBySocket = new WeakMap<WebSocket, string>();
  private watchedByUser = new Map<string, Set<string>>();
  private watchersByTarget = new Map<string, Set<string>>();
  private lastEntryByUser = new Map<string, FriendPresenceEntry>();
  private identityByUser = new Map<string, PresenceIdentity>();
  private inviteCooldowns = new Map<string, number>();

  private sendRaw(ws: WebSocket, serialized: string): void {
    if (ws.readyState !== WebSocket.OPEN) return;
    try {
      ws.send(serialized);
    } catch {
      // Ignore closed socket races
    }
  }

  public sendToUser(playerId: string, payload: ServerWsMessage): boolean {
    const sockets = this.socketsByUser.get(playerId);
    if (!sockets || sockets.size === 0) return false;
    const serialized = JSON.stringify(payload);
    let delivered = false;
    for (const ws of sockets) {
      if (ws.readyState === WebSocket.OPEN) {
        this.sendRaw(ws, serialized);
        delivered = true;
      }
    }
    return delivered;
  }

  public isOnline(playerId: string): boolean {
    const sockets = this.socketsByUser.get(playerId);
    if (!sockets || sockets.size === 0) return false;
    for (const ws of sockets) {
      if (ws.readyState === WebSocket.OPEN) return true;
    }
    return false;
  }

  public getIdentity(playerId: string): PresenceIdentity | null {
    return this.identityByUser.get(playerId) || null;
  }

  public canSendInvite(fromPlayerId: string, toPlayerId: string, roomCode: string, cooldownMs = 8000): boolean {
    const key = `${fromPlayerId}:${toPlayerId}:${roomCode}`;
    const now = Date.now();
    const last = this.inviteCooldowns.get(key) || 0;
    if (now - last < cooldownMs) return false;
    this.inviteCooldowns.set(key, now);
    // Keep map bounded
    if (this.inviteCooldowns.size > 1000) {
      for (const [k, ts] of this.inviteCooldowns.entries()) {
        if (now - ts > cooldownMs * 2) this.inviteCooldowns.delete(k);
      }
    }
    return true;
  }

  public register(
    ws: WebSocket,
    identity: PresenceIdentity,
    friendIds: string[],
    computeEntry: (playerId: string) => FriendPresenceEntry
  ): FriendPresenceEntry[] {
    const prevUserId = this.userBySocket.get(ws);
    if (prevUserId && prevUserId !== identity.playerId) {
      this.unregisterSocket(ws, computeEntry);
    }

    this.userBySocket.set(ws, identity.playerId);
    let sockets = this.socketsByUser.get(identity.playerId);
    if (!sockets) {
      sockets = new Set();
      this.socketsByUser.set(identity.playerId, sockets);
    }
    sockets.add(ws);
    this.identityByUser.set(identity.playerId, identity);

    // Replace watch list for this user (bounded to 50 friends)
    const oldTargets = this.watchedByUser.get(identity.playerId);
    if (oldTargets) {
      for (const targetId of oldTargets) {
        const watchers = this.watchersByTarget.get(targetId);
        if (watchers) {
          watchers.delete(identity.playerId);
          if (watchers.size === 0) this.watchersByTarget.delete(targetId);
        }
      }
    }

    const cleanTargets = new Set<string>();
    for (const id of friendIds.slice(0, 50)) {
      if (id && id !== identity.playerId) {
        cleanTargets.add(id);
        let watchers = this.watchersByTarget.get(id);
        if (!watchers) {
          watchers = new Set();
          this.watchersByTarget.set(id, watchers);
        }
        watchers.add(identity.playerId);
      }
    }
    this.watchedByUser.set(identity.playerId, cleanTargets);

    // Notify watchers of this user's current status
    const myEntry = computeEntry(identity.playerId);
    this.notifyUserStateChange(identity.playerId, myEntry);

    // Build snapshot for all watched friends
    const snapshot: FriendPresenceEntry[] = [];
    for (const targetId of cleanTargets) {
      snapshot.push(computeEntry(targetId));
    }
    return snapshot;
  }

  public unregisterSocket(
    ws: WebSocket,
    computeEntry: (playerId: string) => FriendPresenceEntry
  ): void {
    const playerId = this.userBySocket.get(ws);
    if (!playerId) return;
    this.userBySocket.delete(ws);

    const sockets = this.socketsByUser.get(playerId);
    if (sockets) {
      sockets.delete(ws);
      if (sockets.size === 0) {
        this.socketsByUser.delete(playerId);
        this.identityByUser.delete(playerId);

        const targets = this.watchedByUser.get(playerId);
        if (targets) {
          for (const targetId of targets) {
            const watchers = this.watchersByTarget.get(targetId);
            if (watchers) {
              watchers.delete(playerId);
              if (watchers.size === 0) this.watchersByTarget.delete(targetId);
            }
          }
          this.watchedByUser.delete(playerId);
        }

        const offlineEntry = computeEntry(playerId);
        this.notifyUserStateChange(playerId, offlineEntry);
      }
    }
  }

  public notifyUserStateChange(playerId: string, entry: FriendPresenceEntry): void {
    const prev = this.lastEntryByUser.get(playerId);
    if (
      prev &&
      prev.status === entry.status &&
      prev.roomCode === entry.roomCode &&
      prev.isRoomPublic === entry.isRoomPublic
    ) {
      return;
    }

    if (entry.status === 'offline') {
      this.lastEntryByUser.delete(playerId);
    } else {
      this.lastEntryByUser.set(playerId, entry);
    }

    const watchers = this.watchersByTarget.get(playerId);
    if (!watchers || watchers.size === 0) return;

    const payload: ServerWsMessage = { type: 'presence:update', entry };
    for (const watcherId of watchers) {
      this.sendToUser(watcherId, payload);
    }
  }
}
