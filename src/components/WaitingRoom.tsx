import { useState } from 'react';
import {
  Check,
  Copy,
  Globe,
  Lock,
  LogOut,
  Play,
  Radio,
  RotateCw,
  Send,
  SlidersHorizontal,
  Timer,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AudioSettingsModal } from './AudioSettingsModal';
import { PlayerAvatar } from './PlayerAvatar';
import { QuickReactionsBar } from './QuickReactionsBar';
import { WaitingRoomLoadoutPanel } from './WaitingRoomLoadoutPanel';
import { soundFx } from '../lib/audio';
import {
  ROUND_COUNT_OPTIONS,
  TIMER_PRESETS,
  TIMER_PRESET_OPTIONS,
  getVictoryEmoteDef,
  translateCategoryName,
} from '../shared/constants';
import { getUiDict } from '../shared/i18n';
import type {
  AppLanguage,
  AvatarGlowId,
  FriendPresenceEntry,
  GameMode,
  PublicRoomSnapshot,
  ReactionId,
  RoomReactionEvent,
  RoundCount,
  TimerPreset,
  TriviaCategoryMeta,
  UserPublicProfile,
  VictoryEmoteId,
} from '../shared/types';

export interface RoomSettingsPatch {
  mode: GameMode;
  category: string;
  isPublic?: boolean;
  questionCount?: RoundCount;
  timerPreset?: TimerPreset;
}

const PLAYER_CARD_DELAYS = [
  '[animation-delay:30ms]',
  '[animation-delay:80ms]',
  '[animation-delay:130ms]',
  '[animation-delay:180ms]',
  '[animation-delay:230ms]',
  '[animation-delay:280ms]',
  '[animation-delay:330ms]',
  '[animation-delay:380ms]',
] as const;

interface WaitingRoomProps {
  room: PublicRoomSnapshot;
  currentPlayerId: string;
  categories: TriviaCategoryMeta[];
  language?: AppLanguage;
  muted?: boolean;
  onToggleMute?: () => void;
  reactions?: RoomReactionEvent[];
  avatarGlow?: AvatarGlowId;
  victoryEmote?: VictoryEmoteId;
  friendProfiles?: UserPublicProfile[];
  presenceMap?: Record<string, FriendPresenceEntry>;
  invitedMap?: Record<string, number>;
  onInviteFriend?: (friendUid: string) => void;
  onCustomizeAvatar?: (patch: { avatarGlow?: AvatarGlowId; victoryEmote?: VictoryEmoteId }) => void;
  onReact?: (reactionId: ReactionId) => void;
  onStart: () => void;
  onToggleReady: () => void;
  onUpdateSettings: (patch: RoomSettingsPatch) => void;
  onLeave: () => void;
}

export function WaitingRoom({
  room,
  currentPlayerId,
  categories,
  language = 'en',
  muted,
  onToggleMute,
  reactions = [],
  avatarGlow = 'none',
  victoryEmote = 'crown',
  friendProfiles = [],
  presenceMap = {},
  invitedMap = {},
  onInviteFriend,
  onCustomizeAvatar,
  onReact,
  onStart,
  onToggleReady,
  onUpdateSettings,
  onLeave,
}: WaitingRoomProps) {
  const [copied, setCopied] = useState(false);
  const [audioOpen, setAudioOpen] = useState(false);
  const [localMuted, setLocalMuted] = useState(() => soundFx.isMuted());
  const isMuted = muted ?? localMuted;
  const handleToggleMute = () => {
    if (onToggleMute) {
      onToggleMute();
    } else {
      setLocalMuted(soundFx.toggleMute());
    }
  };
  const dict = getUiDict(language);
  const me = room.players.find((p) => p.playerId === currentPlayerId);
  const isHost = room.hostId === currentPlayerId;
  const connectedCount = room.players.filter((p) => p.connected).length;
  const emptySlots = Math.max(0, room.maxPlayers - room.players.length);
  const currentRounds: RoundCount = room.questionCount ?? 10;
  const currentTimer: TimerPreset = room.timerPreset ?? 'standard';
  const currentIsPublic = Boolean(room.isPublic);

  const handleCopyCode = async () => {
    soundFx.playLobbyClick('default');
    try {
      await navigator.clipboard.writeText(room.roomCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored cleanly
    }
  };

  const emitSettings = (next: Partial<RoomSettingsPatch>) => {
    onUpdateSettings({
      mode: next.mode ?? room.mode,
      category: next.category ?? room.category,
      isPublic: next.isPublic ?? currentIsPublic,
      questionCount: next.questionCount ?? currentRounds,
      timerPreset: next.timerPreset ?? currentTimer,
    });
  };

  const formatTimerLabel = (preset: TimerPreset) =>
    language === 'ro' ? TIMER_PRESETS[preset].labelRo : TIMER_PRESETS[preset].labelEn;

  const formatTimerShort = (preset: TimerPreset) =>
    language === 'ro' ? TIMER_PRESETS[preset].shortRo : TIMER_PRESETS[preset].shortEn;

  return (
    <div className="min-h-screen w-full arena-backdrop px-4 sm:px-6 py-6 flex flex-col">
      <div className="w-full max-w-5xl mx-auto flex-1 flex flex-col gap-5 sm:gap-6">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="font-display font-bold text-base sm:text-lg text-white truncate">
              {currentIsPublic ? dict.waiting.publicRoom : dict.waiting.privateRoom}
            </span>
            <span className="text-xs text-[#647499] hidden sm:inline">·</span>
            <span className="text-xs text-[#9AA7C7] hidden sm:inline truncate">
              {room.packTitle
                ? `${dict.waiting.customDeckBadge}: ${room.packTitle}`
                : room.mode === 'multiplayer_turn'
                ? dict.lobby.turnBased
                : dict.lobby.classicRace}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                soundFx.playLobbyClick('subtle');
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
              onClick={handleToggleMute}
              title={isMuted ? dict.nav.unmute : dict.nav.mute}
              aria-label={isMuted ? dict.nav.unmute : dict.nav.mute}
              className="h-9 w-9 rounded-xl bg-[#0B1124] border border-[#1F2B4D] hover:border-[#3B82F6] text-[#9AA7C7] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              {isMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
            </button>
            <button
              type="button"
              onClick={onLeave}
              className="h-9 inline-flex items-center gap-1.5 px-3 rounded-xl text-xs sm:text-sm font-medium text-[#9AA7C7] hover:text-white bg-[#0B1124] border border-[#1F2B4D] hover:border-rose-500/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut size={15} />
              <span className="hidden sm:inline">{dict.waiting.leaveRoom}</span>
            </button>
          </div>
        </div>

        {/* Invite code banner */}
        <section className="qvizora-panel rounded-2xl p-5 sm:p-7 flex flex-col md:flex-row items-center justify-between gap-5">
          <div className="text-center md:text-left">
            <p className="text-xs uppercase tracking-[0.16em] font-semibold mb-1 inline-flex items-center gap-1.5 text-[#22D3EE]">
              {currentIsPublic ? (
                <>
                  <Globe size={13} className="text-emerald-400" />
                  <span className="text-emerald-300">{dict.waiting.makePublic}</span>
                </>
              ) : (
                <>
                  <Lock size={13} />
                  <span>{dict.waiting.roomCode}</span>
                </>
              )}
            </p>
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-3">
              <span className="font-mono-nums font-bold text-3xl sm:text-5xl tracking-[0.22em] text-white">
                {room.roomCode}
              </span>
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-white bg-[#101933] border border-[#2F4273] hover:border-[#22D3EE] transition-colors whitespace-nowrap cursor-pointer"
              >
                {copied ? <Check size={15} className="text-emerald-400" /> : <Copy size={15} />}
                {copied ? dict.common.copied : dict.waiting.copyCode}
              </button>
            </div>
            <p className="text-xs sm:text-sm text-[#9AA7C7] mt-2">
              {dict.waiting.challengersHint}
            </p>
          </div>

          <div className="flex flex-col items-center md:items-end gap-2 shrink-0">
            <div className="inline-flex items-center gap-2 text-sm text-[#9AA7C7]">
              <Radio size={15} className="text-[#22D3EE]" />
              <span className="font-mono-nums">
                {connectedCount} / {room.maxPlayers}
              </span>
            </div>
            <div className="text-xs text-[#647499]">
              {room.totalQuestions} {dict.common.questions} · {formatTimerShort(currentTimer)}
            </div>
          </div>
        </section>

        {/* Main 2-col layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 flex-1">
          <div className="lg:col-span-2 flex flex-col gap-5">
            {/* Player Roster */}
            <section className="qvizora-panel rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-5">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-display font-bold text-lg text-white flex items-center gap-2">
                    <Users size={18} className="text-[#3B82F6]" />
                    {dict.waiting.playersCount} ({room.players.length}/{room.maxPlayers})
                  </h2>
                  <span className="text-xs text-[#647499]">
                    {room.category === 'All Categories'
                      ? dict.lobby.allCategoriesMix
                      : translateCategoryName(room.category, language)}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {room.players.map((p, idx) => {
                    const emoteDef = getVictoryEmoteDef(p.victoryEmote);
                    const isMe = p.playerId === currentPlayerId;
                    const delayClass =
                      PLAYER_CARD_DELAYS[Math.min(idx, PLAYER_CARD_DELAYS.length - 1)];
                    return (
                      <div key={p.playerId} className={`animate-qv-player-in ${delayClass}`}>
                        <div
                          className={`flex items-center justify-between gap-3 p-3.5 rounded-xl border transition-[border-color,background-color,box-shadow] duration-200 ${
                            isMe ? 'bg-[#101933]' : 'bg-[#080E20]'
                          } ${
                            p.isReady
                              ? 'qv-ready-card border-emerald-400/55'
                              : isMe
                                ? 'border-[#3B82F6]/60'
                                : 'border-[#1F2B4D]'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <PlayerAvatar
                              username={p.username}
                              avatarId={p.avatarId}
                              color={p.avatarColor}
                              frameId={p.equippedFrame}
                              glowId={p.avatarGlow}
                              size="md"
                              isHost={p.isHost}
                              disconnected={!p.connected}
                            />
                            <div className="min-w-0">
                              <div className="font-semibold text-white truncate">
                                {p.username}{' '}
                                {isMe && (
                                  <span className="text-xs font-normal text-[#60A5FA]">
                                    ({dict.common.you})
                                  </span>
                                )}
                              </div>
                              <div className="text-xs text-[#647499] flex items-center gap-1.5 flex-wrap">
                                <span>
                                  {p.isHost
                                    ? dict.common.host
                                    : language === 'ro'
                                      ? 'Adversar'
                                      : 'Challenger'}{' '}
                                  · {p.connected ? 'Online' : dict.common.offline}
                                </span>
                                <span
                                  aria-label={
                                    language === 'ro'
                                      ? `Emot victorie: ${emoteDef.labelRo}`
                                      : `Victory emote: ${emoteDef.labelEn}`
                                  }
                                  title={language === 'ro' ? emoteDef.labelRo : emoteDef.labelEn}
                                  className="inline-flex items-center gap-1 text-[#9AA7C7]"
                                >
                                  <span aria-hidden="true">·</span>
                                  <span aria-hidden="true">{emoteDef.emoji}</span>
                                </span>
                              </div>
                            </div>
                          </div>
                          <span
                            className={`inline-flex items-center gap-2 text-xs font-semibold shrink-0 ${
                              p.isReady ? 'text-emerald-300' : 'text-[#647499]'
                            }`}
                          >
                            <span className="qv-ready-indicator-dot" aria-hidden="true">
                              {p.isReady && <span className="qv-ready-indicator-halo" />}
                              <span
                                className={`relative h-2 w-2 rounded-full ${
                                  p.isReady
                                    ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]'
                                    : 'bg-[#475569]'
                                }`}
                              />
                            </span>
                            <span>{p.isReady ? dict.common.ready : dict.common.waiting}</span>
                          </span>
                        </div>
                      </div>
                    );
                  })}

                  {Array.from({ length: Math.min(emptySlots, 4) }).map((_, i) => {
                    const slotIdx = Math.min(
                      room.players.length + i,
                      PLAYER_CARD_DELAYS.length - 1,
                    );
                    return (
                      <div
                        key={`empty-${i}`}
                        className={`animate-qv-player-in ${PLAYER_CARD_DELAYS[slotIdx]} flex items-center gap-3 p-3.5 rounded-xl border border-dashed border-[#1F2B4D] bg-[#050814]/40`}
                      >
                        <div className="h-11 w-11 rounded-xl border border-dashed border-[#1F2B4D] flex items-center justify-center text-[#647499] text-xs font-mono-nums">
                          #{room.players.length + i + 1}
                        </div>
                        <span className="text-sm text-[#647499]">{dict.common.waiting}...</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {onInviteFriend && friendProfiles.length > 0 && (() => {
                const roomMemberIds = new Set(room.players.map((pl) => pl.playerId));
                const isRoomFull = room.players.length >= room.maxPlayers;
                const onlineFriends = friendProfiles.filter((f) => {
                  const st = presenceMap[f.uid]?.status || 'offline';
                  return st !== 'offline' || roomMemberIds.has(f.uid);
                });
                const nowMs = Date.now();
                return (
                  <div className="pt-4 border-t border-[#1F2B4D] space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#E2E8F0] flex items-center gap-1.5">
                        <Send size={13} className="text-emerald-300" />
                        {dict.friends.inviteFriendsBar}
                      </span>
                      <span className="text-[11px] font-mono-nums text-[#647499]">
                        {onlineFriends.length} {dict.friends.onlineCount}
                      </span>
                    </div>
                    {onlineFriends.length === 0 ? (
                      <p className="text-xs text-[#647499]">{dict.friends.noOnlineFriends}</p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {onlineFriends.slice(0, 8).map((friend) => {
                          const alreadyIn = roomMemberIds.has(friend.uid);
                          const sentAt = invitedMap[friend.uid] || 0;
                          const recentlySent = sentAt > 0 && nowMs - sentAt < 8000;
                          const disabled = alreadyIn || isRoomFull || recentlySent;
                          const status = presenceMap[friend.uid]?.status || 'offline';
                          return (
                            <button
                              key={friend.uid}
                              type="button"
                              disabled={disabled}
                              onClick={() => onInviteFriend(friend.uid)}
                              className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                                alreadyIn
                                  ? 'border-emerald-400/35 bg-emerald-500/10 text-emerald-300 cursor-default'
                                  : recentlySent
                                    ? 'border-[#3B82F6]/40 bg-[#132248] text-[#93C5FD] cursor-default'
                                    : isRoomFull
                                      ? 'border-[#1F2B4D] bg-[#080E20] text-[#647499] cursor-not-allowed'
                                      : 'border-[#1F2B4D] bg-[#080E20] hover:border-emerald-400/55 hover:bg-[#0A182B] text-white cursor-pointer'
                              }`}
                            >
                              <span className="qv-ready-indicator-dot" aria-hidden="true">
                                {status === 'online' && !alreadyIn && (
                                  <span className="qv-ready-indicator-halo" />
                                )}
                                <span
                                  className={`relative h-1.5 w-1.5 rounded-full ${
                                    alreadyIn || status === 'online'
                                      ? 'bg-emerald-400'
                                      : status === 'in_room'
                                        ? 'bg-[#22D3EE]'
                                        : 'bg-amber-400'
                                  }`}
                                />
                              </span>
                              <span className="max-w-[110px] truncate">{friend.username}</span>
                              <span className="text-[11px] opacity-80">
                                ·{' '}
                                {alreadyIn
                                  ? dict.friends.inRoom
                                  : recentlySent
                                    ? dict.friends.invited
                                    : isRoomFull
                                      ? dict.friends.roomFull
                                      : dict.friends.invite}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })()}

              {onReact && (
                <div className="pt-4 border-t border-[#1F2B4D]">
                  <QuickReactionsBar
                    reactions={reactions}
                    onReact={onReact}
                    language={language}
                    compact
                  />
                </div>
              )}
            </section>

            {/* Pre-Match Avatar Glow & Victory Emote Customizer */}
            {me && onCustomizeAvatar && (
              <WaitingRoomLoadoutPanel
                username={me.username}
                avatarId={me.avatarId}
                avatarColor={me.avatarColor}
                equippedFrame={me.equippedFrame}
                avatarGlow={me.avatarGlow ?? avatarGlow}
                victoryEmote={me.victoryEmote ?? victoryEmote}
                language={language}
                onChangeGlow={(nextGlow) => onCustomizeAvatar({ avatarGlow: nextGlow })}
                onChangeVictoryEmote={(nextEmote) =>
                  onCustomizeAvatar({ victoryEmote: nextEmote })
                }
              />
            )}
          </div>

          {/* Match Configuration */}
          <section className="qvizora-panel rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <h2 className="font-display font-bold text-lg text-white">
                {dict.waiting.hostControls}
              </h2>

              {/* Visibility toggle */}
              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-[#9AA7C7]">
                  {dict.waiting.visibilityToggle}
                </span>
                <div className="flex items-center gap-1 p-1 bg-[#070C1B] border border-[#1F2B4D] rounded-xl">
                  <button
                    type="button"
                    disabled={!isHost}
                    onClick={() => {
                      soundFx.playLobbyClick('select');
                      emitSettings({ isPublic: false });
                    }}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer disabled:cursor-default ${
                      !currentIsPublic
                        ? 'bg-[#17254A] text-white'
                        : 'text-[#9AA7C7] hover:text-white'
                    }`}
                  >
                    <Lock size={12} />
                    {dict.common.private}
                  </button>
                  <button
                    type="button"
                    disabled={!isHost}
                    onClick={() => {
                      soundFx.playLobbyClick('select');
                      emitSettings({ isPublic: true });
                    }}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer disabled:cursor-default ${
                      currentIsPublic
                        ? 'bg-emerald-500/25 text-emerald-200'
                        : 'text-[#9AA7C7] hover:text-white'
                    }`}
                  >
                    <Globe size={12} />
                    {dict.common.public}
                  </button>
                </div>
              </div>

              {/* Rounds & Timer Presets */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-[#9AA7C7]">
                    {dict.lobby.roundsLabel}
                  </span>
                  <div className="flex items-center gap-1 p-1 bg-[#070C1B] border border-[#1F2B4D] rounded-xl">
                    {ROUND_COUNT_OPTIONS.map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        disabled={!isHost || Boolean(room.packTitle)}
                        onClick={() => {
                          soundFx.playLobbyClick('select');
                          emitSettings({ questionCount: cnt });
                        }}
                        className={`flex-1 py-2 min-h-[36px] sm:py-1.5 sm:min-h-0 rounded-lg text-xs font-mono-nums font-bold transition-colors cursor-pointer disabled:cursor-default ${
                          currentRounds === cnt
                            ? 'bg-[#17254A] text-white'
                            : 'text-[#9AA7C7] hover:text-white'
                        }`}
                      >
                        {cnt}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="text-xs font-semibold text-[#9AA7C7] inline-flex items-center gap-1">
                    <Timer size={11} />
                    {dict.lobby.timerLabel}
                  </span>
                  <div className="flex items-center gap-1 p-1 bg-[#070C1B] border border-[#1F2B4D] rounded-xl">
                    {TIMER_PRESET_OPTIONS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        title={formatTimerLabel(preset)}
                        disabled={!isHost}
                        onClick={() => {
                          soundFx.playLobbyClick('select');
                          emitSettings({ timerPreset: preset });
                        }}
                        className={`flex-1 py-2 min-h-[36px] sm:py-1.5 sm:min-h-0 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer disabled:cursor-default ${
                          currentTimer === preset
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
              </div>

              {/* Game Mode */}
              <div>
                <label className="block text-xs font-semibold text-[#9AA7C7] mb-1.5">
                  {dict.common.mode}
                </label>
                <div className="grid grid-cols-1 gap-2">
                  <button
                    type="button"
                    disabled={!isHost}
                    onClick={() => {
                      soundFx.playLobbyClick('select');
                      emitSettings({ mode: 'multiplayer_classic' });
                    }}
                    className={`text-left px-3.5 py-2.5 rounded-xl border text-xs transition-colors cursor-pointer disabled:cursor-default ${
                      room.mode === 'multiplayer_classic'
                        ? 'bg-[#101933] border-[#3B82F6] text-white'
                        : 'bg-[#080E20] border-[#1F2B4D] text-[#9AA7C7] hover:text-white'
                    }`}
                  >
                    <div className="font-semibold text-sm">{dict.waiting.switchClassic}</div>
                    <div className="text-[#647499] mt-0.5">{dict.lobby.classicDesc}</div>
                  </button>
                  <button
                    type="button"
                    disabled={!isHost}
                    onClick={() => {
                      soundFx.playLobbyClick('select');
                      emitSettings({ mode: 'multiplayer_turn' });
                    }}
                    className={`text-left px-3.5 py-2.5 rounded-xl border text-xs transition-colors cursor-pointer disabled:cursor-default ${
                      room.mode === 'multiplayer_turn'
                        ? 'bg-[#101933] border-[#A855F7] text-white'
                        : 'bg-[#080E20] border-[#1F2B4D] text-[#9AA7C7] hover:text-white'
                    }`}
                  >
                    <div className="font-semibold text-sm">{dict.waiting.switchTurn}</div>
                    <div className="text-[#647499] mt-0.5">{dict.lobby.turnDesc}</div>
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="room-category"
                  className="block text-xs font-semibold text-[#9AA7C7] mb-1.5"
                >
                  {room.packTitle ? dict.waiting.customDeckBadge : dict.waiting.categoryLabel}
                </label>
                {room.packTitle ? (
                  <div className="w-full px-3.5 py-2.5 rounded-xl bg-[#080E20] border border-[#A855F7]/50 text-sm text-white">
                    {room.packTitle} ({translateCategoryName(room.category, language)})
                  </div>
                ) : (
                  <select
                    id="room-category"
                    disabled={!isHost}
                    value={room.category}
                    onChange={(e) => {
                      soundFx.playLobbyClick('select');
                      emitSettings({ category: e.target.value });
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#080E20] border border-[#1F2B4D] focus:border-[#3B82F6] text-sm text-white focus:outline-none disabled:opacity-70"
                  >
                    <option value="All Categories">{dict.lobby.allCategoriesMix}</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.name}>
                        {translateCategoryName(c.name, language)}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            <div className="space-y-3 pt-4 border-t border-[#1F2B4D]">
              {!isHost && (
                <button
                  type="button"
                  onClick={onToggleReady}
                  className="w-full py-3 rounded-xl font-display font-semibold text-sm bg-[#101933] border border-[#2F4273] hover:border-[#22D3EE] text-white transition-colors cursor-pointer"
                >
                  {me?.isReady ? dict.waiting.unready : dict.waiting.readyUp}
                </button>
              )}

              {isHost ? (
                <button
                  type="button"
                  onClick={onStart}
                  className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-xl font-display font-bold text-base text-white qvizora-gradient-btn transition-transform active:scale-[0.98] cursor-pointer"
                >
                  <Play size={18} fill="currentColor" />
                  {dict.waiting.startMatch} ({room.players.length})
                </button>
              ) : (
                <div className="flex items-center justify-center gap-2 py-3 text-sm text-[#9AA7C7] text-center">
                  <RotateCw size={15} className="animate-spin text-[#3B82F6] shrink-0" />
                  <span>{dict.waiting.waitingHost}</span>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>

      <AudioSettingsModal
        open={audioOpen}
        muted={isMuted}
        language={language}
        onToggleMute={handleToggleMute}
        onClose={() => setAudioOpen(false)}
      />
    </div>
  );
}
