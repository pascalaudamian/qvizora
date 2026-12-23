import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import {
  DEFAULT_CATEGORIES,
  ROUND_COUNT_OPTIONS,
  TIMER_PRESET_OPTIONS,
  getUiDict,
  translateCategoryName,
  type PublicLobbyListing,
  type RoundCount,
  type TimerPreset,
} from '@qvizora/shared';
import { useSession } from '../../src/providers/SessionProvider';
import { getApiBaseUrl } from '../../src/lib/wsClient';
import { QV_COLORS } from '../../src/theme/colors';

export default function LobbyScreen() {
  const { language, createRoom, joinRoom, errorMessage, clearError, wsState } = useSession();
  const dict = getUiDict(language);
  const isRo = language === 'ro';

  const [selectedCategory, setSelectedCategory] = useState('All Categories');
  const [questionCount, setQuestionCount] = useState<RoundCount>(10);
  const [timerPreset, setTimerPreset] = useState<TimerPreset>('standard');
  const [isPublic, setIsPublic] = useState(false);
  const [roomCode, setRoomCode] = useState('');
  const [publicLobbies, setPublicLobbies] = useState<PublicLobbyListing[]>([]);
  const [loadingLobbies, setLoadingLobbies] = useState(false);

  const loadPublicLobbies = useCallback(async () => {
    setLoadingLobbies(true);
    try {
      const res = await fetch(`${getApiBaseUrl()}/api/rooms/public`);
      if (res.ok) {
        const data = (await res.json()) as { rooms?: PublicLobbyListing[] };
        setPublicLobbies(data.rooms || []);
      }
    } catch {
      // Keep prior list on transient offline state
    } finally {
      setLoadingLobbies(false);
    }
  }, []);

  useEffect(() => {
    void loadPublicLobbies();
    const timer = setInterval(() => void loadPublicLobbies(), 8000);
    return () => clearInterval(timer);
  }, [loadPublicLobbies]);

  const handleCreate = (mode: 'solo' | 'multiplayer_classic') => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    createRoom({
      mode,
      category: selectedCategory,
      isPublic: mode === 'solo' ? false : isPublic,
      questionCount,
      timerPreset,
    });
  };

  const handleJoin = (code: string) => {
    if (code.trim().length < 4) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    joinRoom(code);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={loadingLobbies}
            onRefresh={() => void loadPublicLobbies()}
            tintColor={QV_COLORS.cyan}
          />
        }
      >
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.brand}>QVIZORA</Text>
            <Text style={styles.subtitle}>{dict.lobby.liveArena}</Text>
          </View>
          <View style={styles.connRow}>
            <View
              style={[
                styles.dot,
                { backgroundColor: wsState === 'connected' ? QV_COLORS.emerald : QV_COLORS.gold },
              ]}
            />
            <Text style={styles.connText}>
              {wsState === 'connected' ? 'LIVE' : dict.nav.reconnecting}
            </Text>
          </View>
        </View>

        {errorMessage && (
          <Pressable style={styles.errorBox} onPress={clearError}>
            <Text style={styles.errorText}>{errorMessage}</Text>
          </Pressable>
        )}

        {/* Match Preset Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{dict.lobby.heroTitle}</Text>
          <Text style={styles.cardDesc}>{dict.lobby.heroSubtitle}</Text>

          <Text style={styles.label}>{dict.lobby.roundsLabel}</Text>
          <View style={styles.segmentRow}>
            {ROUND_COUNT_OPTIONS.map((opt) => {
              const active = questionCount === opt.value;
              return (
                <Pressable
                  key={opt.value}
                  style={[styles.segmentBtn, active && styles.segmentActive]}
                  onPress={() => {
                    void Haptics.selectionAsync();
                    setQuestionCount(opt.value);
                  }}
                >
                  <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                    {opt.value}
                    {dict.lobby.questionsShort}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.label}>{dict.lobby.timerLabel}</Text>
          <View style={styles.segmentRow}>
            {TIMER_PRESET_OPTIONS.map((opt) => {
              const active = timerPreset === opt.value;
              return (
                <Pressable
                  key={opt.value}
                  style={[styles.segmentBtn, active && styles.segmentActive]}
                  onPress={() => {
                    void Haptics.selectionAsync();
                    setTimerPreset(opt.value);
                  }}
                >
                  <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                    {isRo ? opt.labelRo : opt.labelEn}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.label}>{dict.lobby.visibilityLabel}</Text>
          <View style={styles.segmentRow}>
            <Pressable
              style={[styles.segmentBtn, !isPublic && styles.segmentActive]}
              onPress={() => setIsPublic(false)}
            >
              <Text style={[styles.segmentText, !isPublic && styles.segmentTextActive]}>
                {dict.common.private}
              </Text>
            </Pressable>
            <Pressable
              style={[styles.segmentBtn, isPublic && styles.segmentActive]}
              onPress={() => setIsPublic(true)}
            >
              <Text style={[styles.segmentText, isPublic && styles.segmentTextActive]}>
                {dict.common.public}
              </Text>
            </Pressable>
          </View>

          <View style={styles.ctaRow}>
            <Pressable
              style={[styles.btn, styles.btnPrimary]}
              onPress={() => handleCreate('multiplayer_classic')}
            >
              <Text style={styles.btnPrimaryText}>
                {isPublic ? dict.lobby.createPublicRoom : dict.lobby.createRoom}
              </Text>
            </Pressable>
            <Pressable
              style={[styles.btn, styles.btnSecondary]}
              onPress={() => handleCreate('solo')}
            >
              <Text style={styles.btnSecondaryText}>{dict.lobby.soloPractice}</Text>
            </Pressable>
          </View>
        </View>

        {/* Join by Invite Code */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>{dict.lobby.joinFriend}</Text>
          <View style={styles.joinRow}>
            <TextInput
              style={styles.input}
              value={roomCode}
              onChangeText={(txt) =>
                setRoomCode(txt.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))
              }
              placeholder={dict.lobby.roomCodePlaceholder}
              placeholderTextColor={QV_COLORS.textDim}
              autoCapitalize="characters"
            />
            <Pressable
              style={[styles.btnGold, roomCode.length < 4 && styles.btnDisabled]}
              disabled={roomCode.length < 4}
              onPress={() => handleJoin(roomCode)}
            >
              <Text style={styles.btnGoldText}>{dict.common.join}</Text>
            </Pressable>
          </View>
        </View>

        {/* Open Public Lobbies Browser */}
        <View style={styles.card}>
          <View style={styles.between}>
            <Text style={styles.sectionTitle}>{dict.lobby.publicLobbiesTitle}</Text>
            {loadingLobbies && <ActivityIndicator color={QV_COLORS.cyan} size="small" />}
          </View>
          {publicLobbies.length === 0 ? (
            <Text style={styles.emptyText}>{dict.lobby.noPublicLobbies}</Text>
          ) : (
            publicLobbies.map((item) => (
              <View key={item.roomCode} style={styles.lobbyRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.lobbyHost}>
                    {item.hostName} · <Text style={{ color: QV_COLORS.cyan }}>{item.roomCode}</Text>
                  </Text>
                  <Text style={styles.lobbyMeta}>
                    {translateCategoryName(item.category, language)} · {item.questionCount}
                    {dict.lobby.questionsShort} · {item.playerCount}/{item.maxPlayers}
                  </Text>
                </View>
                <Pressable
                  style={styles.joinSmall}
                  onPress={() => handleJoin(item.roomCode)}
                >
                  <Text style={styles.joinSmallText}>{dict.common.join}</Text>
                </Pressable>
              </View>
            ))
          )}
        </View>

        {/* Categories Horizontal Selector */}
        <Text style={styles.sectionTitle}>{dict.lobby.categoriesTitle}</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.catScroll}>
          {['All Categories', ...DEFAULT_CATEGORIES.map((c) => c.name)].map((catName) => {
            const active = selectedCategory === catName;
            return (
              <Pressable
                key={catName}
                style={[styles.catChip, active && styles.catChipActive]}
                onPress={() => {
                  void Haptics.selectionAsync();
                  setSelectedCategory(catName);
                }}
              >
                <Text style={[styles.catText, active && styles.catTextActive]}>
                  {translateCategoryName(catName, language)}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: QV_COLORS.bg },
  container: { padding: 16, gap: 14, paddingBottom: 36 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brand: { color: QV_COLORS.text, fontSize: 24, fontWeight: '900', letterSpacing: 1.5 },
  subtitle: { color: QV_COLORS.cyan, fontSize: 12, fontWeight: '700' },
  connRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  connText: { color: QV_COLORS.textMuted, fontSize: 11, fontWeight: '700' },
  errorBox: {
    backgroundColor: 'rgba(244,63,94,0.16)',
    borderColor: 'rgba(244,63,94,0.45)',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  errorText: { color: '#FECDD3', fontSize: 13 },
  card: {
    backgroundColor: QV_COLORS.surface,
    borderColor: QV_COLORS.border,
    borderWidth: 1,
    borderRadius: 18,
    padding: 16,
    gap: 10,
  },
  cardTitle: { color: QV_COLORS.text, fontSize: 20, fontWeight: '800' },
  cardDesc: { color: QV_COLORS.textMuted, fontSize: 13, lineHeight: 19 },
  sectionTitle: { color: QV_COLORS.text, fontSize: 16, fontWeight: '800' },
  label: { color: QV_COLORS.textDim, fontSize: 11, fontWeight: '700', textTransform: 'uppercase' },
  segmentRow: { flexDirection: 'row', gap: 8 },
  segmentBtn: {
    flex: 1,
    backgroundColor: QV_COLORS.surfaceDark,
    borderColor: QV_COLORS.border,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  segmentActive: { backgroundColor: '#162854', borderColor: QV_COLORS.primary },
  segmentText: { color: QV_COLORS.textMuted, fontSize: 13, fontWeight: '700' },
  segmentTextActive: { color: QV_COLORS.text },
  ctaRow: { flexDirection: 'row', gap: 10, marginTop: 6 },
  btn: { flex: 1, paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
  btnPrimary: { backgroundColor: QV_COLORS.primary },
  btnPrimaryText: { color: QV_COLORS.text, fontSize: 14, fontWeight: '800' },
  btnSecondary: {
    backgroundColor: QV_COLORS.surfaceElevated,
    borderColor: QV_COLORS.borderStrong,
    borderWidth: 1,
  },
  btnSecondaryText: { color: QV_COLORS.text, fontSize: 14, fontWeight: '700' },
  joinRow: { flexDirection: 'row', gap: 10 },
  input: {
    flex: 1,
    backgroundColor: QV_COLORS.surfaceDark,
    borderColor: QV_COLORS.border,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: QV_COLORS.text,
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 2,
  },
  btnGold: {
    backgroundColor: QV_COLORS.gold,
    paddingHorizontal: 20,
    borderRadius: 12,
    justifyContent: 'center',
  },
  btnDisabled: { opacity: 0.4 },
  btnGoldText: { color: QV_COLORS.bg, fontSize: 14, fontWeight: '900' },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  emptyText: { color: QV_COLORS.textMuted, fontSize: 13, paddingVertical: 8 },
  lobbyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderTopColor: QV_COLORS.border,
    borderTopWidth: 1,
  },
  lobbyHost: { color: QV_COLORS.text, fontSize: 14, fontWeight: '700' },
  lobbyMeta: { color: QV_COLORS.textMuted, fontSize: 12, marginTop: 2 },
  joinSmall: {
    backgroundColor: QV_COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  joinSmallText: { color: QV_COLORS.text, fontSize: 12, fontWeight: '800' },
  catScroll: { flexGrow: 0 },
  catChip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: QV_COLORS.surface,
    borderColor: QV_COLORS.border,
    borderWidth: 1,
    marginRight: 8,
  },
  catChipActive: { backgroundColor: '#162854', borderColor: QV_COLORS.cyan },
  catText: { color: QV_COLORS.textMuted, fontSize: 13, fontWeight: '600' },
  catTextActive: { color: QV_COLORS.text },
});
