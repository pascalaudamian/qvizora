import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { router } from 'expo-router';
import { auth, db } from '../config/firebase';
import { QvizoraMobileWsClient, type WsConnectionState } from '../lib/wsClient';
import {
  registerForPushNotificationsAsync,
  subscribeToNotificationDeepLinks,
} from '../lib/notifications';
import type {
  AppLanguage,
  GameMode,
  PublicRoomSnapshot,
  ReactionId,
  RoomReactionEvent,
  RoundCount,
  ServerWsMessage,
  TimerPreset,
  UserPublicProfile,
} from '@qvizora/shared';

interface RankedStatus {
  searching: boolean;
  waitMs: number;
  range: number;
  queueSize: number;
  canForceStart: boolean;
  timeoutAtMs: number;
  notice?: string | null;
}

interface SessionContextValue {
  user: User | null;
  profile: UserPublicProfile | null;
  playerId: string;
  username: string;
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => Promise<void>;
  wsState: WsConnectionState;
  room: PublicRoomSnapshot | null;
  reactions: RoomReactionEvent[];
  rankedStatus: RankedStatus;
  errorMessage: string | null;
  clearError: () => void;
  pushToken: string | null;
  enablePushNotifications: () => Promise<boolean>;
  getServerNow: () => number;
  createRoom: (opts: {
    mode: GameMode;
    category: string;
    isPublic: boolean;
    questionCount: RoundCount;
    timerPreset: TimerPreset;
  }) => void;
  joinRoom: (code: string) => void;
  leaveRoom: () => void;
  toggleReady: () => void;
  startRoom: () => void;
  submitAnswer: (questionIndex: number, optionIndex: number) => void;
  sendReaction: (reactionId: ReactionId) => void;
  requestRematch: () => void;
  joinRankedQueue: () => void;
  leaveRankedQueue: () => void;
  forceStartRankedAi: () => void;
}

const SessionContext = createContext<SessionContextValue | null>(null);

const GUEST_ID_KEY = 'qvizora_mobile_guest_id';
const LANG_KEY = 'qvizora_mobile_lang';

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserPublicProfile | null>(null);
  const [guestId, setGuestId] = useState('guest_mobile');
  const [language, setLanguageState] = useState<AppLanguage>('en');
  const [wsState, setWsState] = useState<WsConnectionState>('connecting');
  const [room, setRoom] = useState<PublicRoomSnapshot | null>(null);
  const [reactions, setReactions] = useState<RoomReactionEvent[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pushToken, setPushToken] = useState<string | null>(null);
  const [rankedStatus, setRankedStatus] = useState<RankedStatus>({
    searching: false,
    waitMs: 0,
    range: 120,
    queueSize: 0,
    canForceStart: false,
    timeoutAtMs: 0,
  });

  const wsRef = useRef<QvizoraMobileWsClient | null>(null);
  const roomRef = useRef<PublicRoomSnapshot | null>(null);
  const pendingJoinCodeRef = useRef<string | null>(null);
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);
  roomRef.current = room;

  const playerId = user?.uid || guestId;
  const username = profile?.username || user?.displayName?.slice(0, 20) || 'MobilePlayer';

  const identityRef = useRef({
    playerId,
    username,
    avatarId: profile?.avatarId || 'rocket',
    avatarColor: profile?.avatarColor || '#22D3EE',
    equippedFrame: profile?.equippedFrame,
  });
  identityRef.current = {
    playerId,
    username,
    avatarId: profile?.avatarId || 'rocket',
    avatarColor: profile?.avatarColor || '#22D3EE',
    equippedFrame: profile?.equippedFrame,
  };

  // Load persisted guest ID & language
  useEffect(() => {
    void AsyncStorage.getItem(GUEST_ID_KEY).then((stored) => {
      if (stored && /^[a-zA-Z0-9_-]+$/.test(stored)) {
        setGuestId(stored);
      } else {
        const next = `mob_${Math.random().toString(36).slice(2, 10)}`;
        setGuestId(next);
        void AsyncStorage.setItem(GUEST_ID_KEY, next);
      }
    });
    void AsyncStorage.getItem(LANG_KEY).then((stored) => {
      if (stored === 'en' || stored === 'ro') setLanguageState(stored);
    });
  }, []);

  // Auth listener + load shared Firestore profile
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setProfile(null);
        return;
      }
      try {
        const snap = await getDoc(doc(db, 'users_public', nextUser.uid));
        if (snap.exists()) {
          const data = snap.data() as UserPublicProfile;
          setProfile(data);
          if (data.preferredLanguage === 'en' || data.preferredLanguage === 'ro') {
            setLanguageState(data.preferredLanguage);
          }
        }
      } catch {
        // Keep session resilient offline
      }
    });
    return unsub;
  }, []);

  // Real-time WebSocket connection (shared exact protocol with server.ts)
  useEffect(() => {
    const client = new QvizoraMobileWsClient({
      onStateChange: setWsState,
      onOpen: () => {
        const pendingCode = pendingJoinCodeRef.current;
        if (pendingCode) {
          pendingJoinCodeRef.current = null;
          client.send({
            type: 'room:join',
            roomCode: pendingCode,
            ...identityRef.current,
          });
        }
      },
      onMessage: (msg: ServerWsMessage) => {
        if (msg.type === 'room:state') {
          setErrorMessage(null);
          setRoom(msg.room);
          if (msg.room.roomCode && roomRef.current?.roomCode !== msg.room.roomCode) {
            router.push(`/room/${msg.room.roomCode}`);
          }
        } else if (msg.type === 'room:reaction') {
          setReactions((prev) => [...prev.slice(-10), msg.reaction]);
          setTimeout(() => {
            setReactions((prev) => prev.filter((item) => item.id !== msg.reaction.id));
          }, 2600);
        } else if (msg.type === 'room:left') {
          setRoom(null);
          setReactions([]);
        } else if (msg.type === 'room:error') {
          setErrorMessage(msg.message);
        } else if (msg.type === 'ranked:queue_status') {
          setRankedStatus({
            searching: msg.inQueue,
            waitMs: msg.waitMs,
            range: msg.ratingRange,
            queueSize: msg.queueSize,
            canForceStart: msg.canForceStart,
            timeoutAtMs: msg.timeoutAtMs,
            notice: null,
          });
        } else if (msg.type === 'ranked:error') {
          setRankedStatus((s) => ({ ...s, searching: false, notice: msg.message }));
          setErrorMessage(msg.message);
        } else if (msg.type === 'ranked:matched') {
          setErrorMessage(null);
          setRankedStatus((s) => ({
            ...s,
            searching: false,
            canForceStart: false,
            notice: msg.isBotFallback ? `Matched with ${msg.opponentName} (AI sparring)` : null,
          }));
          router.push(`/room/${msg.roomCode}`);
        }
      },
      onReconnect: () => {
        const active = roomRef.current;
        if (active) {
          client.send({
            type: 'room:join',
            roomCode: active.roomCode,
            ...identityRef.current,
          });
        }
      },
    });
    wsRef.current = client;
    client.connect();
    return () => client.disconnect();
  }, []);

  // Android / iOS foreground transition: immediately verify socket & resync active room
  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      const prev = appStateRef.current;
      appStateRef.current = nextState;
      if (prev.match(/inactive|background/) && nextState === 'active') {
        const client = wsRef.current;
        if (client) {
          client.ensureConnected();
          const active = roomRef.current;
          if (active && client.isOpen()) {
            client.send({
              type: 'room:join',
              roomCode: active.roomCode,
              ...identityRef.current,
            });
          }
        }
      }
    });
    return () => sub.remove();
  }, []);

  // Push notification tap -> deep link into room
  useEffect(() => {
    return subscribeToNotificationDeepLinks((roomCode) => {
      router.push(`/room/${roomCode}`);
    });
  }, []);

  const setLanguage = useCallback(async (lang: AppLanguage) => {
    setLanguageState(lang);
    await AsyncStorage.setItem(LANG_KEY, lang);
  }, []);

  const enablePushNotifications = useCallback(async (): Promise<boolean> => {
    if (!user) return false;
    const token = await registerForPushNotificationsAsync(user.uid);
    if (token) {
      setPushToken(token);
      return true;
    }
    return false;
  }, [user]);

  const createRoom = useCallback(
    (opts: {
      mode: GameMode;
      category: string;
      isPublic: boolean;
      questionCount: RoundCount;
      timerPreset: TimerPreset;
    }) => {
      setErrorMessage(null);
      wsRef.current?.send({
        type: 'room:create',
        ...identityRef.current,
        mode: opts.mode,
        category: opts.category,
        language,
        isPublic: opts.isPublic,
        questionCount: opts.questionCount,
        timerPreset: opts.timerPreset,
      });
    },
    [language]
  );

  const joinRoom = useCallback((code: string) => {
    const clean = code.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
    if (clean.length < 4) return;
    setErrorMessage(null);
    const sent = wsRef.current?.send({
      type: 'room:join',
      roomCode: clean,
      ...identityRef.current,
    });
    if (!sent) {
      // Buffer deep-link join until WebSocket finishes connecting
      pendingJoinCodeRef.current = clean;
      wsRef.current?.ensureConnected();
    }
  }, []);

  const leaveRoom = useCallback(() => {
    pendingJoinCodeRef.current = null;
    const active = roomRef.current;
    if (active) {
      wsRef.current?.send({
        type: 'room:leave',
        roomCode: active.roomCode,
        playerId: identityRef.current.playerId,
      });
    }
    setRoom(null);
    setReactions([]);
  }, []);

  const toggleReady = useCallback(() => {
    const active = roomRef.current;
    if (!active) return;
    wsRef.current?.send({
      type: 'room:toggle_ready',
      roomCode: active.roomCode,
      playerId: identityRef.current.playerId,
    });
  }, []);

  const startRoom = useCallback(() => {
    const active = roomRef.current;
    if (!active) return;
    wsRef.current?.send({
      type: 'room:start',
      roomCode: active.roomCode,
      playerId: identityRef.current.playerId,
    });
  }, []);

  const submitAnswer = useCallback((questionIndex: number, optionIndex: number) => {
    const active = roomRef.current;
    if (!active) return;
    const clientNonce = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    wsRef.current?.send({
      type: 'answer:submit',
      roomCode: active.roomCode,
      playerId: identityRef.current.playerId,
      questionIndex,
      selectedIndex: optionIndex,
      questionToken: active.currentQuestion?.questionToken,
      clientNonce,
    });
  }, []);

  const sendReaction = useCallback((reactionId: ReactionId) => {
    const active = roomRef.current;
    if (!active) return;
    wsRef.current?.send({
      type: 'room:reaction',
      roomCode: active.roomCode,
      playerId: identityRef.current.playerId,
      reactionId,
    });
  }, []);

  const requestRematch = useCallback(() => {
    const active = roomRef.current;
    if (!active) return;
    wsRef.current?.send({
      type: 'room:rematch',
      roomCode: active.roomCode,
      playerId: identityRef.current.playerId,
    });
  }, []);

  const joinRankedQueue = useCallback(() => {
    setErrorMessage(null);
    wsRef.current?.send({
      type: 'ranked:queue_join',
      ...identityRef.current,
      rating: profile?.mmr ?? 1000,
      language,
    });
  }, [profile?.mmr, language]);

  const leaveRankedQueue = useCallback(() => {
    wsRef.current?.send({
      type: 'ranked:queue_leave',
      playerId: identityRef.current.playerId,
    });
  }, []);

  const forceStartRankedAi = useCallback(() => {
    wsRef.current?.send({
      type: 'ranked:force_start',
      playerId: identityRef.current.playerId,
    });
  }, []);

  const getServerNow = useCallback(() => wsRef.current?.getServerNow() ?? Date.now(), []);
  const clearError = useCallback(() => setErrorMessage(null), []);

  const value = useMemo<SessionContextValue>(
    () => ({
      user,
      profile,
      playerId,
      username,
      language,
      setLanguage,
      wsState,
      room,
      reactions,
      rankedStatus,
      errorMessage,
      clearError,
      pushToken,
      enablePushNotifications,
      getServerNow,
      createRoom,
      joinRoom,
      leaveRoom,
      toggleReady,
      startRoom,
      submitAnswer,
      sendReaction,
      requestRematch,
      joinRankedQueue,
      leaveRankedQueue,
      forceStartRankedAi,
    }),
    [
      user,
      profile,
      playerId,
      username,
      language,
      setLanguage,
      wsState,
      room,
      reactions,
      rankedStatus,
      errorMessage,
      clearError,
      pushToken,
      enablePushNotifications,
      getServerNow,
      createRoom,
      joinRoom,
      leaveRoom,
      toggleReady,
      startRoom,
      submitAnswer,
      sendReaction,
      requestRematch,
      joinRankedQueue,
      leaveRankedQueue,
      forceStartRankedAi,
    ]
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionContextValue {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be used inside SessionProvider');
  return ctx;
}
