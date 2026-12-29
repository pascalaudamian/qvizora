import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  ChevronDown,
  Crown,
  Layers,
  LogIn,
  Shield,
  ShoppingBag,
  Swords,
  User as UserIcon,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { auth, googleProvider } from './lib/firebase';
import {
  claimSeasonalLeagueReward,
  consumeLifelineCharge,
  ensureUserProfile,
  fetchApprovedQuestions,
  fetchCategoriesPublic,
  fetchFriendProfiles,
  recordMatchResult,
  recordTournamentResult,
  toggleFriendUid,
  updateUserPreferences,
  verifyAdminAccess,
} from './lib/firestoreService';
import { QvizoraWsClient, type WsConnectionState } from './lib/wsClient';
import { soundFx } from './lib/audio';
import { HeaderVolumeControl } from './components/HeaderVolumeControl';
import {
  AVATAR_OPTIONS,
  DEFAULT_CATEGORIES,
  getClaimableRewardCount,
  isValidAvatarGlowId,
  isValidVictoryEmoteId,
  type LifelineId,
} from './shared/constants';
import { DEFAULT_MMR, PREMIUM_THEMES, getLeagueForMmr } from './shared/competitive';
import { getUiDict } from './shared/i18n';
import { ErrorBoundary } from './components/ErrorBoundary';
import { QvizoraLogo } from './components/QvizoraLogo';
import { TitleScreen } from './components/TitleScreen';
import { LobbyView, type CreateRoomOptions } from './components/LobbyView';
import { WaitingRoom, type RoomSettingsPatch } from './components/WaitingRoom';
import { GameArena } from './components/GameArena';
import { ResultsPodium } from './components/ResultsPodium';
import { LeaderboardView } from './components/LeaderboardView';
import { ProfileView } from './components/ProfileView';
import { AdminPanel } from './components/AdminPanel';
import { TournamentView } from './components/TournamentView';
import { ShopView } from './components/ShopView';
import { CustomPacksView } from './components/CustomPacksView';
import { RankedView, type RankedQueueStatusState } from './components/RankedView';
import { PremiumView } from './components/PremiumView';
import { DirectInviteToast } from './components/DirectInviteToast';
import { PlayerAvatar } from './components/PlayerAvatar';
import type {
  AppLanguage,
  AvatarGlowId,
  DirectRoomInvite,
  FriendPresenceEntry,
  GameMode,
  PremiumThemeId,
  PublicRoomSnapshot,
  PublicTournamentSnapshot,
  ReactionId,
  RematchInvite,
  RoomReactionEvent,
  ServerWsMessage,
  TournamentSize,
  TriviaCategoryMeta,
  TriviaPack,
  TriviaQuestion,
  UserPublicProfile,
  VictoryEmoteId,
} from './shared/types';

type HubTab =
  | 'lobby'
  | 'ranked'
  | 'tournaments'
  | 'packs'
  | 'shop'
  | 'premium'
  | 'leaderboard'
  | 'profile'
  | 'admin';

function getOrCreateGuestId(): string {
  try {
    const existing = localStorage.getItem('qvizora_guest_id');
    if (existing && /^[a-zA-Z0-9_-]+$/.test(existing)) return existing;
    const generated = `guest_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
    localStorage.setItem('qvizora_guest_id', generated);
    return generated;
  } catch {
    return `guest_${Math.random().toString(36).slice(2, 10)}`;
  }
}

function QvizoraApp() {
  const [view, setView] = useState<'title' | 'hub'>('title');
  const [hubTab, setHubTab] = useState<HubTab>('lobby');
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserPublicProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authReady, setAuthReady] = useState(false);

  const [categories, setCategories] = useState<TriviaCategoryMeta[]>(DEFAULT_CATEGORIES);
  const [customQuestions, setCustomQuestions] = useState<TriviaQuestion[]>([]);
  const [serverStats, setServerStats] = useState({ totalQuestions: 180, activeRooms: 0 });

  const [room, setRoom] = useState<PublicRoomSnapshot | null>(null);
  const [tournament, setTournament] = useState<PublicTournamentSnapshot | null>(null);
  const [wsState, setWsState] = useState<WsConnectionState>('connecting');
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [eliminatedOptions, setEliminatedOptions] = useState<number[]>([]);
  const [earnedBadges, setEarnedBadges] = useState<string[]>([]);
  const [matchRewards, setMatchRewards] = useState<{ xp: number; qCoins: number } | null>(null);
  const [rematchInvite, setRematchInvite] = useState<RematchInvite | null>(null);
  const [rematchPending, setRematchPending] = useState(false);
  const [quickMatching, setQuickMatching] = useState(false);
  const [reactions, setReactions] = useState<RoomReactionEvent[]>([]);
  const [friendProfiles, setFriendProfiles] = useState<UserPublicProfile[]>([]);
  const [presenceMap, setPresenceMap] = useState<Record<string, FriendPresenceEntry>>({});
  const [directInvite, setDirectInvite] = useState<DirectRoomInvite | null>(null);
  const [invitedMap, setInvitedMap] = useState<Record<string, number>>({});
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [tournamentRewards, setTournamentRewards] = useState<{
    xp: number;
    qCoins: number;
    badges: string[];
  } | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [rankedError, setRankedError] = useState<string | null>(null);
  const [muted, setMuted] = useState(() => soundFx.isMuted());
  const [language, setLanguage] = useState<AppLanguage>(() => {
    try {
      return localStorage.getItem('qvizora_lang') === 'ro' ? 'ro' : 'en';
    } catch {
      return 'en';
    }
  });
  const [activeTheme, setActiveTheme] = useState<PremiumThemeId>('default');
  const [avatarGlow, setAvatarGlow] = useState<AvatarGlowId>(() => {
    try {
      const saved = localStorage.getItem('qvizora_avatar_glow');
      return isValidAvatarGlowId(saved) ? saved : 'none';
    } catch {
      return 'none';
    }
  });
  const [victoryEmote, setVictoryEmote] = useState<VictoryEmoteId>(() => {
    try {
      const saved = localStorage.getItem('qvizora_victory_emote');
      return isValidVictoryEmoteId(saved) ? saved : 'crown';
    } catch {
      return 'crown';
    }
  });
  const [queueStatus, setQueueStatus] = useState<RankedQueueStatusState>({
    inQueue: false,
    waitMs: 0,
    queueSize: 0,
    ratingRange: 0,
    canForceStart: false,
    timeoutAtMs: 0,
  });

  const guestIdRef = useRef<string>(getOrCreateGuestId());
  const wsClientRef = useRef<QvizoraWsClient | null>(null);
  const activeRoomRef = useRef<PublicRoomSnapshot | null>(null);
  const activeTournamentRef = useRef<PublicTournamentSnapshot | null>(null);
  const userRef = useRef<User | null>(null);
  const profileRef = useRef<UserPublicProfile | null>(null);
  const moreMenuRef = useRef<HTMLDivElement | null>(null);
  const recordedMatchKeyRef = useRef<string>('');
  const recordedTournamentKeyRef = useRef<string>('');
  const directInviteTimerRef = useRef<number | null>(null);
  const languageRef = useRef<AppLanguage>(language);
  const identityRef = useRef({
    playerId: guestIdRef.current,
    username: `Player-${guestIdRef.current.slice(-4).toUpperCase()}`,
    avatarId: AVATAR_OPTIONS[0].id as string,
    avatarColor: AVATAR_OPTIONS[0].color as string,
    equippedFrame: 'none' as string,
    avatarGlow: 'none' as AvatarGlowId,
    victoryEmote: 'crown' as VictoryEmoteId,
  });

  activeRoomRef.current = room;
  activeTournamentRef.current = tournament;
  userRef.current = user;
  profileRef.current = profile;
  languageRef.current = language;

  const activePlayerId = user?.uid || guestIdRef.current;
  const activeUsername =
    profile?.username ||
    user?.displayName?.slice(0, 24) ||
    `Player-${guestIdRef.current.slice(-4).toUpperCase()}`;
  const activeAvatarId = profile?.avatarId || AVATAR_OPTIONS[0].id;
  const activeAvatarColor = profile?.avatarColor || AVATAR_OPTIONS[0].color;
  const activeEquippedFrame = profile?.equippedFrame || 'none';
  const activeAvatarGlow: AvatarGlowId = isValidAvatarGlowId(profile?.avatarGlow)
    ? profile.avatarGlow
    : avatarGlow;
  const activeVictoryEmote: VictoryEmoteId = isValidVictoryEmoteId(profile?.victoryEmote)
    ? profile.victoryEmote
    : victoryEmote;

  identityRef.current = {
    playerId: activePlayerId,
    username: activeUsername,
    avatarId: activeAvatarId,
    avatarColor: activeAvatarColor,
    equippedFrame: activeEquippedFrame,
    avatarGlow: activeAvatarGlow,
    victoryEmote: activeVictoryEmote,
  };

  // Fetch initial public catalog and server summary
  const refreshServerSummary = useCallback(async () => {
    try {
      const res = await fetch('/api/health');
      if (res.ok) {
        const json = (await res.json()) as { activeRooms: number; seededQuestions: number };
        setServerStats({
          activeRooms: json.activeRooms || 0,
          totalQuestions: json.seededQuestions || 180,
        });
      }
    } catch {
      // keep defaults
    }
  }, []);

  const refreshCustomQuestions = useCallback(async () => {
    const qs = await fetchApprovedQuestions();
    setCustomQuestions(qs);
  }, []);

  const refreshCategories = useCallback(async () => {
    const cats = await fetchCategoriesPublic();
    setCategories(cats);
  }, []);

  useEffect(() => {
    void refreshServerSummary();
    void refreshCategories();
    void refreshCustomQuestions();
    const timer = setInterval(() => void refreshServerSummary(), 20000);
    return () => clearInterval(timer);
  }, [refreshServerSummary, refreshCategories, refreshCustomQuestions]);

  // Auth listener & profile hydration
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        try {
          const [prof, adminFlag] = await Promise.all([
            ensureUserProfile(nextUser),
            verifyAdminAccess(nextUser),
          ]);
          setProfile(prof);
          setIsAdmin(adminFlag);
          if (prof.preferredLanguage === 'ro' || prof.preferredLanguage === 'en') {
            setLanguage(prof.preferredLanguage);
          }
          if (prof.premiumTier === 'premium' && prof.premiumTheme) {
            setActiveTheme(prof.premiumTheme);
          } else {
            setActiveTheme('default');
          }
          if (isValidAvatarGlowId(prof.avatarGlow)) {
            setAvatarGlow(prof.avatarGlow);
          }
          if (isValidVictoryEmoteId(prof.victoryEmote)) {
            setVictoryEmote(prof.victoryEmote);
          }
        } catch {
          setProfile(null);
          setIsAdmin(false);
        }
      } else {
        setProfile(null);
        setIsAdmin(false);
        setActiveTheme('default');
        setFriendProfiles([]);
        setPresenceMap({});
        setDirectInvite(null);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Load friend public profiles whenever signed-in user's friends list changes
  const friendsKey = profile?.friends?.join(',') || '';
  useEffect(() => {
    if (!user?.uid || !friendsKey) {
      setFriendProfiles([]);
      return;
    }
    let cancelled = false;
    const ids = friendsKey.split(',').filter(Boolean);
    fetchFriendProfiles(ids)
      .then((list) => {
        if (!cancelled) setFriendProfiles(list);
      })
      .catch(() => {
        if (!cancelled) setFriendProfiles([]);
      });
    return () => {
      cancelled = true;
    };
  }, [user?.uid, friendsKey]);

  // Register live presence on WebSocket when signed in & connected
  useEffect(() => {
    if (!user?.uid || !profile || wsState !== 'connected') return;
    wsClientRef.current?.send({
      type: 'presence:register',
      playerId: user.uid,
      username: profile.username,
      avatarId: profile.avatarId,
      avatarColor: profile.avatarColor,
      equippedFrame: profile.equippedFrame || 'none',
      friendIds: profile.friends || [],
    });
  }, [
    user?.uid,
    profile?.username,
    profile?.avatarId,
    profile?.avatarColor,
    profile?.equippedFrame,
    friendsKey,
    wsState,
  ]);

  // Apply cosmetic theme CSS variables dynamically
  useEffect(() => {
    const def = PREMIUM_THEMES.find((t) => t.id === activeTheme) || PREMIUM_THEMES[0];
    const root = document.documentElement;
    for (const [k, v] of Object.entries(def.vars)) {
      root.style.setProperty(k, v);
    }
  }, [activeTheme]);

  // Unlock Web Audio on first user gesture so timer ticks and chimes always play reliably
  useEffect(() => {
    const unlockAudio = () => soundFx.unlock();
    window.addEventListener('pointerdown', unlockAudio, { once: true, passive: true });
    window.addEventListener('keydown', unlockAudio, { once: true });
    const unsubAudio = soundFx.subscribe(() => {
      setMuted(soundFx.isMuted());
    });
    return () => {
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
      unsubAudio();
    };
  }, []);

  // Global keyboard mute toggle (M) & Escape to close header menu
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMoreMenuOpen(false);
        return;
      }
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key.toLowerCase() === 'm') {
        setMuted(soundFx.toggleMute());
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target as Node)) {
        setMoreMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, []);

  // WebSocket client setup & auto-reconnect
  useEffect(() => {
    const client = new QvizoraWsClient({
      onStatusChange: (status) => setWsState(status),
      onMessage: (msg: ServerWsMessage) => {
        if (msg.type === 'room:state') {
          setErrorBanner(null);
          setRematchPending(false);
          setQuickMatching(false);
          setRoom((prev) => {
            if (prev && (prev.roomCode !== msg.room.roomCode || prev.currentQuestionIndex !== msg.room.currentQuestionIndex)) {
              setSelectedOption(null);
              setEliminatedOptions([]);
            }
            if (prev && prev.roomCode !== msg.room.roomCode) {
              setEarnedBadges([]);
              setMatchRewards(null);
              recordedMatchKeyRef.current = '';
            }
            if (msg.room.status === 'countdown') {
              setSelectedOption(null);
              setEliminatedOptions([]);
              setEarnedBadges([]);
              setMatchRewards(null);
              setRematchInvite(null);
            } else if (msg.room.status === 'waiting') {
              setRematchInvite(null);
            } else if (msg.room.status === 'finished') {
              setRematchInvite(msg.room.rematchInvite || null);
            }
            return msg.room;
          });
        } else if (msg.type === 'room:rematch_invite') {
          setRematchInvite(msg.invite);
          soundFx.playCorrect(1);
        } else if (msg.type === 'room:reaction') {
          const evt = msg.reaction;
          setReactions((prev) => [...prev.slice(-7), evt]);
          window.setTimeout(() => {
            setReactions((prev) => prev.filter((item) => item.id !== evt.id));
          }, 2700);
        } else if (msg.type === 'room:left') {
          setRoom(null);
          setSelectedOption(null);
          setEliminatedOptions([]);
          setMatchRewards(null);
          setRematchInvite(null);
          setRematchPending(false);
          setReactions([]);
        } else if (msg.type === 'room:error') {
          setRematchPending(false);
          setQuickMatching(false);
          setErrorBanner(msg.message);
          setTimeout(() => setErrorBanner(null), 5000);
        } else if (msg.type === 'lifeline:ack') {
          if (msg.accepted) {
            soundFx.playCorrect(1);
            if (msg.eliminatedOptions && msg.eliminatedOptions.length > 0) {
              setEliminatedOptions(msg.eliminatedOptions);
            }
            const curUser = userRef.current;
            const curProfile = profileRef.current;
            if (curUser && curProfile) {
              consumeLifelineCharge(curUser.uid, curProfile, msg.lifeline)
                .then((updated) => setProfile(updated))
                .catch((err) => console.error('Lifeline charge sync failed:', err));
            }
          } else if (msg.reason) {
            setErrorBanner(msg.reason);
            setTimeout(() => setErrorBanner(null), 4000);
          }
        } else if (msg.type === 'tournament:state') {
          setErrorBanner(null);
          setTournament((prev) => {
            if (
              prev?.activeMatch?.matchId !== msg.tournament.activeMatch?.matchId ||
              prev?.activeMatch?.currentQuestionIndex !==
                msg.tournament.activeMatch?.currentQuestionIndex
            ) {
              setSelectedOption(null);
            }
            return msg.tournament;
          });
        } else if (msg.type === 'tournament:left') {
          setTournament(null);
          setSelectedOption(null);
          setTournamentRewards(null);
        } else if (msg.type === 'tournament:error') {
          setErrorBanner(msg.message);
          setTimeout(() => setErrorBanner(null), 5000);
        } else if (msg.type === 'ranked:queue_status') {
          setQueueStatus({
            inQueue: msg.inQueue,
            waitMs: msg.waitMs,
            queueSize: msg.queueSize,
            ratingRange: msg.ratingRange,
            canForceStart: msg.canForceStart,
            timeoutAtMs: msg.timeoutAtMs,
          });
        } else if (msg.type === 'ranked:matched') {
          setRankedError(null);
          setQueueStatus({
            inQueue: false,
            waitMs: 0,
            queueSize: 0,
            ratingRange: 0,
            canForceStart: false,
            timeoutAtMs: 0,
          });
          soundFx.playCorrect(2);
          setView('hub');
        } else if (msg.type === 'ranked:error') {
          setRankedError(msg.message);
          setTimeout(() => setRankedError(null), 5000);
        } else if (msg.type === 'presence:snapshot') {
          const next: Record<string, FriendPresenceEntry> = {};
          for (const entry of msg.entries) {
            next[entry.playerId] = entry;
          }
          setPresenceMap(next);
        } else if (msg.type === 'presence:update') {
          setPresenceMap((prev) => ({
            ...prev,
            [msg.entry.playerId]: msg.entry,
          }));
        } else if (msg.type === 'invite:received') {
          const curRoom = activeRoomRef.current;
          if (curRoom && curRoom.roomCode === msg.invite.roomCode) return;
          setDirectInvite(msg.invite);
          soundFx.playCorrect(1);
          if (directInviteTimerRef.current) {
            window.clearTimeout(directInviteTimerRef.current);
          }
          directInviteTimerRef.current = window.setTimeout(() => {
            setDirectInvite((prev) => (prev?.inviteId === msg.invite.inviteId ? null : prev));
          }, 30000);
        } else if (msg.type === 'invite:ack') {
          if (msg.delivered) {
            const targetId = msg.toPlayerId;
            const sentAt = Date.now();
            setInvitedMap((prev) => ({ ...prev, [targetId]: sentAt }));
            window.setTimeout(() => {
              setInvitedMap((prev) => {
                if (prev[targetId] !== sentAt) return prev;
                const copy = { ...prev };
                delete copy[targetId];
                return copy;
              });
            }, 8100);
          } else {
            const fDict = getUiDict(languageRef.current).friends;
            const errText =
              msg.reason === 'offline'
                ? fDict.inviteOfflineError
                : msg.reason === 'cooldown' || msg.reason === 'rate_limited'
                  ? fDict.inviteCooldownError
                  : null;
            if (errText) {
              setErrorBanner(errText);
              setTimeout(() => setErrorBanner(null), 3500);
            }
          }
        }
      },
      onReconnect: () => {
        const curUser = userRef.current;
        const curProfile = profileRef.current;
        if (curUser && curProfile) {
          client.send({
            type: 'presence:register',
            playerId: curUser.uid,
            username: curProfile.username,
            avatarId: curProfile.avatarId,
            avatarColor: curProfile.avatarColor,
            equippedFrame: curProfile.equippedFrame || 'none',
            friendIds: curProfile.friends || [],
          });
        }
        const current = activeRoomRef.current;
        if (current) {
          client.send({
            type: 'room:join',
            roomCode: current.roomCode,
            ...identityRef.current,
          });
        }
        const currentT = activeTournamentRef.current;
        if (currentT) {
          client.send({
            type: 'tournament:join',
            tournamentCode: currentT.tournamentCode,
            ...identityRef.current,
          });
        }
      },
    });
    wsClientRef.current = client;
    return () => {
      if (directInviteTimerRef.current) {
        window.clearTimeout(directInviteTimerRef.current);
      }
      client.destroy();
      wsClientRef.current = null;
    };
  }, []);

  // Persist completed match results to Firestore for signed-in players
  useEffect(() => {
    if (!room || room.status !== 'finished' || !user || !profile) return;
    const matchKey = `${room.roomCode}-${room.createdAt}-${room.standings.map((s) => s.score).join(',')}`;
    if (recordedMatchKeyRef.current === matchKey) return;
    recordedMatchKeyRef.current = matchKey;

    recordMatchResult(user.uid, profile, room)
      .then(({ updatedProfile, earnedBadges: badges, xpAwarded, qCoinsAwarded }) => {
        setProfile(updatedProfile);
        setEarnedBadges(badges);
        setMatchRewards({ xp: xpAwarded, qCoins: qCoinsAwarded });
      })
      .catch((err) => {
        console.error('Match recording skipped:', err);
      });
  }, [room, user, profile]);

  // Persist finished tournament rewards & wins to Firestore
  useEffect(() => {
    if (!tournament || tournament.status !== 'finished' || !user || !profile) return;
    if (!tournament.players.some((p) => p.playerId === user.uid)) return;
    const tKey = `${tournament.tournamentCode}-${tournament.createdAt}-${tournament.championId || 'none'}`;
    if (recordedTournamentKeyRef.current === tKey) return;
    recordedTournamentKeyRef.current = tKey;

    recordTournamentResult(user.uid, profile, tournament)
      .then(({ updatedProfile, xpAwarded, qCoinsAwarded, earnedBadges: tBadges }) => {
        setProfile(updatedProfile);
        setTournamentRewards({ xp: xpAwarded, qCoins: qCoinsAwarded, badges: tBadges });
      })
      .catch((err) => {
        console.error('Tournament recording skipped:', err);
      });
  }, [tournament, user, profile]);

  // Actions
  const handleSignIn = async () => {
    soundFx.playClick();
    try {
      setErrorBanner(null);
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in cancelled.';
      if (!msg.includes('popup-closed-by-user')) {
        setErrorBanner(msg);
      }
    }
  };

  const handleSignOut = async () => {
    soundFx.playClick();
    await signOut(auth);
    setHubTab('lobby');
  };

  const createRoom = (mode: GameMode, category: string, options?: CreateRoomOptions) => {
    soundFx.playClick('primary');
    setErrorBanner(null);
    setEarnedBadges([]);
    setMatchRewards(null);
    setEliminatedOptions([]);
    setSelectedOption(null);
    setReactions([]);
    wsClientRef.current?.send({
      type: 'room:create',
      ...identityRef.current,
      mode,
      category,
      language,
      isPublic: mode === 'solo' ? false : Boolean(options?.isPublic),
      questionCount: options?.questionCount ?? 10,
      timerPreset: options?.timerPreset ?? 'standard',
      maxPlayers: mode === 'solo' ? 1 : 8,
      customQuestions: customQuestions.length > 0 ? customQuestions : undefined,
    });
    setView('hub');
  };

  const handleQuickMatch = (category: string, options?: CreateRoomOptions) => {
    soundFx.playClick('primary');
    setErrorBanner(null);
    setEarnedBadges([]);
    setMatchRewards(null);
    setEliminatedOptions([]);
    setSelectedOption(null);
    setReactions([]);
    setQuickMatching(true);
    wsClientRef.current?.send({
      type: 'room:quick_match',
      ...identityRef.current,
      category,
      language,
      questionCount: options?.questionCount ?? 10,
      timerPreset: options?.timerPreset ?? 'standard',
      rating: profileRef.current?.mmr ?? DEFAULT_MMR,
      customQuestions: customQuestions.length > 0 ? customQuestions : undefined,
    });
    setView('hub');
    window.setTimeout(() => setQuickMatching(false), 4000);
  };

  const handlePlayPack = (mode: GameMode, pack: TriviaPack, packQuestions: TriviaQuestion[]) => {
    soundFx.playClick('primary');
    setErrorBanner(null);
    setEarnedBadges([]);
    setMatchRewards(null);
    setEliminatedOptions([]);
    setSelectedOption(null);
    wsClientRef.current?.send({
      type: 'room:create',
      ...identityRef.current,
      mode,
      category: pack.category,
      maxPlayers: mode === 'solo' ? 1 : 8,
      customQuestions: packQuestions,
      packTitle: pack.title,
      customPackOnly: true,
    });
    setView('hub');
  };

  const joinTournamentByCode = (code: string) => {
    soundFx.playClick();
    setErrorBanner(null);
    wsClientRef.current?.send({
      type: 'tournament:join',
      tournamentCode: code.toUpperCase(),
      ...identityRef.current,
    });
    setView('hub');
    setHubTab('tournaments');
  };

  const joinRoomByCode = (code: string) => {
    const clean = code.toUpperCase();
    if (clean.startsWith('T') && clean.length === 6) {
      joinTournamentByCode(clean);
      return;
    }
    soundFx.playClick();
    setErrorBanner(null);
    wsClientRef.current?.send({
      type: 'room:join',
      roomCode: clean,
      ...identityRef.current,
    });
    setView('hub');
  };

  const handleToggleFriend = async (friendUid: string) => {
    if (!user || !profile) return;
    const nextFriends = await toggleFriendUid(user.uid, profile.friends || [], friendUid);
    setProfile((prev) => (prev ? { ...prev, friends: nextFriends } : prev));
  };

  const handleInviteFriend = (friendUid: string) => {
    if (!room || !user) return;
    soundFx.playClick();
    wsClientRef.current?.send({
      type: 'invite:send',
      roomCode: room.roomCode,
      fromPlayerId: user.uid,
      toPlayerId: friendUid,
    });
  };

  const handleDismissDirectInvite = () => {
    if (directInviteTimerRef.current) {
      window.clearTimeout(directInviteTimerRef.current);
      directInviteTimerRef.current = null;
    }
    setDirectInvite(null);
  };

  const handleAcceptDirectInvite = (invite: DirectRoomInvite) => {
    soundFx.playClick('primary');
    handleDismissDirectInvite();
    joinRoomByCode(invite.roomCode);
  };

  // Seamless deep-link support on web for shared invite URLs (/room/CODE or ?room=CODE)
  const handledDeepLinkRef = useRef(false);
  useEffect(() => {
    if (handledDeepLinkRef.current || wsState !== 'connected') return;
    try {
      const pathMatch = window.location.pathname.match(/\/room\/([A-Za-z0-9]{4,12})(?:\/|$)/i);
      const queryCode = new URLSearchParams(window.location.search).get('room');
      const raw = pathMatch?.[1] || queryCode;
      if (!raw) return;
      const clean = raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
      if (clean.length < 4) return;
      handledDeepLinkRef.current = true;
      joinRoomByCode(clean);
      window.history.replaceState({}, '', '/');
    } catch {
      // ignore invalid URLs
    }
  }, [wsState]);

  const createTournament = (payload: {
    name: string;
    size: TournamentSize;
    category: string;
    questionsPerMatch: number;
  }) => {
    soundFx.playClick('primary');
    setErrorBanner(null);
    setSelectedOption(null);
    setTournamentRewards(null);
    recordedTournamentKeyRef.current = '';
    wsClientRef.current?.send({
      type: 'tournament:create',
      ...identityRef.current,
      ...payload,
    });
    setView('hub');
    setHubTab('tournaments');
  };

  const leaveTournament = () => {
    soundFx.playClick();
    if (tournament) {
      wsClientRef.current?.send({
        type: 'tournament:leave',
        tournamentCode: tournament.tournamentCode,
        playerId: activePlayerId,
      });
    }
    setTournament(null);
    setSelectedOption(null);
    setTournamentRewards(null);
    setView('hub');
    setHubTab('tournaments');
  };

  const handleSubmitTournamentAnswer = useCallback(
    (matchId: string, questionIndex: number, optionIndex: number) => {
      if (!tournament) return;
      soundFx.playLockIn();
      setSelectedOption(optionIndex);
      wsClientRef.current?.send({
        type: 'tournament:answer',
        tournamentCode: tournament.tournamentCode,
        matchId,
        playerId: activePlayerId,
        questionIndex,
        selectedIndex: optionIndex,
      });
    },
    [tournament, activePlayerId]
  );

  const leaveRoom = () => {
    soundFx.playClick();
    if (room) {
      wsClientRef.current?.send({
        type: 'room:leave',
        roomCode: room.roomCode,
        playerId: activePlayerId,
      });
    }
    setRoom(null);
    setSelectedOption(null);
    setEliminatedOptions([]);
    setEarnedBadges([]);
    setMatchRewards(null);
    setRematchInvite(null);
    setRematchPending(false);
    setReactions([]);
    setView('hub');
    setHubTab('lobby');
  };

  const handleSendReaction = useCallback(
    (reactionId: ReactionId) => {
      if (!room) return;
      wsClientRef.current?.send({
        type: 'room:reaction',
        roomCode: room.roomCode,
        playerId: activePlayerId,
        reactionId,
      });
    },
    [room, activePlayerId]
  );

  const handleCustomizeAvatar = useCallback(
    async (patch: { avatarGlow?: AvatarGlowId; victoryEmote?: VictoryEmoteId }) => {
      if (patch.avatarGlow && isValidAvatarGlowId(patch.avatarGlow)) {
        setAvatarGlow(patch.avatarGlow);
        try {
          localStorage.setItem('qvizora_avatar_glow', patch.avatarGlow);
        } catch {
          // ignore storage errors
        }
      }
      if (patch.victoryEmote && isValidVictoryEmoteId(patch.victoryEmote)) {
        setVictoryEmote(patch.victoryEmote);
        try {
          localStorage.setItem('qvizora_victory_emote', patch.victoryEmote);
        } catch {
          // ignore storage errors
        }
      }
      if (room && room.status === 'waiting') {
        wsClientRef.current?.send({
          type: 'room:customize',
          roomCode: room.roomCode,
          playerId: activePlayerId,
          ...(patch.avatarGlow ? { avatarGlow: patch.avatarGlow } : {}),
          ...(patch.victoryEmote ? { victoryEmote: patch.victoryEmote } : {}),
        });
        // Optimistically update local room snapshot so feedback is immediate
        setRoom((prev) => {
          if (!prev || prev.roomCode !== room.roomCode) return prev;
          return {
            ...prev,
            players: prev.players.map((p) =>
              p.playerId === activePlayerId
                ? {
                    ...p,
                    ...(patch.avatarGlow ? { avatarGlow: patch.avatarGlow } : {}),
                    ...(patch.victoryEmote ? { victoryEmote: patch.victoryEmote } : {}),
                  }
                : p
            ),
          };
        });
      }
      if (user && profile) {
        setProfile((prev) =>
          prev
            ? {
                ...prev,
                ...(patch.avatarGlow ? { avatarGlow: patch.avatarGlow } : {}),
                ...(patch.victoryEmote ? { victoryEmote: patch.victoryEmote } : {}),
              }
            : prev
        );
        try {
          const updated = await updateUserPreferences(user.uid, profile, patch);
          setProfile((prev) =>
            prev
              ? {
                  ...updated,
                  avatarGlow: prev.avatarGlow,
                  victoryEmote: prev.victoryEmote,
                }
              : updated
          );
        } catch {
          // non-blocking preference sync
        }
      }
    },
    [room, activePlayerId, user, profile]
  );

  const handleSubmitAnswer = useCallback(
    (questionIndex: number, optionIndex: number) => {
      if (!room) return;
      soundFx.playLockIn();
      setSelectedOption(optionIndex);
      const clientNonce = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
      wsClientRef.current?.send({
        type: 'answer:submit',
        roomCode: room.roomCode,
        playerId: activePlayerId,
        questionIndex,
        selectedIndex: optionIndex,
        questionToken: room.currentQuestion?.questionToken,
        clientNonce,
      });
    },
    [room, activePlayerId]
  );

  const handleLanguageChange = async (lang: AppLanguage) => {
    setLanguage(lang);
    try {
      localStorage.setItem('qvizora_lang', lang);
    } catch {
      // ignore storage errors
    }
    if (user && profile) {
      try {
        const updated = await updateUserPreferences(user.uid, profile, { preferredLanguage: lang });
        setProfile(updated);
      } catch {
        // non-blocking preference sync
      }
    }
  };

  const handleSelectTheme = async (themeId: PremiumThemeId) => {
    setActiveTheme(themeId);
    if (user && profile) {
      const updated = await updateUserPreferences(user.uid, profile, { premiumTheme: themeId });
      setProfile(updated);
    }
  };

  const handleJoinRankedQueue = (category: string) => {
    setRankedError(null);
    const rating = profile?.mmr ?? DEFAULT_MMR;
    const league = getLeagueForMmr(rating).id;
    wsClientRef.current?.send({
      type: 'ranked:queue_join',
      ...identityRef.current,
      rating,
      league,
      category,
      language,
    });
  };

  const handleLeaveRankedQueue = () => {
    wsClientRef.current?.send({
      type: 'ranked:queue_leave',
      playerId: activePlayerId,
    });
  };

  const handleForceStartRankedBot = () => {
    wsClientRef.current?.send({
      type: 'ranked:force_start',
      playerId: activePlayerId,
    });
  };

  const handleClaimSeasonReward = async () => {
    if (!user || !profile) return;
    const res = await claimSeasonalLeagueReward(user.uid, profile);
    setProfile(res.updatedProfile);
  };

  const handleUseLifeline = useCallback(
    (lifeline: LifelineId, questionIndex: number) => {
      if (!room || !user || !profile) return;
      const stock = profile.lifelines?.[lifeline] || 0;
      if (stock <= 0) return;
      soundFx.playLifeline(lifeline);
      wsClientRef.current?.send({
        type: 'lifeline:use',
        roomCode: room.roomCode,
        playerId: activePlayerId,
        questionIndex,
        lifeline,
      });
    },
    [room, user, profile, activePlayerId]
  );

  const handleAdvanceReveal = useCallback(() => {
    if (!room) return;
    soundFx.playClick();
    wsClientRef.current?.send({
      type: 'question:advance',
      roomCode: room.roomCode,
      playerId: activePlayerId,
    });
  }, [room, activePlayerId]);

  const handleToggleMute = () => {
    setMuted(soundFx.toggleMute());
  };

  const getServerNow = useCallback(
    () => (wsClientRef.current ? wsClientRef.current.getServerNow() : Date.now()),
    []
  );

  // ---------- Full-Viewport Active Tournament Shell ----------
  if (tournament) {
    return (
      <TournamentView
        tournament={tournament}
        currentPlayerId={activePlayerId}
        categories={categories}
        getServerNow={getServerNow}
        selectedOption={selectedOption}
        rewardSummary={tournamentRewards}
        muted={muted}
        errorBanner={errorBanner}
        onToggleMute={handleToggleMute}
        onCreateTournament={createTournament}
        onJoinTournament={joinTournamentByCode}
        onStartTournament={() => {
          soundFx.playClick('primary');
          wsClientRef.current?.send({
            type: 'tournament:start',
            tournamentCode: tournament.tournamentCode,
            playerId: activePlayerId,
          });
        }}
        onNextRound={() => {
          soundFx.playClick();
          wsClientRef.current?.send({
            type: 'tournament:next_round',
            tournamentCode: tournament.tournamentCode,
            playerId: activePlayerId,
          });
        }}
        onSubmitAnswer={handleSubmitTournamentAnswer}
        onLeaveTournament={leaveTournament}
      />
    );
  }

  // ---------- Full-Viewport Active Game Shell ----------
  if (room) {
    if (room.status === 'waiting') {
      return (
        <>
          <WaitingRoom
            room={room}
            currentPlayerId={activePlayerId}
            categories={categories}
            language={language}
            muted={muted}
            onToggleMute={handleToggleMute}
            reactions={reactions}
            avatarGlow={activeAvatarGlow}
            victoryEmote={activeVictoryEmote}
            friendProfiles={user ? friendProfiles : []}
            presenceMap={presenceMap}
            invitedMap={invitedMap}
            onInviteFriend={user ? handleInviteFriend : undefined}
            onCustomizeAvatar={(patch) => void handleCustomizeAvatar(patch)}
            onReact={handleSendReaction}
            onStart={() => {
              soundFx.playClick('primary');
              wsClientRef.current?.send({
                type: 'room:start',
                roomCode: room.roomCode,
                playerId: activePlayerId,
              });
            }}
            onToggleReady={() => {
              soundFx.playClick();
              wsClientRef.current?.send({
                type: 'room:toggle_ready',
                roomCode: room.roomCode,
                playerId: activePlayerId,
              });
            }}
            onUpdateSettings={(patch: RoomSettingsPatch) => {
              wsClientRef.current?.send({
                type: 'room:settings',
                roomCode: room.roomCode,
                playerId: activePlayerId,
                mode: patch.mode,
                category: patch.category,
                isPublic: patch.isPublic,
                questionCount: patch.questionCount,
                timerPreset: patch.timerPreset,
              });
            }}
            onLeave={leaveRoom}
          />
          {directInvite && directInvite.roomCode !== room.roomCode && (
            <DirectInviteToast
              invite={directInvite}
              language={language}
              onAccept={handleAcceptDirectInvite}
              onDismiss={handleDismissDirectInvite}
            />
          )}
        </>
      );
    }

    if (room.status === 'finished') {
      return (
        <ResultsPodium
          room={room}
          currentPlayerId={activePlayerId}
          earnedBadges={earnedBadges}
          rewardSummary={matchRewards}
          claimableRewardsCount={getClaimableRewardCount(profile)}
          rematchInvite={rematchInvite}
          rematchPending={rematchPending}
          language={language}
          reactions={reactions}
          onReact={handleSendReaction}
          onInstantRematch={() => {
            soundFx.playClick('primary');
            setRematchPending(true);
            recordedMatchKeyRef.current = '';
            setEarnedBadges([]);
            setMatchRewards(null);
            setEliminatedOptions([]);
            setSelectedOption(null);
            wsClientRef.current?.send({
              type: 'room:rematch',
              roomCode: room.roomCode,
              playerId: activePlayerId,
            });
          }}
          onJoinRematch={(newRoomCode) => {
            soundFx.playClick('primary');
            setRematchPending(true);
            recordedMatchKeyRef.current = '';
            setEarnedBadges([]);
            setMatchRewards(null);
            setEliminatedOptions([]);
            setSelectedOption(null);
            wsClientRef.current?.send({
              type: 'room:join',
              roomCode: newRoomCode,
              ...identityRef.current,
            });
          }}
          onPlayAgain={() => {
            soundFx.playClick();
            recordedMatchKeyRef.current = '';
            setEarnedBadges([]);
            setMatchRewards(null);
            setEliminatedOptions([]);
            setSelectedOption(null);
            wsClientRef.current?.send({
              type: 'room:restart',
              roomCode: room.roomCode,
              playerId: activePlayerId,
            });
          }}
          onBackToHub={leaveRoom}
          onOpenLeaderboard={() => {
            leaveRoom();
            setHubTab('leaderboard');
          }}
          onOpenQuests={() => {
            leaveRoom();
            setHubTab('profile');
            setTimeout(() => {
              document.getElementById('quests-checklist')?.scrollIntoView({
                behavior: 'smooth',
                block: 'start',
              });
            }, 100);
          }}
        />
      );
    }

    return (
      <GameArena
        room={room}
        currentPlayerId={activePlayerId}
        getServerNow={getServerNow}
        selectedOption={selectedOption}
        eliminatedOptions={eliminatedOptions}
        lifelines={profile?.lifelines || { fiftyFifty: 0, extraTime: 0 }}
        isSignedIn={Boolean(user)}
        muted={muted}
        language={language}
        reactions={reactions}
        onReact={handleSendReaction}
        onToggleMute={handleToggleMute}
        onSubmitAnswer={handleSubmitAnswer}
        onUseLifeline={handleUseLifeline}
        onAdvanceReveal={handleAdvanceReveal}
        onLeave={leaveRoom}
      />
    );
  }

  // ---------- Atmospheric Full-Viewport Title Screen ----------
  if (view === 'title') {
    return (
      <TitleScreen
        onQuickSolo={() => createRoom('solo', 'All Categories')}
        onCreateRoom={() => createRoom('multiplayer_classic', 'All Categories')}
        onJoinCode={joinRoomByCode}
        onOpenHub={() => {
          soundFx.playClick();
          setView('hub');
        }}
        onSignIn={() => void handleSignIn()}
        isSignedIn={Boolean(user)}
        displayName={profile?.username || user?.displayName || undefined}
        language={language}
        onLanguageChange={(lng) => void handleLanguageChange(lng)}
      />
    );
  }

  // ---------- Platform Hub Shell (Simplified 3-Zone Top Bar Contract) ----------
  const navDict = getUiDict(language).nav;
  const claimableCount = profile ? getClaimableRewardCount(profile) : 0;
  const secondaryTabs: Array<{ id: HubTab; label: string; icon: typeof Layers; accent?: string }> = [
    { id: 'packs', label: navDict.packs, icon: Layers, accent: 'text-[#3B82F6]' },
    { id: 'shop', label: navDict.shop, icon: ShoppingBag, accent: 'text-[#22D3EE]' },
    { id: 'premium', label: navDict.premium, icon: Crown, accent: 'text-[#F5B731]' },
    { id: 'profile', label: navDict.profile, icon: UserIcon },
    ...(isAdmin ? [{ id: 'admin' as HubTab, label: navDict.admin, icon: Shield, accent: 'text-[#A855F7]' }] : []),
  ];
  const isSecondaryActive = secondaryTabs.some((t) => t.id === hubTab);
  const activeSecondaryLabel = secondaryTabs.find((t) => t.id === hubTab)?.label || navDict.more;

  return (
    <div className="min-h-screen w-full arena-backdrop flex flex-col">
      <header className="sticky top-0 z-30 border-b border-[#1F2B4D] bg-[#050814]/92 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 h-16 flex items-center justify-between gap-3 sm:gap-6">
          {/* Zone 1: Brand wordmark (compact icon on xs mobile, full wordmark on sm+) */}
          <button
            type="button"
            onClick={() => {
              soundFx.playClick('subtle');
              setView('title');
            }}
            aria-label="QVIZORA"
            className="whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="sm:hidden">
              <QvizoraLogo size="xs" showWordmark={false} />
            </span>
            <span className="hidden sm:inline-flex">
              <QvizoraLogo size="xs" showWordmark />
            </span>
          </button>

          {/* Zone 2: Primary single-line tabs + More dropdown */}
          <nav className="flex items-center gap-3 sm:gap-4 lg:gap-5 text-xs sm:text-sm font-medium min-w-0">
            {(
              [
                { id: 'lobby', label: navDict.lobby },
                { id: 'ranked', label: navDict.ranked },
                { id: 'tournaments', label: navDict.tournaments },
                { id: 'leaderboard', label: navDict.leaderboard },
              ] as Array<{ id: HubTab; label: string }>
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  soundFx.playClick();
                  setMoreMenuOpen(false);
                  setHubTab(item.id);
                }}
                className={`py-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                  item.id === 'tournaments'
                    ? 'hidden lg:inline-flex'
                    : item.id === 'leaderboard'
                    ? 'hidden sm:inline-flex'
                    : 'inline-flex'
                } items-center gap-1.5 ${
                  hubTab === item.id
                    ? 'text-white border-[#3B82F6]'
                    : 'text-[#9AA7C7] border-transparent hover:text-white'
                }`}
              >
                {item.id === 'ranked' && <Swords size={13} className="text-[#22D3EE]" />}
                <span>{item.label}</span>
              </button>
            ))}

            {/* More Dropdown for secondary hubs + responsive Rankings/Tournaments/Language/Audio */}
            <div ref={moreMenuRef} className="relative shrink-0">
              <button
                type="button"
                aria-expanded={moreMenuOpen}
                onClick={() => {
                  soundFx.playClick('subtle');
                  setMoreMenuOpen((prev) => !prev);
                }}
                className={`inline-flex items-center gap-1 py-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                  isSecondaryActive || hubTab === 'tournaments' || hubTab === 'leaderboard'
                    ? 'text-white border-[#3B82F6] sm:border-transparent lg:border-[#3B82F6]'
                    : 'text-[#9AA7C7] border-transparent hover:text-white'
                } ${
                  hubTab === 'leaderboard' ? 'sm:text-[#9AA7C7] sm:hover:text-white' : ''
                } ${
                  isSecondaryActive || hubTab === 'tournaments' ? 'sm:text-white sm:border-[#3B82F6]' : ''
                }`}
              >
                <span className="lg:hidden">{navDict.more}</span>
                <span className="hidden lg:inline">
                  {isSecondaryActive ? activeSecondaryLabel : navDict.more}
                </span>
                {claimableCount > 0 && (
                  <span className="font-mono-nums text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-[#F5B731]/20 text-[#F5B731]">
                    {claimableCount}
                  </span>
                )}
                <ChevronDown
                  size={14}
                  className={`transition-transform ${moreMenuOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {moreMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 max-w-[calc(100vw-1.5rem)] rounded-2xl bg-[#0B1124] border border-[#263761] shadow-2xl p-2 z-50 animate-qv-enter">
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playClick();
                      setHubTab('leaderboard');
                      setMoreMenuOpen(false);
                    }}
                    className={`sm:hidden w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                      hubTab === 'leaderboard'
                        ? 'bg-[#17254A] text-white'
                        : 'text-[#C8D3F0] hover:bg-[#101933] hover:text-white'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <Crown size={15} className="text-[#22D3EE]" />
                      {navDict.leaderboard}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playClick();
                      setHubTab('tournaments');
                      setMoreMenuOpen(false);
                    }}
                    className={`lg:hidden w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                      hubTab === 'tournaments'
                        ? 'bg-[#17254A] text-white'
                        : 'text-[#C8D3F0] hover:bg-[#101933] hover:text-white'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <Swords size={15} className="text-[#F5B731]" />
                      {navDict.tournaments}
                    </span>
                  </button>

                  {secondaryTabs.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          soundFx.playClick();
                          setHubTab(item.id);
                          setMoreMenuOpen(false);
                        }}
                        className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                          hubTab === item.id
                            ? 'bg-[#17254A] text-white'
                            : 'text-[#C8D3F0] hover:bg-[#101933] hover:text-white'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2.5">
                          <Icon size={15} className={item.accent || 'text-[#9AA7C7]'} />
                          {item.label}
                        </span>
                        {item.id === 'profile' && claimableCount > 0 && (
                          <span className="font-mono-nums text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-[#F5B731]/20 text-[#F5B731]">
                            {claimableCount}
                          </span>
                        )}
                      </button>
                    );
                  })}

                  <div className="lg:hidden mt-1.5 pt-2 border-t border-[#1F2B4D] px-2 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-[#647499]">
                        {getUiDict(language).common.language}
                      </span>
                      <div className="flex items-center rounded-lg bg-[#070C1B] border border-[#1F2B4D] p-0.5">
                        {(['en', 'ro'] as AppLanguage[]).map((lng) => (
                          <button
                            key={lng}
                            type="button"
                            onClick={() => void handleLanguageChange(lng)}
                            className={`px-2.5 py-1.5 min-h-[30px] rounded-md text-[11px] font-bold uppercase cursor-pointer transition ${
                              language === lng
                                ? 'bg-blue-500 text-white'
                                : 'text-[#9AA7C7] hover:text-white'
                            }`}
                          >
                            {lng}
                          </button>
                        ))}
                      </div>
                    </div>
                    <HeaderVolumeControl
                      variant="menu"
                      muted={muted}
                      language={language}
                      onToggleMute={handleToggleMute}
                      className="md:hidden pt-1"
                    />
                  </div>
                </div>
              )}
            </div>
          </nav>

          {/* Zone 3: Language switcher, quick volume slider & profile */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden lg:flex items-center rounded-lg bg-[#0B1124] border border-[#1F2B4D] p-0.5">
              {(['en', 'ro'] as AppLanguage[]).map((lng) => (
                <button
                  key={lng}
                  type="button"
                  onClick={() => void handleLanguageChange(lng)}
                  className={`px-2 py-1 rounded-md text-[10px] font-bold uppercase cursor-pointer transition ${
                    language === lng ? 'bg-blue-500 text-white' : 'text-[#9AA7C7] hover:text-white'
                  }`}
                >
                  {lng}
                </button>
              ))}
            </div>
            <HeaderVolumeControl
              variant="inline"
              muted={muted}
              language={language}
              onToggleMute={handleToggleMute}
              className="hidden md:flex"
            />
            <button
              type="button"
              onClick={handleToggleMute}
              aria-label={muted ? navDict.unmute : navDict.mute}
              className="hidden sm:flex md:hidden h-9 w-9 rounded-xl bg-[#0B1124] border border-[#1F2B4D] hover:border-[#3B82F6] text-[#9AA7C7] hover:text-white items-center justify-center transition-colors cursor-pointer"
            >
              {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
            </button>

            {user && profile ? (
              <button
                type="button"
                onClick={() => {
                  soundFx.playClick('subtle');
                  setHubTab('profile');
                }}
                className="inline-flex items-center gap-2 px-2.5 sm:px-3 py-1.5 rounded-xl bg-[#0B1124] border border-[#1F2B4D] hover:border-[#3B82F6] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <PlayerAvatar
                  username={profile.username}
                  avatarId={profile.avatarId}
                  color={profile.avatarColor}
                  frameId={profile.equippedFrame}
                  glowId={activeAvatarGlow}
                  size="xs"
                />
                <span className="hidden sm:inline text-xs font-semibold text-white max-w-[100px] truncate">
                  {profile.username}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleSignIn()}
                disabled={!authReady}
                className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl text-xs font-semibold text-white qvizora-gradient-btn whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogIn size={14} />
                <span className="hidden sm:inline">{navDict.signIn}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-3.5 sm:px-6 py-5 sm:py-8">
        {wsState === 'reconnecting' && (
          <div className="mb-5 rounded-xl bg-amber-500/12 border border-amber-500/40 px-4 py-2.5 text-xs text-amber-200">
            {navDict.reconnecting}
          </div>
        )}

        {hubTab === 'lobby' && (
          <LobbyView
            categories={categories}
            uid={user?.uid || null}
            profile={profile}
            language={language}
            onProfileUpdated={setProfile}
            onStartSolo={(cat, opts) => createRoom('solo', cat, opts)}
            onQuickMatch={handleQuickMatch}
            quickMatching={quickMatching}
            onCreateRoom={createRoom}
            onJoinRoom={joinRoomByCode}
            onOpenQuests={() => {
              soundFx.playClick();
              setHubTab('profile');
              setTimeout(() => {
                document.getElementById('quests-checklist')?.scrollIntoView({
                  behavior: 'smooth',
                  block: 'start',
                });
              }, 80);
            }}
            onSignIn={() => void handleSignIn()}
            friendProfiles={friendProfiles}
            presenceMap={presenceMap}
            onToggleFriend={handleToggleFriend}
            totalQuestionsCount={serverStats.totalQuestions + customQuestions.length}
            activeRoomsCount={serverStats.activeRooms}
            errorBanner={errorBanner}
          />
        )}

        {hubTab === 'ranked' && (
          <RankedView
            profile={profile}
            categories={categories}
            language={language}
            onLanguageChange={(lng) => void handleLanguageChange(lng)}
            queueStatus={queueStatus}
            rankedError={rankedError}
            isSignedIn={Boolean(user)}
            onSignIn={() => void handleSignIn()}
            onJoinQueue={handleJoinRankedQueue}
            onLeaveQueue={handleLeaveRankedQueue}
            onForceStartBot={handleForceStartRankedBot}
            onClaimSeasonReward={handleClaimSeasonReward}
            onOpenLeaderboard={() => setHubTab('leaderboard')}
          />
        )}

        {hubTab === 'premium' && (
          <PremiumView
            profile={profile}
            activeTheme={activeTheme}
            language={language}
            onSelectTheme={handleSelectTheme}
            onOpenProfile={() => setHubTab('profile')}
          />
        )}

        {hubTab === 'tournaments' && (
          <TournamentView
            tournament={null}
            currentPlayerId={activePlayerId}
            categories={categories}
            getServerNow={getServerNow}
            selectedOption={selectedOption}
            rewardSummary={null}
            muted={muted}
            language={language}
            errorBanner={errorBanner}
            onToggleMute={handleToggleMute}
            onCreateTournament={createTournament}
            onJoinTournament={joinTournamentByCode}
            onStartTournament={() => undefined}
            onNextRound={() => undefined}
            onSubmitAnswer={handleSubmitTournamentAnswer}
            onLeaveTournament={leaveTournament}
          />
        )}

        {hubTab === 'packs' && (
          <CustomPacksView
            user={user}
            profile={profile}
            categories={categories}
            language={language}
            onPlayPack={handlePlayPack}
            onSignIn={() => void handleSignIn()}
          />
        )}

        {hubTab === 'shop' && (
          <ShopView
            user={user}
            profile={profile}
            language={language}
            onProfileUpdated={setProfile}
            onSignIn={() => void handleSignIn()}
          />
        )}

        {hubTab === 'leaderboard' && (
          <LeaderboardView
            currentUserProfile={profile}
            categories={categories}
            language={language}
            onProfileUpdated={setProfile}
            onRequireSignIn={() => void handleSignIn()}
            onPlayCategory={(categoryName) => createRoom('solo', categoryName)}
          />
        )}

        {hubTab === 'profile' && (
          <ProfileView
            user={user}
            profile={profile}
            language={language}
            activeTheme={activeTheme}
            onLanguageChange={(lng) => void handleLanguageChange(lng)}
            onSelectTheme={handleSelectTheme}
            onOpenRanked={() => setHubTab('ranked')}
            onProfileUpdated={setProfile}
            onSignIn={() => void handleSignIn()}
            onSignOut={() => void handleSignOut()}
            onStartMatch={() => setHubTab('lobby')}
            onPlayCategory={(categoryName) => createRoom('solo', categoryName)}
          />
        )}

        {hubTab === 'admin' && (
          <AdminPanel
            user={user}
            isAdmin={isAdmin}
            onQuestionsChanged={() => void refreshCustomQuestions()}
            onCategoriesChanged={() => void refreshCategories()}
          />
        )}
      </main>
      {directInvite && (
        <DirectInviteToast
          invite={directInvite}
          language={language}
          onAccept={handleAcceptDirectInvite}
          onDismiss={handleDismissDirectInvite}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <QvizoraApp />
    </ErrorBoundary>
  );
}
