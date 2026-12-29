import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  Loader2,
  LogIn,
  Search,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { PlayerAvatar } from './PlayerAvatar';
import { searchPlayersByUsername } from '../lib/firestoreService';
import { getUiDict } from '../shared/i18n';
import type {
  AppLanguage,
  FriendPresenceEntry,
  PresenceStatus,
  UserPublicProfile,
} from '../shared/types';

interface FriendsPresenceStripProps {
  uid: string | null;
  friendUids: string[];
  friendProfiles: UserPublicProfile[];
  presenceMap: Record<string, FriendPresenceEntry>;
  language: AppLanguage;
  onToggleFriend: (friendUid: string) => Promise<void> | void;
  onJoinPublicRoom: (roomCode: string) => void;
  onSignIn: () => void;
}

const STATUS_ORDER: Record<PresenceStatus, number> = {
  in_room: 0,
  online: 1,
  in_match: 2,
  offline: 3,
};

export function FriendsPresenceStrip({
  uid,
  friendUids,
  friendProfiles,
  presenceMap,
  language,
  onToggleFriend,
  onJoinPublicRoom,
  onSignIn,
}: FriendsPresenceStripProps) {
  const dict = getUiDict(language).friends;
  const [searchOpen, setSearchOpen] = useState(false);
  const [queryText, setQueryText] = useState('');
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<UserPublicProfile[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [busyUid, setBusyUid] = useState<string | null>(null);

  useEffect(() => {
    if (!searchOpen) {
      setQueryText('');
      setResults([]);
      setHasSearched(false);
      return;
    }
    const trimmed = queryText.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setHasSearched(false);
      setSearching(false);
      return;
    }

    let cancelled = false;
    setSearching(true);
    const timer = window.setTimeout(() => {
      searchPlayersByUsername(trimmed, uid || undefined)
        .then((found) => {
          if (!cancelled) {
            setResults(found);
            setHasSearched(true);
          }
        })
        .catch(() => {
          if (!cancelled) {
            setResults([]);
            setHasSearched(true);
          }
        })
        .finally(() => {
          if (!cancelled) setSearching(false);
        });
    }, 320);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [queryText, searchOpen, uid]);

  const handleToggle = async (targetUid: string) => {
    setBusyUid(targetUid);
    try {
      await onToggleFriend(targetUid);
    } finally {
      setBusyUid(null);
    }
  };

  if (!uid) {
    return (
      <section className="qvizora-panel rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-10 w-10 rounded-xl bg-emerald-500/12 border border-emerald-400/25 flex items-center justify-center shrink-0">
            <Users size={18} className="text-emerald-300" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display font-bold text-sm sm:text-base text-white">
              {dict.guestTitle}
            </h2>
            <p className="text-xs text-[#9AA7C7] mt-0.5">{dict.guestHint}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onSignIn}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#3B82F6] text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer shrink-0 whitespace-nowrap"
        >
          <LogIn size={15} />
          {dict.signInCta}
        </button>
      </section>
    );
  }

  const sortedFriends = [...friendProfiles].sort((a, b) => {
    const sa = presenceMap[a.uid]?.status || 'offline';
    const sb = presenceMap[b.uid]?.status || 'offline';
    if (STATUS_ORDER[sa] !== STATUS_ORDER[sb]) return STATUS_ORDER[sa] - STATUS_ORDER[sb];
    return a.username.localeCompare(b.username);
  });

  const onlineCount = sortedFriends.filter((f) => {
    const st = presenceMap[f.uid]?.status || 'offline';
    return st !== 'offline';
  }).length;

  return (
    <section className="qvizora-panel rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <Users size={18} className="text-emerald-300 shrink-0" />
          <h2 className="font-display font-bold text-base sm:text-lg text-white">
            {dict.title}
          </h2>
          {sortedFriends.length > 0 && (
            <span className="inline-flex items-center gap-1.5 text-xs font-mono-nums text-emerald-300">
              <span className="qv-ready-indicator-dot" aria-hidden="true">
                {onlineCount > 0 && <span className="qv-ready-indicator-halo" />}
                <span
                  className={`relative h-1.5 w-1.5 rounded-full ${
                    onlineCount > 0 ? 'bg-emerald-400' : 'bg-[#475569]'
                  }`}
                />
              </span>
              {onlineCount} {dict.onlineCount}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setSearchOpen((prev) => !prev)}
          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer shrink-0 ${
            searchOpen
              ? 'border-[#3B82F6]/60 bg-[#172447] text-white'
              : 'border-[#1F2B4D] bg-[#080E20] hover:border-[#3B82F6]/50 text-[#E2E8F0]'
          }`}
        >
          {searchOpen ? <X size={14} /> : <UserPlus size={14} />}
          {searchOpen ? dict.closeSearch : dict.addBtn}
        </button>
      </div>

      {searchOpen && (
        <div className="rounded-xl border border-[#1F2B4D] bg-[#080E20]/90 p-3 space-y-3 animate-qv-enter">
          <div className="relative">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#647499] pointer-events-none"
            />
            <input
              type="text"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder={dict.searchPlaceholder}
              maxLength={24}
              autoFocus
              className="w-full rounded-lg border border-[#1F2B4D] bg-[#050814] pl-9 pr-9 py-2.5 text-sm text-white placeholder-[#647499] focus:outline-none focus:border-[#3B82F6]"
            />
            {searching && (
              <Loader2
                size={15}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#60A5FA] animate-spin"
              />
            )}
          </div>

          {queryText.trim().length >= 2 && (
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {searching && results.length === 0 ? (
                <div className="text-xs text-[#647499] px-1 py-2">{dict.searching}</div>
              ) : hasSearched && results.length === 0 ? (
                <div className="text-xs text-[#647499] px-1 py-2">{dict.noResults}</div>
              ) : (
                results.map((player) => {
                  const isFriend = friendUids.includes(player.uid);
                  const isBusy = busyUid === player.uid;
                  return (
                    <div
                      key={player.uid}
                      className="flex items-center justify-between gap-3 rounded-lg border border-[#1F2B4D] bg-[#0B1228] px-3 py-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <PlayerAvatar
                          username={player.username}
                          avatarId={player.avatarId}
                          color={player.avatarColor}
                          frameId={player.equippedFrame}
                          glowId={player.avatarGlow}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-white truncate">
                            {player.username}
                          </div>
                          <div className="text-[11px] font-mono-nums text-[#647499]">
                            LVL {player.level} · {player.totalPoints.toLocaleString()} pts
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleToggle(player.uid)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer shrink-0 disabled:opacity-50 ${
                          isFriend
                            ? 'bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 hover:bg-rose-500/15 hover:border-rose-400/40 hover:text-rose-200'
                            : 'bg-[#2563EB] hover:bg-[#3B82F6] text-white'
                        }`}
                      >
                        {isFriend ? <Check size={13} /> : <UserPlus size={13} />}
                        {isFriend ? dict.added : dict.add}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      )}

      {sortedFriends.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#1F2B4D] bg-[#070C1B]/50 px-4 py-5 text-center space-y-1">
          <div className="text-xs font-semibold text-[#E2E8F0]">{dict.noFriendsTitle}</div>
          <p className="text-xs text-[#647499] max-w-md mx-auto">{dict.noFriendsHint}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {sortedFriends.map((friend, idx) => {
            const pEntry = presenceMap[friend.uid];
            const status: PresenceStatus = pEntry?.status || 'offline';
            const canJoin =
              status === 'in_room' && Boolean(pEntry?.isRoomPublic && pEntry?.roomCode);
            const statusLabel =
              status === 'online'
                ? dict.statusOnline
                : status === 'in_room'
                  ? dict.statusInLobby
                  : status === 'in_match'
                    ? dict.statusInMatch
                    : dict.statusOffline;
            const statusTextClass =
              status === 'online'
                ? 'text-emerald-300'
                : status === 'in_room'
                  ? 'text-[#22D3EE]'
                  : status === 'in_match'
                    ? 'text-amber-300'
                    : 'text-[#647499]';

            return (
              <div
                key={friend.uid}
                className={`animate-qv-player-in ${
                  idx === 0
                    ? '[animation-delay:30ms]'
                    : idx === 1
                      ? '[animation-delay:75ms]'
                      : idx === 2
                        ? '[animation-delay:120ms]'
                        : '[animation-delay:165ms]'
                } flex items-center justify-between gap-2.5 rounded-xl border p-3 transition-colors ${
                  status === 'online'
                    ? 'border-emerald-400/35 bg-[#081223]'
                    : status === 'in_room'
                      ? 'border-[#22D3EE]/35 bg-[#081326]'
                      : 'border-[#1F2B4D] bg-[#080E20]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <PlayerAvatar
                    username={friend.username}
                    avatarId={friend.avatarId}
                    color={friend.avatarColor}
                    frameId={friend.equippedFrame}
                    glowId={friend.avatarGlow}
                    size="sm"
                    disconnected={status === 'offline'}
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-white truncate">
                      {friend.username}
                    </div>
                    <div className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${statusTextClass}`}>
                      <span className="qv-ready-indicator-dot" aria-hidden="true">
                        {status === 'online' && <span className="qv-ready-indicator-halo" />}
                        {status === 'in_room' && <span className="qv-presence-halo-cyan" />}
                        <span
                          className={`relative h-1.5 w-1.5 rounded-full ${
                            status === 'online'
                              ? 'bg-emerald-400'
                              : status === 'in_room'
                                ? 'bg-[#22D3EE]'
                                : status === 'in_match'
                                  ? 'bg-amber-400'
                                  : 'bg-[#475569]'
                          }`}
                        />
                      </span>
                      <span>{statusLabel}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {canJoin && pEntry?.roomCode && (
                    <button
                      type="button"
                      onClick={() => onJoinPublicRoom(pEntry.roomCode!)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0891B2] hover:bg-[#06B6D4] text-white text-xs font-bold transition-colors cursor-pointer"
                    >
                      {dict.joinLobby}
                      <ArrowRight size={12} />
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busyUid === friend.uid}
                    onClick={() => void handleToggle(friend.uid)}
                    title={dict.remove}
                    aria-label={`${dict.remove} ${friend.username}`}
                    className="h-8 w-8 rounded-lg border border-transparent hover:border-rose-400/35 hover:bg-rose-500/12 text-[#647499] hover:text-rose-300 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40"
                  >
                    <UserMinus size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
