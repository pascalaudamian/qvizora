import React from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import {
  DEFAULT_MMR,
  LEAGUE_DIVISIONS,
  getLeagueForMmr,
  getUiDict,
} from '@qvizora/shared';
import { useSession } from '../../src/providers/SessionProvider';
import { QV_COLORS } from '../../src/theme/colors';

export default function RankedScreen() {
  const {
    profile,
    language,
    rankedStatus,
    joinRankedQueue,
    leaveRankedQueue,
    forceStartRankedAi,
  } = useSession();
  const dict = getUiDict(language);
  const mmr = Math.round(profile?.mmr ?? DEFAULT_MMR);
  const league = getLeagueForMmr(mmr);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>{dict.ranked.title}</Text>
        <Text style={styles.subtitle}>{dict.ranked.subtitle}</Text>

        <View style={[styles.heroCard, { borderColor: league.color }]}>
          <Text style={[styles.leagueName, { color: league.color }]}>{league.name}</Text>
          <Text style={styles.mmr}>{mmr} MMR</Text>
          <Text style={styles.record}>
            {profile?.rankedWins || 0}W · {profile?.rankedLosses || 0}L · {dict.ranked.peakRating}:{' '}
            {Math.round(profile?.peakMmr ?? mmr)}
          </Text>

          {rankedStatus.searching ? (
            <View style={styles.queueBox}>
              <ActivityIndicator color={QV_COLORS.cyan} />
              <Text style={styles.queueText}>
                {dict.ranked.searching} (±{rankedStatus.range})
              </Text>
              <Text style={styles.queueMeta}>
                {Math.round(rankedStatus.waitMs / 1000)}s · {rankedStatus.queueSize} {dict.ranked.inQueue}
              </Text>
              <Pressable
                style={[styles.btnAi, !rankedStatus.canForceStart && { opacity: 0.45 }]}
                disabled={!rankedStatus.canForceStart}
                onPress={() => {
                  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  forceStartRankedAi();
                }}
              >
                <Text style={styles.btnAiText}>
                  {rankedStatus.canForceStart
                    ? dict.ranked.forceStartAi
                    : `${dict.ranked.forceStartAi} (${Math.max(1, Math.ceil((6000 - rankedStatus.waitMs) / 1000))}s)`}
                </Text>
              </Pressable>
              <Pressable style={styles.btnCancel} onPress={leaveRankedQueue}>
                <Text style={styles.btnCancelText}>{dict.ranked.cancelQueue}</Text>
              </Pressable>
            </View>
          ) : (
            <Pressable
              style={styles.btnFind}
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
                joinRankedQueue();
              }}
            >
              <Text style={styles.btnFindText}>{dict.ranked.findMatch}</Text>
            </Pressable>
          )}
          <Text style={styles.note}>{dict.ranked.noLifelinesNote}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>{dict.ranked.divisionLadder}</Text>
          {LEAGUE_DIVISIONS.map((div) => (
            <View key={div.id} style={styles.divRow}>
              <Text style={[styles.divName, { color: div.color }]}>{div.name}</Text>
              <Text style={styles.divRange}>
                {div.minMmr} – {div.maxMmr === null ? '∞' : div.maxMmr} MMR
              </Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: QV_COLORS.bg },
  container: { padding: 16, gap: 14, paddingBottom: 32 },
  title: { color: QV_COLORS.text, fontSize: 26, fontWeight: '900' },
  subtitle: { color: QV_COLORS.textMuted, fontSize: 13 },
  heroCard: {
    backgroundColor: QV_COLORS.surface,
    borderWidth: 1.5,
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    gap: 8,
  },
  leagueName: { fontSize: 14, fontWeight: '900', textTransform: 'uppercase', letterSpacing: 2 },
  mmr: { color: QV_COLORS.text, fontSize: 42, fontWeight: '900' },
  record: { color: QV_COLORS.textMuted, fontSize: 13, marginBottom: 8 },
  queueBox: { width: '100%', alignItems: 'center', gap: 10, paddingTop: 6 },
  queueText: { color: QV_COLORS.cyan, fontSize: 14, fontWeight: '700', textAlign: 'center' },
  queueMeta: { color: QV_COLORS.textDim, fontSize: 12 },
  btnFind: {
    width: '100%',
    backgroundColor: QV_COLORS.primary,
    paddingVertical: 15,
    borderRadius: 14,
    alignItems: 'center',
  },
  btnFindText: { color: QV_COLORS.text, fontSize: 16, fontWeight: '900' },
  btnAi: {
    width: '100%',
    backgroundColor: QV_COLORS.gold,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  btnAiText: { color: QV_COLORS.bg, fontSize: 13, fontWeight: '900' },
  btnCancel: {
    width: '100%',
    borderColor: QV_COLORS.borderStrong,
    borderWidth: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  btnCancelText: { color: QV_COLORS.textMuted, fontSize: 13, fontWeight: '700' },
  note: { color: QV_COLORS.textDim, fontSize: 11, textAlign: 'center', marginTop: 6 },
  card: {
    backgroundColor: QV_COLORS.surface,
    borderColor: QV_COLORS.border,
    borderWidth: 1,
    borderRadius: 18,
    padding: 16,
    gap: 10,
  },
  sectionTitle: { color: QV_COLORS.text, fontSize: 16, fontWeight: '800' },
  divRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderTopColor: QV_COLORS.border,
    borderTopWidth: 1,
  },
  divName: { fontSize: 14, fontWeight: '800' },
  divRange: { color: QV_COLORS.textMuted, fontSize: 13, fontWeight: '600' },
});
