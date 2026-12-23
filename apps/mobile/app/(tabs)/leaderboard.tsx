import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { collection, getDocs, limit, orderBy, query, where } from 'firebase/firestore';
import {
  DEFAULT_MMR,
  LEAGUE_DIVISIONS,
  getLeagueForMmr,
  getUiDict,
  type LeagueId,
  type UserPublicProfile,
} from '@qvizora/shared';
import { db } from '../../src/config/firebase';
import { useSession } from '../../src/providers/SessionProvider';
import { QV_COLORS } from '../../src/theme/colors';

export default function LeaderboardScreen() {
  const { language, profile } = useSession();
  const dict = getUiDict(language);
  const [rows, setRows] = useState<UserPublicProfile[]>([]);
  const [division, setDivision] = useState<'all' | LeagueId>('all');
  const [loading, setLoading] = useState(true);

  const loadBoard = useCallback(async () => {
    setLoading(true);
    try {
      const q = query(
        collection(db, 'users_public'),
        where('isBanned', '==', false),
        orderBy('mmr', 'desc'),
        limit(100)
      );
      const snap = await getDocs(q);
      setRows(snap.docs.map((d) => d.data() as UserPublicProfile));
    } catch {
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBoard();
  }, [loadBoard]);

  const filtered =
    division === 'all'
      ? rows
      : rows.filter((p) => getLeagueForMmr(p.mmr ?? DEFAULT_MMR).id === division);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>{dict.leaderboard.title}</Text>
        <Text style={styles.subtitle}>{dict.leaderboard.subtitle}</Text>
      </View>

      <View style={styles.filterRow}>
        <Pressable
          style={[styles.chip, division === 'all' && styles.chipActive]}
          onPress={() => setDivision('all')}
        >
          <Text style={[styles.chipText, division === 'all' && styles.chipTextActive]}>
            {dict.common.all}
          </Text>
        </Pressable>
        {LEAGUE_DIVISIONS.map((div) => (
          <Pressable
            key={div.id}
            style={[styles.chip, division === div.id && { borderColor: div.color, backgroundColor: div.bgTint }]}
            onPress={() => setDivision(div.id)}
          >
            <Text style={[styles.chipText, division === div.id && { color: div.color }]}>
              {div.name}
            </Text>
          </Pressable>
        ))}
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={QV_COLORS.cyan} size="large" />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.uid}
          onRefresh={() => void loadBoard()}
          refreshing={loading}
          contentContainerStyle={styles.list}
          ListEmptyComponent={<Text style={styles.empty}>{dict.leaderboard.noEntries}</Text>}
          renderItem={({ item, index }) => {
            const league = getLeagueForMmr(item.mmr ?? DEFAULT_MMR);
            const isMe = profile?.uid === item.uid;
            return (
              <View style={[styles.row, isMe && styles.rowMe]}>
                <Text style={[styles.rank, index === 0 && { color: QV_COLORS.gold }]}>
                  #{index + 1}
                </Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>
                    {item.username} {isMe ? `(${dict.common.you})` : ''}
                  </Text>
                  <Text style={[styles.meta, { color: league.color }]}>
                    {league.name} · Lv {item.level}
                  </Text>
                </View>
                <Text style={styles.score}>{Math.round(item.mmr ?? DEFAULT_MMR)}</Text>
              </View>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: QV_COLORS.bg },
  header: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 8 },
  title: { color: QV_COLORS.text, fontSize: 24, fontWeight: '900' },
  subtitle: { color: QV_COLORS.textMuted, fontSize: 12, marginTop: 2 },
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingHorizontal: 16, paddingBottom: 10 },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: QV_COLORS.surface,
    borderColor: QV_COLORS.border,
    borderWidth: 1,
  },
  chipActive: { backgroundColor: '#162854', borderColor: QV_COLORS.cyan },
  chipText: { color: QV_COLORS.textMuted, fontSize: 11, fontWeight: '700' },
  chipTextActive: { color: QV_COLORS.text },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  list: { padding: 16, gap: 8 },
  empty: { color: QV_COLORS.textMuted, textAlign: 'center', padding: 24 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: QV_COLORS.surface,
    borderColor: QV_COLORS.border,
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    gap: 12,
  },
  rowMe: { borderColor: QV_COLORS.cyan, backgroundColor: '#101D3D' },
  rank: { color: QV_COLORS.textDim, fontSize: 15, fontWeight: '900', width: 36 },
  name: { color: QV_COLORS.text, fontSize: 15, fontWeight: '700' },
  meta: { fontSize: 11, fontWeight: '600', marginTop: 2 },
  score: { color: QV_COLORS.gold, fontSize: 16, fontWeight: '900' },
});
