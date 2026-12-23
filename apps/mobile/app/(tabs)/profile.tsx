import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { signOut } from 'firebase/auth';
import * as Haptics from 'expo-haptics';
import { DEFAULT_MMR, getLeagueForMmr, getUiDict } from '@qvizora/shared';
import { auth } from '../../src/config/firebase';
import { useSession } from '../../src/providers/SessionProvider';
import { QV_COLORS } from '../../src/theme/colors';

export default function ProfileScreen() {
  const {
    user,
    profile,
    username,
    language,
    setLanguage,
    pushToken,
    enablePushNotifications,
  } = useSession();
  const dict = getUiDict(language);
  const [notifMsg, setNotifMsg] = useState<string | null>(null);
  const mmr = Math.round(profile?.mmr ?? DEFAULT_MMR);
  const league = getLeagueForMmr(mmr);

  const handleEnablePush = async () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (!user) {
      setNotifMsg(dict.profile.signInRequired);
      return;
    }
    const ok = await enablePushNotifications();
    setNotifMsg(
      ok
        ? language === 'ro'
          ? 'Notificările push sunt active pe acest dispozitiv.'
          : 'Push notifications enabled for this device.'
        : language === 'ro'
        ? 'Testează pe un dispozitiv fizic și permite notificările.'
        : 'Enable notifications on a physical Android/iOS device.'
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>{dict.profile.title}</Text>

        <View style={styles.card}>
          <Text style={styles.username}>{username}</Text>
          <Text style={[styles.league, { color: league.color }]}>
            {league.name} · {mmr} MMR
          </Text>
          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statVal}>{profile?.level ?? 1}</Text>
              <Text style={styles.statLbl}>{dict.profile.level}</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={[styles.statVal, { color: QV_COLORS.gold }]}>
                {profile?.qCoins ?? 0}
              </Text>
              <Text style={styles.statLbl}>{dict.profile.qCoins}</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statVal}>{profile?.victories ?? 0}</Text>
              <Text style={styles.statLbl}>{dict.profile.victories}</Text>
            </View>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>{dict.profile.languageTitle}</Text>
          <Text style={styles.desc}>{dict.profile.languageDesc}</Text>
          <View style={styles.row}>
            {(['en', 'ro'] as const).map((lang) => (
              <Pressable
                key={lang}
                style={[styles.langBtn, language === lang && styles.langBtnActive]}
                onPress={() => void setLanguage(lang)}
              >
                <Text style={[styles.langText, language === lang && styles.langTextActive]}>
                  {lang === 'en' ? 'English (EN)' : 'Română (RO)'}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            {language === 'ro' ? 'Notificări Push Native' : 'Native Push Notifications'}
          </Text>
          <Text style={styles.desc}>
            {language === 'ro'
              ? 'Primește invitații live la camere, revanșe și alerte de sezon.'
              : 'Receive live room invites, instant rematches, and season alerts.'}
          </Text>
          <Pressable style={styles.pushBtn} onPress={() => void handleEnablePush()}>
            <Text style={styles.pushBtnText}>
              {pushToken
                ? language === 'ro'
                  ? 'Notificări Active'
                  : 'Notifications Enabled'
                : language === 'ro'
                ? 'Activează Notificările'
                : 'Enable Notifications'}
            </Text>
          </Pressable>
          {notifMsg && <Text style={styles.notifMsg}>{notifMsg}</Text>}
        </View>

        {user && (
          <Pressable style={styles.signOutBtn} onPress={() => void signOut(auth)}>
            <Text style={styles.signOutText}>{dict.nav.signOut}</Text>
          </Pressable>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: QV_COLORS.bg },
  container: { padding: 16, gap: 14, paddingBottom: 32 },
  title: { color: QV_COLORS.text, fontSize: 26, fontWeight: '900' },
  card: {
    backgroundColor: QV_COLORS.surface,
    borderColor: QV_COLORS.border,
    borderWidth: 1,
    borderRadius: 18,
    padding: 16,
    gap: 10,
  },
  username: { color: QV_COLORS.text, fontSize: 22, fontWeight: '900' },
  league: { fontSize: 13, fontWeight: '800' },
  statsRow: { flexDirection: 'row', gap: 10, marginTop: 6 },
  statBox: {
    flex: 1,
    backgroundColor: QV_COLORS.surfaceDark,
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
  },
  statVal: { color: QV_COLORS.text, fontSize: 20, fontWeight: '900' },
  statLbl: { color: QV_COLORS.textDim, fontSize: 11, fontWeight: '700', marginTop: 2 },
  sectionTitle: { color: QV_COLORS.text, fontSize: 16, fontWeight: '800' },
  desc: { color: QV_COLORS.textMuted, fontSize: 12 },
  row: { flexDirection: 'row', gap: 10 },
  langBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: QV_COLORS.surfaceDark,
    borderColor: QV_COLORS.border,
    borderWidth: 1,
    alignItems: 'center',
  },
  langBtnActive: { backgroundColor: '#162854', borderColor: QV_COLORS.cyan },
  langText: { color: QV_COLORS.textMuted, fontSize: 13, fontWeight: '700' },
  langTextActive: { color: QV_COLORS.text },
  pushBtn: {
    backgroundColor: QV_COLORS.primary,
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
  },
  pushBtnText: { color: QV_COLORS.text, fontSize: 14, fontWeight: '800' },
  notifMsg: { color: QV_COLORS.cyan, fontSize: 12 },
  signOutBtn: {
    borderColor: 'rgba(244,63,94,0.45)',
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  signOutText: { color: '#FDA4AF', fontSize: 14, fontWeight: '800' },
});
