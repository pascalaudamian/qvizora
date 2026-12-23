import React, { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import {
  QUICK_REACTIONS,
  QUICK_REACTION_MAP,
  buildUniversalRoomLink,
  getUiDict,
  translateCategoryName,
} from '@qvizora/shared';
import { useSession } from '../../src/providers/SessionProvider';
import { getApiBaseUrl } from '../../src/lib/wsClient';
import { QV_COLORS } from '../../src/theme/colors';

const LETTERS = ['A', 'B', 'C', 'D'] as const;

/**
 * Deep-linkable native Waiting Room, Live Synchronized Arena & Results Podium.
 * Triggered directly by:
 *   - qvizora://room/AB12CD
 *   - https://<host>/room/AB12CD (iOS Universal Link / Android App Link)
 *   - Expo Push Notification tap
 */
export default function RoomScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const {
    room,
    playerId,
    language,
    reactions,
    errorMessage,
    clearError,
    getServerNow,
    joinRoom,
    leaveRoom,
    toggleReady,
    startRoom,
    submitAnswer,
    sendReaction,
    requestRematch,
  } = useSession();

  const dict = getUiDict(language);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [countdownLeft, setCountdownLeft] = useState(3);

  // Auto-join when opened via deep link / push notification
  useEffect(() => {
    const clean = String(code || '').toUpperCase();
    if (clean.length >= 4 && room?.roomCode !== clean) {
      joinRoom(clean);
    }
  }, [code, room?.roomCode, joinRoom]);

  useEffect(() => {
    setSelectedIdx(null);
  }, [room?.currentQuestionIndex, room?.roomCode]);

  // Synchronized server-offset timer loop for both countdown and question phases
  useEffect(() => {
    if (!room) return;
    if (room.status === 'countdown' && room.countdownEndsAt) {
      const tick = () => {
        setCountdownLeft(Math.max(1, Math.ceil((room.countdownEndsAt! - getServerNow()) / 1000)));
      };
      tick();
      const id = setInterval(tick, 100);
      return () => clearInterval(id);
    }
    if (room.status === 'question' && room.questionEndsAt) {
      const tick = () => {
        setSecondsLeft(Math.max(0, Math.ceil((room.questionEndsAt! - getServerNow()) / 1000)));
      };
      tick();
      const id = setInterval(tick, 100);
      return () => clearInterval(id);
    }
  }, [room, getServerNow]);

  // Haptic confirmation on question reveal
  useEffect(() => {
    if (room?.status === 'reveal' && room.reveal) {
      const myRes = room.reveal.playerResults[playerId];
      if (myRes?.isCorrect) {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }
    }
  }, [room?.status, room?.currentQuestionIndex, room?.reveal, playerId]);

  const handleExit = () => {
    clearError();
    leaveRoom();
    router.replace('/(tabs)');
  };

  const handleShareInvite = async () => {
    if (!room) return;
    const link = buildUniversalRoomLink(room.roomCode, getApiBaseUrl());
    await Share.share({
      message: `Join my QVIZORA match (Code: ${room.roomCode}): ${link}`,
      url: link,
    });
  };

  const me = room?.players.find((p) => p.playerId === playerId);
  const isHost = Boolean(me?.isHost);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.container}>
        {/* Top bar */}
        <View style={styles.topBar}>
          <Text style={styles.roomBadge}>{room?.roomCode || String(code || '').toUpperCase()}</Text>
          <Pressable style={styles.exitBtn} onPress={handleExit}>
            <Text style={styles.exitText}>{dict.arena.exitMatch}</Text>
          </Pressable>
        </View>

        {/* Surface room errors (room not found, full, already in progress) */}
        {errorMessage && (
          <View style={styles.errorCard}>
            <Text style={styles.errorText}>{errorMessage}</Text>
            <Pressable style={styles.btnOutline} onPress={handleExit}>
              <Text style={styles.btnOutlineText}>{dict.podium.backToLobby}</Text>
            </Pressable>
          </View>
        )}

        {/* Floating Reaction Feed */}
        {reactions.length > 0 && (
          <View style={styles.reactionStream}>
            {reactions.slice(-4).map((item) => (
              <Text key={item.id} style={styles.reactionBubble}>
                {QUICK_REACTION_MAP[item.reactionId]?.emoji} {item.username}
              </Text>
            ))}
          </View>
        )}

        {/* Waiting Room */}
        {(!room || room.status === 'waiting') && !errorMessage && (
          <View style={styles.card}>
            <Text style={styles.heading}>
              {room?.isPublic ? dict.waiting.publicRoom : dict.waiting.privateRoom}
            </Text>
            <Text style={styles.meta}>
              {room ? `${translateCategoryName(room.category, language)} · ${room.questionCount ?? 10}${dict.lobby.questionsShort}` : dict.common.loading}
            </Text>
            <View style={styles.playerList}>
              {room?.players.map((p) => (
                <View key={p.playerId} style={styles.playerRow}>
                  <Text style={styles.playerName}>
                    {p.username} {p.isHost ? `(${dict.common.host})` : ''}
                    {!p.connected ? ' · offline' : ''}
                  </Text>
                  <Text style={[styles.playerReady, p.isReady && { color: QV_COLORS.emerald }]}>
                    {p.isReady ? dict.common.ready : dict.common.waiting}
                  </Text>
                </View>
              ))}
            </View>
            {room && (
              <Pressable style={styles.btnOutline} onPress={() => void handleShareInvite()}>
                <Text style={styles.btnOutlineText}>{dict.waiting.copyLink}</Text>
              </Pressable>
            )}
            {room && isHost && (
              <Pressable
                style={styles.btnPrimary}
                onPress={() => {
                  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
                  startRoom();
                }}
              >
                <Text style={styles.btnPrimaryText}>{dict.waiting.startMatch}</Text>
              </Pressable>
            )}
            {room && !isHost && (
              <Pressable style={styles.btnPrimary} onPress={toggleReady}>
                <Text style={styles.btnPrimaryText}>
                  {me?.isReady ? dict.waiting.unready : dict.waiting.readyUp}
                </Text>
              </Pressable>
            )}
          </View>
        )}

        {/* Countdown */}
        {room?.status === 'countdown' && (
          <View style={[styles.card, { alignItems: 'center', paddingVertical: 48 }]}>
            <Text style={styles.heading}>{dict.arena.countdownTitle}</Text>
            <Text style={styles.countdown}>{countdownLeft}</Text>
          </View>
        )}

        {/* Live Question & Reveal Arena */}
        {room && (room.status === 'question' || room.status === 'reveal') && room.currentQuestion && (
          <View style={styles.arenaWrap}>
            <View style={styles.arenaMeta}>
              <Text style={styles.meta}>
                {dict.arena.questionProgress} {room.currentQuestionIndex + 1}/{room.totalQuestions}
              </Text>
              <Text style={[styles.timer, secondsLeft <= 4 && { color: QV_COLORS.rose }]}>
                {room.status === 'question' ? `${secondsLeft}s` : dict.arena.answerLocked}
              </Text>
            </View>
            <View style={styles.card}>
              <Text style={styles.questionText}>{room.currentQuestion.text}</Text>
            </View>
            <View style={styles.optionsGrid}>
              {room.currentQuestion.options.map((opt, idx) => {
                const isSelected = selectedIdx === idx;
                const isCorrect = room.status === 'reveal' && room.reveal?.correctIndex === idx;
                const isWrong = room.status === 'reveal' && isSelected && !isCorrect;
                const locked = room.status !== 'question' || selectedIdx !== null || Boolean(me?.hasAnsweredCurrent);
                return (
                  <Pressable
                    key={idx}
                    disabled={locked}
                    onPress={() => {
                      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                      setSelectedIdx(idx);
                      submitAnswer(room.currentQuestionIndex, idx);
                    }}
                    style={[
                      styles.optionBtn,
                      isSelected && styles.optionSelected,
                      isCorrect && styles.optionCorrect,
                      isWrong && styles.optionWrong,
                    ]}
                  >
                    <Text style={styles.optionLetter}>{LETTERS[idx]}</Text>
                    <Text style={styles.optionText}>{opt}</Text>
                  </Pressable>
                );
              })}
            </View>
            {room.status === 'reveal' && room.reveal && (
              <View style={styles.card}>
                <Text style={styles.revealTitle}>
                  {room.reveal.playerResults[playerId]?.isCorrect
                    ? `${dict.arena.correct} (+${room.reveal.playerResults[playerId].pointsAwarded})`
                    : dict.arena.notQuite}
                </Text>
                {Boolean(room.reveal.explanation) && (
                  <Text style={styles.meta}>{room.reveal.explanation}</Text>
                )}
                {room.standings.slice(0, 3).map((s) => (
                  <View key={s.playerId} style={styles.playerRow}>
                    <Text style={styles.playerName}>#{s.rank} {s.username}</Text>
                    <Text style={{ color: QV_COLORS.cyan, fontWeight: '800' }}>
                      {s.score.toLocaleString()} {dict.common.pts}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        {/* Results Podium */}
        {room?.status === 'finished' && (
          <View style={styles.card}>
            <Text style={styles.heading}>{dict.podium.matchComplete}</Text>
            {room.isBotMatch && (
              <Text style={styles.meta}>
                {language === 'ro' ? 'Meci de antrenament AI (0.45× Elo)' : 'AI Sparring Match (0.45× Elo)'}
              </Text>
            )}
            {room.standings.map((s) => (
              <View key={s.playerId} style={styles.playerRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.playerName}>
                    #{s.rank} {s.username} {s.isBot ? '(AI)' : ''}
                  </Text>
                  {typeof s.ratingDelta === 'number' && room.isRanked && (
                    <Text
                      style={{
                        color: s.ratingDelta >= 0 ? QV_COLORS.emerald : QV_COLORS.rose,
                        fontSize: 12,
                        fontWeight: '700',
                      }}
                    >
                      {s.ratingDelta >= 0 ? `+${s.ratingDelta}` : s.ratingDelta} MMR
                    </Text>
                  )}
                </View>
                <Text style={{ color: QV_COLORS.gold, fontWeight: '900' }}>
                  {s.score.toLocaleString()} {dict.common.pts}
                </Text>
              </View>
            ))}
            <Pressable
              style={styles.btnPrimary}
              onPress={() => {
                void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                requestRematch();
              }}
            >
              <Text style={styles.btnPrimaryText}>{dict.podium.instantRematch}</Text>
            </Pressable>
            <Pressable style={styles.btnOutline} onPress={handleExit}>
              <Text style={styles.btnOutlineText}>{dict.podium.backToLobby}</Text>
            </Pressable>
          </View>
        )}

        {/* Quick Emoji Reactions Bar */}
        {room && room.mode !== 'solo' && (
          <View style={styles.reactionsBar}>
            {QUICK_REACTIONS.map((item) => (
              <Pressable
                key={item.id}
                style={styles.reactionKey}
                onPress={() => {
                  void Haptics.selectionAsync();
                  sendReaction(item.id);
                }}
              >
                <Text style={styles.reactionEmoji}>{item.emoji}</Text>
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: QV_COLORS.bg },
  container: { padding: 16, gap: 12, paddingBottom: 36 },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  roomBadge: { color: QV_COLORS.cyan, fontSize: 18, fontWeight: '900', letterSpacing: 2 },
  exitBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, borderColor: QV_COLORS.border, borderWidth: 1 },
  exitText: { color: QV_COLORS.textMuted, fontSize: 12, fontWeight: '700' },
  errorCard: {
    backgroundColor: 'rgba(244,63,94,0.14)',
    borderColor: 'rgba(244,63,94,0.45)',
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    gap: 12,
  },
  errorText: { color: '#FECDD3', fontSize: 14, fontWeight: '700' },
  reactionStream: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  reactionBubble: {
    color: QV_COLORS.text,
    backgroundColor: QV_COLORS.surfaceElevated,
    borderColor: QV_COLORS.borderStrong,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 14,
    fontSize: 12,
    fontWeight: '700',
  },
  card: {
    backgroundColor: QV_COLORS.surface,
    borderColor: QV_COLORS.border,
    borderWidth: 1,
    borderRadius: 18,
    padding: 16,
    gap: 12,
  },
  heading: { color: QV_COLORS.text, fontSize: 22, fontWeight: '900' },
  meta: { color: QV_COLORS.textMuted, fontSize: 13 },
  playerList: { gap: 6 },
  playerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderTopColor: QV_COLORS.border,
    borderTopWidth: 1,
  },
  playerName: { color: QV_COLORS.text, fontSize: 15, fontWeight: '700' },
  playerReady: { color: QV_COLORS.textDim, fontSize: 13, fontWeight: '700' },
  btnPrimary: { backgroundColor: QV_COLORS.primary, paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
  btnPrimaryText: { color: QV_COLORS.text, fontSize: 15, fontWeight: '900' },
  btnOutline: {
    borderColor: QV_COLORS.borderStrong,
    borderWidth: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  btnOutlineText: { color: QV_COLORS.cyan, fontSize: 13, fontWeight: '800' },
  countdown: { color: QV_COLORS.gold, fontSize: 78, fontWeight: '900' },
  arenaWrap: { gap: 12 },
  arenaMeta: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  timer: { color: QV_COLORS.cyan, fontSize: 18, fontWeight: '900' },
  questionText: { color: QV_COLORS.text, fontSize: 20, fontWeight: '800', lineHeight: 28 },
  optionsGrid: { gap: 10 },
  optionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: QV_COLORS.surface,
    borderColor: QV_COLORS.borderStrong,
    borderWidth: 1,
    borderRadius: 14,
    padding: 15,
  },
  optionSelected: { borderColor: QV_COLORS.primary, backgroundColor: '#13224A' },
  optionCorrect: { borderColor: QV_COLORS.emerald, backgroundColor: 'rgba(16,185,129,0.2)' },
  optionWrong: { borderColor: QV_COLORS.rose, backgroundColor: 'rgba(244,63,94,0.2)' },
  optionLetter: { color: QV_COLORS.cyan, fontSize: 15, fontWeight: '900', width: 22 },
  optionText: { color: QV_COLORS.text, fontSize: 15, fontWeight: '600', flex: 1 },
  revealTitle: { color: QV_COLORS.gold, fontSize: 16, fontWeight: '900' },
  reactionsBar: { flexDirection: 'row', justifyContent: 'space-between', gap: 6, marginTop: 6 },
  reactionKey: {
    flex: 1,
    backgroundColor: QV_COLORS.surface,
    borderColor: QV_COLORS.border,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  reactionEmoji: { fontSize: 16, fontWeight: '800', color: QV_COLORS.text },
});
