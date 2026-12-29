import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  ACHIEVEMENT_CHECKLIST,
  AVATAR_FRAMES,
  AVATAR_OPTIONS,
  BOOTSTRAP_ADMIN_EMAIL,
  CATEGORY_MASTERY_FRAMES,
  CATEGORY_MASTERY_TARGET,
  DAILY_QUESTS,
  DEFAULT_CATEGORIES,
  LIFELINE_ITEMS,
  SHOP_BADGES,
  TOURNAMENT_REWARDS,
  calculateLevelFromXp,
  getAchievementChecklistProgress,
  getDailyCheckInStatus,
  getDailyQuestProgress,
  getDailySpinStatus,
  getDailyStreakMultiplier,
  getEffectiveDailyQuestState,
  getMasteryFrameForCategory,
  normalizeQuestionText,
  toCategoryKey,
  type LifelineId,
  type SpinPrizeDef,
} from '../shared/constants';
import { SEED_QUESTIONS } from '../shared/questionsSeed';
import {
  DEFAULT_MMR,
  getCurrentSeasonKey,
  getLeagueForMmr,
} from '../shared/competitive';
import type {
  AppLanguage,
  AvatarGlowId,
  DifficultyLevel,
  LeagueId,
  MatchHistoryRecord,
  ModerationReport,
  PremiumThemeId,
  PremiumTier,
  PublicRoomSnapshot,
  PublicTournamentSnapshot,
  StatBucket,
  TriviaCategoryMeta,
  TriviaPack,
  VictoryEmoteId,
  TriviaQuestion,
  UserPublicProfile,
} from '../shared/types';

export function sanitizeUsername(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_\- ]/g, '').trim();
  if (cleaned.length < 2) return 'Player';
  return cleaned.slice(0, 24);
}

export function checkIsAdminUser(user: User | null): boolean {
  if (!user) return false;
  return Boolean(
    user.emailVerified &&
      user.email &&
      user.email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase()
  );
}

export async function verifyAdminAccess(user: User | null): Promise<boolean> {
  if (!user) return false;
  if (checkIsAdminUser(user)) return true;
  const path = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

const pendingProfileEnsures = new Map<string, Promise<UserPublicProfile>>();

function hydrateUserPublicProfile(existingPub: UserPublicProfile): UserPublicProfile {
  return {
    ...existingPub,
    qCoins: existingPub.qCoins ?? 0,
    checkInStreak: existingPub.checkInStreak ?? 0,
    longestCheckInStreak: existingPub.longestCheckInStreak ?? 0,
    lastCheckInDate: existingPub.lastCheckInDate ?? '',
    totalCheckIns: existingPub.totalCheckIns ?? 0,
    lastSpinDate: existingPub.lastSpinDate ?? '',
    totalSpins: existingPub.totalSpins ?? 0,
    ownedFrames: existingPub.ownedFrames ?? [],
    equippedFrame: existingPub.equippedFrame ?? 'none',
    avatarGlow: existingPub.avatarGlow ?? 'none',
    victoryEmote: existingPub.victoryEmote ?? 'crown',
    lifelines: existingPub.lifelines ?? { fiftyFifty: 0, extraTime: 0 },
    tournamentWins: existingPub.tournamentWins ?? 0,
    tournamentsPlayed: existingPub.tournamentsPlayed ?? 0,
    dailyQuestState: getEffectiveDailyQuestState(existingPub.dailyQuestState),
    claimedAchievements: existingPub.claimedAchievements ?? [],
    categoryStats: existingPub.categoryStats ?? {},
    categoryWins: existingPub.categoryWins ?? {},
    difficultyStats: existingPub.difficultyStats ?? {},
    comboStats: existingPub.comboStats ?? {},
    mmr: existingPub.mmr ?? DEFAULT_MMR,
    peakMmr: existingPub.peakMmr ?? existingPub.mmr ?? DEFAULT_MMR,
    league: existingPub.league ?? getLeagueForMmr(existingPub.mmr ?? DEFAULT_MMR).id,
    seasonKey: existingPub.seasonKey ?? getCurrentSeasonKey(),
    rankedWins: existingPub.rankedWins ?? 0,
    rankedLosses: existingPub.rankedLosses ?? 0,
    rankedMatches: existingPub.rankedMatches ?? 0,
    lastSeasonClaimed: existingPub.lastSeasonClaimed ?? '',
    seasonChampionSeasons: existingPub.seasonChampionSeasons ?? [],
    preferredLanguage: existingPub.preferredLanguage ?? 'en',
    premiumTier: existingPub.premiumTier ?? 'free',
    premiumTheme: existingPub.premiumTheme ?? 'default',
    suspicionCount: existingPub.suspicionCount ?? 0,
  };
}

export async function ensureUserProfile(user: User): Promise<UserPublicProfile> {
  const inflight = pendingProfileEnsures.get(user.uid);
  if (inflight) return inflight;

  const task = ensureUserProfileInternal(user).finally(() => {
    pendingProfileEnsures.delete(user.uid);
  });
  pendingProfileEnsures.set(user.uid, task);
  return task;
}

async function ensureUserProfileInternal(user: User): Promise<UserPublicProfile> {
  const pubRef = doc(db, 'users_public', user.uid);
  const privRef = doc(db, 'users_private', user.uid);

  let existingPub: UserPublicProfile | null = null;
  try {
    const snap = await getDoc(pubRef);
    if (snap.exists()) {
      existingPub = snap.data() as UserPublicProfile;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users_public/${user.uid}`);
  }

  if (existingPub) {
    // Ensure private record exists without failing existing profile reads
    try {
      const privSnap = await getDoc(privRef);
      if (!privSnap.exists()) {
        await setDoc(privRef, {
          uid: user.uid,
          email: (user.email || 'unknown@qvizora.app').slice(0, 254),
          role: 'player',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch {
      // Ignore secondary private check failure
    }
    return hydrateUserPublicProfile(existingPub);
  }

  const preset = AVATAR_OPTIONS[user.uid.charCodeAt(0) % AVATAR_OPTIONS.length];
  const baseName = sanitizeUsername(user.displayName || user.email?.split('@')[0] || 'Player');

  const newPublic: UserPublicProfile = {
    uid: user.uid,
    username: baseName,
    avatarId: preset.id,
    avatarColor: preset.color,
    totalPoints: 0,
    weeklyPoints: 0,
    monthlyPoints: 0,
    victories: 0,
    gamesPlayed: 0,
    correctAnswers: 0,
    totalQuestions: 0,
    avgResponseMs: 0,
    xp: 0,
    level: 1,
    bestStreak: 0,
    badges: [],
    friends: [],
    qCoins: 0,
    checkInStreak: 0,
    longestCheckInStreak: 0,
    lastCheckInDate: '',
    totalCheckIns: 0,
    lastSpinDate: '',
    totalSpins: 0,
    ownedFrames: [],
    equippedFrame: 'none',
    avatarGlow: 'none',
    victoryEmote: 'crown',
    lifelines: { fiftyFifty: 1, extraTime: 1 },
    tournamentWins: 0,
    tournamentsPlayed: 0,
    dailyQuestState: getEffectiveDailyQuestState(),
    claimedAchievements: [],
    mmr: DEFAULT_MMR,
    peakMmr: DEFAULT_MMR,
    league: 'silver',
    seasonKey: getCurrentSeasonKey(),
    rankedWins: 0,
    rankedLosses: 0,
    rankedMatches: 0,
    lastSeasonClaimed: '',
    seasonChampionSeasons: [],
    preferredLanguage: 'en',
    premiumTier: 'free',
    premiumTheme: 'default',
    suspicionCount: 0,
    isBanned: false,
    isFlagged: false,
  };

  // Check if users_private/{uid} already exists first: calling set() on an existing
  // users_private doc triggers `allow update`, which fails immutable createdAt/role rules.
  let privExists: boolean | null = null;
  try {
    const privSnap = await getDoc(privRef);
    privExists = privSnap.exists();
  } catch {
    privExists = null;
  }

  try {
    if (privExists === false) {
      const batch = writeBatch(db);
      batch.set(pubRef, {
        ...newPublic,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(privRef, {
        uid: user.uid,
        email: (user.email || 'unknown@qvizora.app').slice(0, 254),
        role: 'player',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    } else {
      await setDoc(pubRef, {
        ...newPublic,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    // Recover cleanly if a concurrent sign-in/tab created the profile first
    try {
      const retrySnap = await getDoc(pubRef);
      if (retrySnap.exists()) {
        return hydrateUserPublicProfile(retrySnap.data() as UserPublicProfile);
      }
    } catch {
      // Fall through to structured error reporting below
    }
    handleFirestoreError(error, OperationType.WRITE, `users_public/${user.uid}`);
  }

  if (privExists === null) {
    try {
      const privSnap = await getDoc(privRef);
      if (!privSnap.exists()) {
        await setDoc(privRef, {
          uid: user.uid,
          email: (user.email || 'unknown@qvizora.app').slice(0, 254),
          role: 'player',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch {
      // Non-fatal: public profile is already created; next read will retry users_private
    }
  }

  return newPublic;
}

export async function updateUserIdentity(
  uid: string,
  updates: { username: string; avatarId: string; avatarColor: string }
): Promise<void> {
  const path = `users_public/${uid}`;
  try {
    await updateDoc(doc(db, 'users_public', uid), {
      username: sanitizeUsername(updates.username),
      avatarId: updates.avatarId.slice(0, 32),
      avatarColor: updates.avatarColor.slice(0, 16),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function claimDailyCheckIn(
  uid: string,
  profile: UserPublicProfile
): Promise<{
  updatedProfile: UserPublicProfile;
  xpAwarded: number;
  qCoinsAwarded: number;
  newStreak: number;
  leveledUp: boolean;
}> {
  const status = getDailyCheckInStatus(profile.lastCheckInDate, profile.checkInStreak);
  if (!status.canClaim) {
    throw new Error('Daily reward already claimed today.');
  }

  const nextStreak = status.nextStreak;
  const xpAwarded = status.reward.xp;
  const qCoinsAwarded = status.reward.qCoins;
  const newXp = (profile.xp || 0) + xpAwarded;
  const prevLevel = calculateLevelFromXp(profile.xp || 0).level;
  const { level: newLevel } = calculateLevelFromXp(newXp);
  const newQCoins = (profile.qCoins || 0) + qCoinsAwarded;
  const newLongest = Math.max(profile.longestCheckInStreak || 0, nextStreak);
  const newTotalCheckIns = (profile.totalCheckIns || 0) + 1;

  const path = `users_public/${uid}`;
  try {
    await updateDoc(doc(db, 'users_public', uid), {
      xp: newXp,
      level: newLevel,
      qCoins: newQCoins,
      checkInStreak: nextStreak,
      longestCheckInStreak: newLongest,
      lastCheckInDate: status.todayKey,
      totalCheckIns: newTotalCheckIns,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  return {
    updatedProfile: {
      ...profile,
      xp: newXp,
      level: newLevel,
      qCoins: newQCoins,
      checkInStreak: nextStreak,
      longestCheckInStreak: newLongest,
      lastCheckInDate: status.todayKey,
      totalCheckIns: newTotalCheckIns,
    },
    xpAwarded,
    qCoinsAwarded,
    newStreak: nextStreak,
    leveledUp: newLevel > prevLevel,
  };
}

export async function claimDailySpinReward(
  uid: string,
  profile: UserPublicProfile,
  prize: SpinPrizeDef
): Promise<{
  updatedProfile: UserPublicProfile;
  rewardText: string;
  convertedDuplicate: boolean;
  leveledUp: boolean;
}> {
  const status = getDailySpinStatus(profile.lastSpinDate);
  if (!status.canSpin) {
    throw new Error('Daily spin already used today. Come back tomorrow!');
  }

  let newXp = profile.xp || 0;
  const prevLevel = calculateLevelFromXp(newXp).level;
  let newQCoins = profile.qCoins || 0;
  let nextOwnedFrames = Array.isArray(profile.ownedFrames) ? [...profile.ownedFrames] : [];
  let nextEquippedFrame = profile.equippedFrame || 'none';
  let convertedDuplicate = false;
  let rewardText = prize.label;

  if (prize.type === 'qCoins') {
    newQCoins += prize.amount;
    rewardText = `+${prize.amount} Q-Coins`;
  } else if (prize.type === 'xp') {
    newXp += prize.amount;
    rewardText = `+${prize.amount} XP Boost`;
  } else if (prize.type === 'frame' && prize.frameId) {
    if (nextOwnedFrames.includes(prize.frameId)) {
      const fallback = prize.fallbackCoins || 100;
      newQCoins += fallback;
      convertedDuplicate = true;
      rewardText = `+${fallback} Q-Coins (Frame already owned)`;
    } else {
      nextOwnedFrames = [...nextOwnedFrames, prize.frameId].slice(0, 30);
      nextEquippedFrame = prize.frameId;
      rewardText = `Unlocked & equipped ${prize.label}!`;
    }
  }

  const { level: newLevel } = calculateLevelFromXp(newXp);
  const newTotalSpins = (profile.totalSpins || 0) + 1;

  try {
    await updateDoc(doc(db, 'users_public', uid), {
      xp: newXp,
      level: newLevel,
      qCoins: newQCoins,
      ownedFrames: nextOwnedFrames,
      equippedFrame: nextEquippedFrame,
      lastSpinDate: status.todayKey,
      totalSpins: newTotalSpins,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users_public/${uid}`);
  }

  return {
    rewardText,
    convertedDuplicate,
    leveledUp: newLevel > prevLevel,
    updatedProfile: {
      ...profile,
      xp: newXp,
      level: newLevel,
      qCoins: newQCoins,
      ownedFrames: nextOwnedFrames,
      equippedFrame: nextEquippedFrame,
      lastSpinDate: status.todayKey,
      totalSpins: newTotalSpins,
    },
  };
}

export async function toggleFriendUid(
  uid: string,
  currentFriends: string[],
  friendUid: string
): Promise<string[]> {
  if (uid === friendUid) return currentFriends;
  const exists = currentFriends.includes(friendUid);
  const next = exists
    ? currentFriends.filter((id) => id !== friendUid)
    : [...currentFriends, friendUid].slice(0, 50);

  try {
    await updateDoc(doc(db, 'users_public', uid), {
      friends: next,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users_public/${uid}`);
  }
  return next;
}

export async function fetchFriendProfiles(friendUids: string[]): Promise<UserPublicProfile[]> {
  const uniqueIds = Array.from(new Set(friendUids.filter(Boolean))).slice(0, 50);
  if (uniqueIds.length === 0) return [];

  try {
    const results: UserPublicProfile[] = [];
    const snaps = await Promise.all(
      uniqueIds.map((id) => getDoc(doc(db, 'users_public', id)))
    );
    for (const snap of snaps) {
      if (snap.exists()) {
        const data = snap.data() as UserPublicProfile;
        if (!data.isBanned) results.push(data);
      }
    }
    return results;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'users_public');
    return [];
  }
}

export async function searchPlayersByUsername(
  searchText: string,
  excludeUid?: string
): Promise<UserPublicProfile[]> {
  const needle = searchText.trim().toLowerCase();
  if (needle.length < 2) return [];

  try {
    const q = query(
      collection(db, 'users_public'),
      where('isBanned', '==', false),
      limit(60)
    );
    const snap = await getDocs(q);
    const matches: UserPublicProfile[] = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data() as UserPublicProfile;
      if (excludeUid && data.uid === excludeUid) return;
      if (data.username?.toLowerCase().includes(needle)) {
        matches.push(data);
      }
    });
    matches.sort((a, b) => {
      const aStarts = a.username.toLowerCase().startsWith(needle) ? 0 : 1;
      const bStarts = b.username.toLowerCase().startsWith(needle) ? 0 : 1;
      if (aStarts !== bStarts) return aStarts - bStarts;
      return b.totalPoints - a.totalPoints;
    });
    return matches.slice(0, 8);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users_public');
    return [];
  }
}

export async function recordMatchResult(
  uid: string,
  profile: UserPublicProfile,
  room: PublicRoomSnapshot
): Promise<{
  updatedProfile: UserPublicProfile;
  earnedBadges: string[];
  xpAwarded: number;
  qCoinsAwarded: number;
}> {
  const myStanding = room.standings.find((s) => s.playerId === uid);
  if (!myStanding) {
    return { updatedProfile: profile, earnedBadges: [], xpAwarded: 0, qCoinsAwarded: 0 };
  }

  const isVictory = room.mode === 'solo' ? myStanding.correctCount >= 7 : myStanding.rank === 1;
  const gainedScore = Math.max(0, Math.min(12000, Math.round(myStanding.score)));
  const totalQ = Math.max(1, Math.min(20, myStanding.totalQuestions));
  const correctC = Math.max(0, Math.min(totalQ, myStanding.correctCount));
  const newGames = profile.gamesPlayed + 1;
  const newTotalPts = profile.totalPoints + gainedScore;
  const newWeeklyPts = profile.weeklyPoints + gainedScore;
  const newMonthlyPts = profile.monthlyPoints + gainedScore;
  const newVictories = profile.victories + (isVictory ? 1 : 0);
  const newCorrect = profile.correctAnswers + correctC;
  const newTotalQ = profile.totalQuestions + totalQ;
  const newBestStreak = Math.max(profile.bestStreak, myStanding.bestStreak);
  const baseXpGain = 120 + correctC * 35 + (isVictory ? 180 : 0);
  const baseQCoinsGain = 20 + correctC * 5 + (isVictory ? 40 : 0);
  const streakMult = getDailyStreakMultiplier(profile.lastCheckInDate, profile.checkInStreak).multiplier;
  const xpGain = Math.min(1500, Math.round(baseXpGain * streakMult));
  const qCoinsGain = Math.min(200, Math.round(baseQCoinsGain * streakMult));
  const newQCoins = (profile.qCoins || 0) + qCoinsGain;
  const newXp = profile.xp + xpGain;
  const { level: newLevel } = calculateLevelFromXp(newXp);

  const prevWeight = Math.max(0, profile.gamesPlayed);
  const newAvgMs =
    myStanding.avgResponseMs > 0
      ? Math.round((profile.avgResponseMs * prevWeight + myStanding.avgResponseMs) / newGames)
      : profile.avgResponseMs;

  const badgeSet = new Set(profile.badges || []);
  const earnedBadges: string[] = [];
  const grant = (id: string) => {
    if (!badgeSet.has(id)) {
      badgeSet.add(id);
      earnedBadges.push(id);
    }
  };
  if (isVictory) grant('first-win');
  if (myStanding.bestStreak >= 5) grant('hot-streak-5');
  if (correctC === totalQ && totalQ >= 10) grant('perfect-round');
  if (myStanding.avgResponseMs > 0 && myStanding.avgResponseMs < 4000 && correctC >= 5) {
    grant('speed-demon');
  }
  if (newGames >= 10) grant('veteran-10');
  if (newTotalPts >= 5000) grant('grand-scorer');

  const nextBadges = Array.from(badgeSet).slice(0, 40);

  const mergeBucketMap = (
    existingMap: Record<string, StatBucket> | undefined,
    incomingMap: Record<string, StatBucket> | undefined,
    maxKeys: number
  ): Record<string, StatBucket> => {
    const out: Record<string, StatBucket> = {};
    if (existingMap) {
      for (const [k, v] of Object.entries(existingMap)) {
        if (!v || typeof v !== 'object') continue;
        out[k] = {
          points: Math.max(0, Math.round(Number(v.points) || 0)),
          correct: Math.max(0, Math.round(Number(v.correct) || 0)),
          total: Math.max(0, Math.round(Number(v.total) || 0)),
        };
      }
    }
    if (incomingMap) {
      for (const [k, v] of Object.entries(incomingMap)) {
        if (!v || typeof v !== 'object') continue;
        const safeKey = k.slice(0, 64);
        if (!(safeKey in out) && Object.keys(out).length >= maxKeys) continue;
        const prev = out[safeKey] || { points: 0, correct: 0, total: 0 };
        out[safeKey] = {
          points: prev.points + Math.max(0, Math.round(Number(v.points) || 0)),
          correct: prev.correct + Math.max(0, Math.round(Number(v.correct) || 0)),
          total: prev.total + Math.max(0, Math.round(Number(v.total) || 0)),
        };
      }
    }
    return out;
  };

  const nextCategoryStats = mergeBucketMap(
    profile.categoryStats,
    myStanding.breakdown?.byCategory,
    30
  );
  const nextDifficultyStats = mergeBucketMap(
    profile.difficultyStats as Record<string, StatBucket> | undefined,
    myStanding.breakdown?.byDifficulty as Record<string, StatBucket> | undefined,
    4
  ) as Partial<Record<DifficultyLevel, StatBucket>>;
  const nextComboStats = mergeBucketMap(
    profile.comboStats,
    myStanding.breakdown?.byCombo,
    120
  );

  // Track per-category match wins & auto-unlock holographic mastery frames at 10+ wins
  const nextCategoryWins: Record<string, number> = {};
  if (profile.categoryWins) {
    for (const [k, v] of Object.entries(profile.categoryWins)) {
      const safeKey = k.slice(0, 64);
      if (Object.keys(nextCategoryWins).length < 30) {
        nextCategoryWins[safeKey] = Math.max(0, Math.round(Number(v) || 0));
      }
    }
  }
  const existingOwnedFrames = Array.isArray(profile.ownedFrames) ? [...profile.ownedFrames] : [];
  let unlockedMasteryFrameId: string | null = null;
  if (isVictory && room.category && room.category !== 'All Categories' && room.category !== 'All') {
    const winCatKey = toCategoryKey(room.category);
    if (winCatKey && (winCatKey in nextCategoryWins || Object.keys(nextCategoryWins).length < 30)) {
      const updatedWins = (nextCategoryWins[winCatKey] || 0) + 1;
      nextCategoryWins[winCatKey] = updatedWins;
      const masteryFrame = getMasteryFrameForCategory(winCatKey);
      if (
        masteryFrame &&
        updatedWins >= CATEGORY_MASTERY_TARGET &&
        !existingOwnedFrames.includes(masteryFrame.id) &&
        existingOwnedFrames.length < 30
      ) {
        existingOwnedFrames.push(masteryFrame.id);
        unlockedMasteryFrameId = masteryFrame.id;
      }
    }
  }

  // Update today's Daily Quest progress atomically with the match
  const curDaily = getEffectiveDailyQuestState(profile.dailyQuestState);
  const catSet = new Set(curDaily.categoriesPlayed);
  if (myStanding.breakdown?.byCategory) {
    for (const key of Object.keys(myStanding.breakdown.byCategory)) {
      if (key) catSet.add(key.slice(0, 48));
    }
  } else if (room.category && room.category !== 'All Categories') {
    catSet.add(toCategoryKey(room.category));
  }
  const nextDailyQuestState = {
    dateKey: curDaily.dateKey,
    matchesPlayed: curDaily.matchesPlayed + 1,
    matchesWon: curDaily.matchesWon + (isVictory ? 1 : 0),
    correctAnswers: curDaily.correctAnswers + correctC,
    highAccuracyMatches:
      curDaily.highAccuracyMatches + (myStanding.accuracyPct >= 80 ? 1 : 0),
    categoriesPlayed: Array.from(catSet).slice(0, 12),
    claimedIds: curDaily.claimedIds.slice(0, 10),
  };

  const matchId = `${room.roomCode}-${Date.now()}`;
  const participantIds = room.standings.slice(0, 8).map((s) => s.playerId);
  if (!participantIds.includes(uid)) participantIds.unshift(uid);

  const isRanked = Boolean(room.isRanked);
  const seasonKey = room.seasonKey || getCurrentSeasonKey();
  const prevMmr = profile.mmr ?? DEFAULT_MMR;
  const nextMmr =
    isRanked && typeof myStanding.ratingAfter === 'number'
      ? Math.max(0, Math.min(5000, Math.round(myStanding.ratingAfter)))
      : prevMmr;
  const nextPeakMmr = Math.max(profile.peakMmr ?? prevMmr, nextMmr);
  const nextLeague: LeagueId = getLeagueForMmr(nextMmr).id;
  const nextRankedMatches = (profile.rankedMatches || 0) + (isRanked ? 1 : 0);
  const nextRankedWins = (profile.rankedWins || 0) + (isRanked && isVictory ? 1 : 0);
  const nextRankedLosses = (profile.rankedLosses || 0) + (isRanked && !isVictory ? 1 : 0);
  const nextSuspicionCount =
    (profile.suspicionCount || 0) + Math.min(10, Math.max(0, myStanding.suspiciousFlags || 0));
  const durationMs =
    room.startedAt && room.finishedAt ? Math.max(0, room.finishedAt - room.startedAt) : 0;
  const receiptId = room.rewardReceipts?.[uid]?.receiptId;

  const matchPayload: Record<string, unknown> = {
    roomCode: room.roomCode.slice(0, 16),
    ownerId: uid,
    participantIds: participantIds.slice(0, 8),
    mode: room.mode,
    category: room.category.slice(0, 64),
    winnerName: (room.standings[0]?.username || myStanding.username).slice(0, 32),
    winnerId: (room.standings[0]?.playerId || uid).slice(0, 128),
    playerScore: gainedScore,
    playerRank: Math.max(1, Math.min(8, myStanding.rank)),
    totalPlayers: Math.max(1, Math.min(8, room.standings.length)),
    correctCount: correctC,
    totalQuestions: totalQ,
    accuracyPct: Math.max(0, Math.min(100, myStanding.accuracyPct)),
    avgResponseMs: Math.max(0, Math.min(60000, myStanding.avgResponseMs)),
    standings: room.standings.slice(0, 8).map((s) => ({
      rank: s.rank,
      playerId: s.playerId,
      username: s.username.slice(0, 24),
      score: s.score,
      correctCount: s.correctCount,
      accuracyPct: s.accuracyPct,
    })),
    isRanked,
    language: room.language || 'en',
    createdAt: serverTimestamp(),
  };

  if (durationMs > 0) matchPayload.durationMs = Math.min(3600000, Math.round(durationMs));
  if (receiptId) matchPayload.receiptId = receiptId.slice(0, 64);
  if (isRanked) {
    matchPayload.ratingBefore = prevMmr;
    matchPayload.ratingAfter = nextMmr;
    matchPayload.ratingDelta = Math.max(-100, Math.min(100, myStanding.ratingDelta ?? nextMmr - prevMmr));
    matchPayload.league = nextLeague;
  }

  const profileUpdates: Record<string, unknown> = {
    totalPoints: newTotalPts,
    weeklyPoints: newWeeklyPts,
    monthlyPoints: newMonthlyPts,
    victories: newVictories,
    gamesPlayed: newGames,
    correctAnswers: newCorrect,
    totalQuestions: newTotalQ,
    avgResponseMs: newAvgMs,
    xp: newXp,
    level: newLevel,
    qCoins: newQCoins,
    bestStreak: newBestStreak,
    badges: nextBadges,
    dailyQuestState: nextDailyQuestState,
    categoryStats: nextCategoryStats,
    categoryWins: nextCategoryWins,
    difficultyStats: nextDifficultyStats,
    comboStats: nextComboStats,
    ...(unlockedMasteryFrameId ? { ownedFrames: existingOwnedFrames } : {}),
    updatedAt: serverTimestamp(),
  };

  if (isRanked) {
    profileUpdates.mmr = nextMmr;
    profileUpdates.peakMmr = nextPeakMmr;
    profileUpdates.league = nextLeague;
    profileUpdates.seasonKey = seasonKey;
    profileUpdates.rankedMatches = nextRankedMatches;
    profileUpdates.rankedWins = nextRankedWins;
    profileUpdates.rankedLosses = nextRankedLosses;
  }
  if ((myStanding.suspiciousFlags || 0) > 0) {
    profileUpdates.suspicionCount = nextSuspicionCount;
  }

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'matches', matchId), matchPayload);
    batch.update(doc(db, 'users_public', uid), profileUpdates);
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `matches/${matchId}`);
  }

  return {
    earnedBadges,
    xpAwarded: xpGain,
    qCoinsAwarded: qCoinsGain,
    updatedProfile: {
      ...profile,
      totalPoints: newTotalPts,
      weeklyPoints: newWeeklyPts,
      monthlyPoints: newMonthlyPts,
      victories: newVictories,
      gamesPlayed: newGames,
      correctAnswers: newCorrect,
      totalQuestions: newTotalQ,
      avgResponseMs: newAvgMs,
      xp: newXp,
      level: newLevel,
      qCoins: newQCoins,
      bestStreak: newBestStreak,
      badges: nextBadges,
      dailyQuestState: nextDailyQuestState,
      categoryStats: nextCategoryStats,
      categoryWins: nextCategoryWins,
      difficultyStats: nextDifficultyStats,
      comboStats: nextComboStats,
      ...(unlockedMasteryFrameId ? { ownedFrames: existingOwnedFrames } : {}),
      ...(isRanked
        ? {
            mmr: nextMmr,
            peakMmr: nextPeakMmr,
            league: nextLeague,
            seasonKey,
            rankedMatches: nextRankedMatches,
            rankedWins: nextRankedWins,
            rankedLosses: nextRankedLosses,
          }
        : {}),
      suspicionCount: nextSuspicionCount,
    },
  };
}

// ---------- Daily Quests & Achievement Checklist Claims ----------
export async function claimDailyQuestReward(
  uid: string,
  profile: UserPublicProfile,
  questId: string
): Promise<{
  updatedProfile: UserPublicProfile;
  xpAwarded: number;
  qCoinsAwarded: number;
  leveledUp: boolean;
}> {
  const def = DAILY_QUESTS.find((q) => q.id === questId);
  if (!def) throw new Error('Daily quest not found.');
  const state = getEffectiveDailyQuestState(profile.dailyQuestState);
  const progress = getDailyQuestProgress(def, state);
  if (!progress.completed) throw new Error('Complete this quest before claiming its reward.');
  if (progress.claimed) throw new Error('Reward already claimed today.');

  const nextState = {
    ...state,
    claimedIds: [...state.claimedIds, questId].slice(0, 10),
  };
  const prevLevel = calculateLevelFromXp(profile.xp || 0).level;
  const newXp = (profile.xp || 0) + def.xp;
  const { level: newLevel } = calculateLevelFromXp(newXp);
  const newQCoins = (profile.qCoins || 0) + def.qCoins;

  try {
    await updateDoc(doc(db, 'users_public', uid), {
      xp: newXp,
      level: newLevel,
      qCoins: newQCoins,
      dailyQuestState: nextState,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users_public/${uid}`);
  }

  return {
    xpAwarded: def.xp,
    qCoinsAwarded: def.qCoins,
    leveledUp: newLevel > prevLevel,
    updatedProfile: {
      ...profile,
      xp: newXp,
      level: newLevel,
      qCoins: newQCoins,
      dailyQuestState: nextState,
    },
  };
}

export async function claimAchievementChecklistReward(
  uid: string,
  profile: UserPublicProfile,
  achievementId: string
): Promise<{
  updatedProfile: UserPublicProfile;
  xpAwarded: number;
  qCoinsAwarded: number;
  leveledUp: boolean;
}> {
  const def = ACHIEVEMENT_CHECKLIST.find((a) => a.id === achievementId);
  if (!def) throw new Error('Achievement not found.');
  const progress = getAchievementChecklistProgress(def, profile);
  if (!progress.completed) throw new Error('Complete this milestone before claiming.');
  if (progress.claimed) throw new Error('Achievement reward already claimed.');

  const currentClaimed = Array.isArray(profile.claimedAchievements)
    ? profile.claimedAchievements
    : [];
  const nextClaimed = [...currentClaimed, achievementId].slice(0, 40);
  const prevLevel = calculateLevelFromXp(profile.xp || 0).level;
  const newXp = (profile.xp || 0) + def.xp;
  const { level: newLevel } = calculateLevelFromXp(newXp);
  const newQCoins = (profile.qCoins || 0) + def.qCoins;

  try {
    await updateDoc(doc(db, 'users_public', uid), {
      xp: newXp,
      level: newLevel,
      qCoins: newQCoins,
      claimedAchievements: nextClaimed,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users_public/${uid}`);
  }

  return {
    xpAwarded: def.xp,
    qCoinsAwarded: def.qCoins,
    leveledUp: newLevel > prevLevel,
    updatedProfile: {
      ...profile,
      xp: newXp,
      level: newLevel,
      qCoins: newQCoins,
      claimedAchievements: nextClaimed,
    },
  };
}

export async function recordTournamentResult(
  uid: string,
  profile: UserPublicProfile,
  tournament: PublicTournamentSnapshot
): Promise<{
  updatedProfile: UserPublicProfile;
  xpAwarded: number;
  qCoinsAwarded: number;
  earnedBadges: string[];
}> {
  const isChampion = tournament.championId === uid;
  const isRunnerUp = tournament.runnerUpId === uid;
  const reward = isChampion
    ? TOURNAMENT_REWARDS.champion
    : isRunnerUp
    ? TOURNAMENT_REWARDS.runnerUp
    : TOURNAMENT_REWARDS.participant;

  const newXp = (profile.xp || 0) + reward.xp;
  const { level: newLevel } = calculateLevelFromXp(newXp);
  const newQCoins = (profile.qCoins || 0) + reward.qCoins;
  const newTournamentsPlayed = (profile.tournamentsPlayed || 0) + 1;
  const newTournamentWins = (profile.tournamentWins || 0) + (isChampion ? 1 : 0);
  const newVictories = (profile.victories || 0) + (isChampion ? 1 : 0);

  const badgeSet = new Set(profile.badges || []);
  const earnedBadges: string[] = [];
  if (isChampion && !badgeSet.has('tournament-champ')) {
    badgeSet.add('tournament-champ');
    earnedBadges.push('tournament-champ');
  }
  const nextBadges = Array.from(badgeSet).slice(0, 40);

  try {
    await updateDoc(doc(db, 'users_public', uid), {
      xp: newXp,
      level: newLevel,
      qCoins: newQCoins,
      victories: newVictories,
      tournamentWins: newTournamentWins,
      tournamentsPlayed: newTournamentsPlayed,
      badges: nextBadges,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users_public/${uid}`);
  }

  return {
    xpAwarded: reward.xp,
    qCoinsAwarded: reward.qCoins,
    earnedBadges,
    updatedProfile: {
      ...profile,
      xp: newXp,
      level: newLevel,
      qCoins: newQCoins,
      victories: newVictories,
      tournamentWins: newTournamentWins,
      tournamentsPlayed: newTournamentsPlayed,
      badges: nextBadges,
    },
  };
}

// ---------- Q-Coin Shop & Lifelines ----------
export async function purchaseAvatarFrame(
  uid: string,
  profile: UserPublicProfile,
  frameId: string
): Promise<UserPublicProfile> {
  const frame = AVATAR_FRAMES.find((f) => f.id === frameId);
  if (!frame) throw new Error('Avatar frame not found.');
  const owned = profile.ownedFrames || [];
  if (owned.includes(frameId)) {
    throw new Error('You already own this frame.');
  }
  if ((profile.qCoins || 0) < frame.cost) {
    throw new Error('Not enough Q-Coins.');
  }

  const nextQCoins = (profile.qCoins || 0) - frame.cost;
  const nextOwned = [...owned, frameId].slice(0, 30);
  try {
    await updateDoc(doc(db, 'users_public', uid), {
      qCoins: nextQCoins,
      ownedFrames: nextOwned,
      equippedFrame: frameId,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users_public/${uid}`);
  }

  return {
    ...profile,
    qCoins: nextQCoins,
    ownedFrames: nextOwned,
    equippedFrame: frameId,
  };
}

export async function equipAvatarFrame(
  uid: string,
  profile: UserPublicProfile,
  frameId: string
): Promise<UserPublicProfile> {
  const owned = profile.ownedFrames || [];
  if (frameId !== 'none' && !owned.includes(frameId)) {
    throw new Error('Unlock this frame in the Shop first.');
  }
  try {
    await updateDoc(doc(db, 'users_public', uid), {
      equippedFrame: frameId,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users_public/${uid}`);
  }
  return { ...profile, equippedFrame: frameId };
}

export async function claimAndEquipMasteryFrame(
  uid: string,
  profile: UserPublicProfile,
  frameId: string,
  verifiedWins: number
): Promise<UserPublicProfile> {
  const frame = CATEGORY_MASTERY_FRAMES.find((f) => f.id === frameId);
  if (!frame) throw new Error('Mastery frame not found.');
  const required = frame.requiredWins ?? CATEGORY_MASTERY_TARGET;
  const owned = profile.ownedFrames || [];
  if (!owned.includes(frameId) && verifiedWins < required) {
    throw new Error(`Win ${required} matches in ${frame.categoryName} to unlock this frame.`);
  }

  const alreadyOwned = owned.includes(frameId);
  const nextOwned = alreadyOwned ? owned : [...owned, frameId].slice(0, 30);
  const payload: Record<string, unknown> = {
    equippedFrame: frameId,
    updatedAt: serverTimestamp(),
  };
  if (!alreadyOwned) {
    payload.ownedFrames = nextOwned;
  }

  try {
    await updateDoc(doc(db, 'users_public', uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users_public/${uid}`);
  }

  return {
    ...profile,
    ownedFrames: nextOwned,
    equippedFrame: frameId,
  };
}

export async function purchaseShopBadge(
  uid: string,
  profile: UserPublicProfile,
  badgeId: string
): Promise<UserPublicProfile> {
  const badge = SHOP_BADGES.find((b) => b.id === badgeId);
  if (!badge) throw new Error('Badge not found.');
  const badges = profile.badges || [];
  if (badges.includes(badgeId)) throw new Error('Badge already unlocked.');
  if ((profile.qCoins || 0) < badge.cost) throw new Error('Not enough Q-Coins.');

  const nextQCoins = (profile.qCoins || 0) - badge.cost;
  const nextBadges = [...badges, badgeId].slice(0, 40);
  try {
    await updateDoc(doc(db, 'users_public', uid), {
      qCoins: nextQCoins,
      badges: nextBadges,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users_public/${uid}`);
  }
  return { ...profile, qCoins: nextQCoins, badges: nextBadges };
}

export async function purchaseLifeline(
  uid: string,
  profile: UserPublicProfile,
  lifelineId: LifelineId,
  isBundle: boolean
): Promise<UserPublicProfile> {
  const item = LIFELINE_ITEMS.find((l) => l.id === lifelineId);
  if (!item) throw new Error('Lifeline not found.');
  const cost = isBundle ? item.bundleCost : item.unitCost;
  const qty = isBundle ? item.bundleQty : 1;
  if ((profile.qCoins || 0) < cost) throw new Error('Not enough Q-Coins.');

  const currentInv = profile.lifelines || { fiftyFifty: 0, extraTime: 0 };
  const nextInv = {
    fiftyFifty: Math.min(99, (currentInv.fiftyFifty || 0) + (lifelineId === 'fiftyFifty' ? qty : 0)),
    extraTime: Math.min(99, (currentInv.extraTime || 0) + (lifelineId === 'extraTime' ? qty : 0)),
  };
  const nextQCoins = (profile.qCoins || 0) - cost;

  try {
    await updateDoc(doc(db, 'users_public', uid), {
      qCoins: nextQCoins,
      lifelines: nextInv,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users_public/${uid}`);
  }
  return { ...profile, qCoins: nextQCoins, lifelines: nextInv };
}

export async function consumeLifelineCharge(
  uid: string,
  profile: UserPublicProfile,
  lifelineId: LifelineId
): Promise<UserPublicProfile> {
  const currentInv = profile.lifelines || { fiftyFifty: 0, extraTime: 0 };
  if ((currentInv[lifelineId] || 0) <= 0) return profile;
  const nextInv = {
    fiftyFifty: Math.max(0, (currentInv.fiftyFifty || 0) - (lifelineId === 'fiftyFifty' ? 1 : 0)),
    extraTime: Math.max(0, (currentInv.extraTime || 0) - (lifelineId === 'extraTime' ? 1 : 0)),
  };
  try {
    await updateDoc(doc(db, 'users_public', uid), {
      lifelines: nextInv,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users_public/${uid}`);
  }
  return { ...profile, lifelines: nextInv };
}

// ---------- Custom Player Trivia Packs ----------
export async function fetchTriviaPacks(uid: string | null): Promise<TriviaPack[]> {
  const map = new Map<string, TriviaPack>();
  try {
    const pubQ = query(collection(db, 'trivia_packs'), where('isPublic', '==', true), limit(40));
    const pubSnap = await getDocs(pubQ);
    for (const d of pubSnap.docs) {
      map.set(d.id, { id: d.id, ...(d.data() as Omit<TriviaPack, 'id'>) });
    }
  } catch {
    // ignore public read issues if rules not yet deployed
  }
  if (uid) {
    try {
      const ownQ = query(collection(db, 'trivia_packs'), where('ownerId', '==', uid), limit(30));
      const ownSnap = await getDocs(ownQ);
      for (const d of ownSnap.docs) {
        map.set(d.id, { id: d.id, ...(d.data() as Omit<TriviaPack, 'id'>) });
      }
    } catch {
      // ignore owner read issues
    }
  }
  return Array.from(map.values());
}

export async function saveTriviaPack(
  uid: string,
  ownerName: string,
  pack: Omit<TriviaPack, 'ownerId' | 'ownerName' | 'playCount'>
): Promise<string> {
  const id = pack.id || `pack-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const cleanedQuestions = pack.questions.slice(0, 20).map((q) => ({
    text: q.text.trim().slice(0, 320),
    difficulty: q.difficulty,
    options: [
      q.options[0].trim().slice(0, 140),
      q.options[1].trim().slice(0, 140),
      q.options[2].trim().slice(0, 140),
      q.options[3].trim().slice(0, 140),
    ] as [string, string, string, string],
    correctIndex: Math.max(0, Math.min(3, Math.floor(q.correctIndex))),
    explanation: (q.explanation || '').trim().slice(0, 400),
  }));

  const payload = {
    ownerId: uid,
    ownerName: sanitizeUsername(ownerName),
    title: pack.title.trim().slice(0, 64),
    description: (pack.description || '').trim().slice(0, 200),
    category: pack.category.trim().slice(0, 64),
    isPublic: Boolean(pack.isPublic),
    questions: cleanedQuestions,
    playCount: 0,
    updatedAt: serverTimestamp(),
  };

  try {
    if (pack.id) {
      await updateDoc(doc(db, 'trivia_packs', id), {
        title: payload.title,
        description: payload.description,
        category: payload.category,
        isPublic: payload.isPublic,
        questions: payload.questions,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'trivia_packs', id), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `trivia_packs/${id}`);
  }
  return id;
}

export async function deleteTriviaPack(packId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'trivia_packs', packId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `trivia_packs/${packId}`);
  }
}

export async function updateUserPreferences(
  uid: string,
  profile: UserPublicProfile,
  prefs: {
    preferredLanguage?: AppLanguage;
    premiumTheme?: PremiumThemeId;
    avatarGlow?: AvatarGlowId;
    victoryEmote?: VictoryEmoteId;
  }
): Promise<UserPublicProfile> {
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (prefs.preferredLanguage) payload.preferredLanguage = prefs.preferredLanguage;
  if (prefs.premiumTheme) payload.premiumTheme = prefs.premiumTheme;
  if (prefs.avatarGlow) payload.avatarGlow = prefs.avatarGlow;
  if (prefs.victoryEmote) payload.victoryEmote = prefs.victoryEmote;
  try {
    await updateDoc(doc(db, 'users_public', uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users_public/${uid}`);
  }
  return {
    ...profile,
    ...(prefs.preferredLanguage ? { preferredLanguage: prefs.preferredLanguage } : {}),
    ...(prefs.premiumTheme ? { premiumTheme: prefs.premiumTheme } : {}),
    ...(prefs.avatarGlow ? { avatarGlow: prefs.avatarGlow } : {}),
    ...(prefs.victoryEmote ? { victoryEmote: prefs.victoryEmote } : {}),
  };
}

export async function claimSeasonalLeagueReward(
  uid: string,
  profile: UserPublicProfile
): Promise<{
  updatedProfile: UserPublicProfile;
  xpAwarded: number;
  qCoinsAwarded: number;
  badgeId: string;
}> {
  const seasonKey = getCurrentSeasonKey();
  if (profile.lastSeasonClaimed === seasonKey) {
    throw new Error('Seasonal league reward already claimed for this season.');
  }
  if ((profile.rankedMatches || 0) < 1) {
    throw new Error('Play at least 1 Ranked match this season to unlock league rewards.');
  }
  const leagueDef = getLeagueForMmr(profile.mmr ?? DEFAULT_MMR);
  const newXp = (profile.xp || 0) + leagueDef.seasonRewardXp;
  const { level: newLevel } = calculateLevelFromXp(newXp);
  const newQCoins = (profile.qCoins || 0) + leagueDef.seasonRewardCoins;
  const badges = new Set(profile.badges || []);
  badges.add(leagueDef.badgeId);
  const nextBadges = Array.from(badges).slice(0, 40);

  try {
    await updateDoc(doc(db, 'users_public', uid), {
      xp: newXp,
      level: newLevel,
      qCoins: newQCoins,
      badges: nextBadges,
      lastSeasonClaimed: seasonKey,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users_public/${uid}`);
  }

  return {
    xpAwarded: leagueDef.seasonRewardXp,
    qCoinsAwarded: leagueDef.seasonRewardCoins,
    badgeId: leagueDef.badgeId,
    updatedProfile: {
      ...profile,
      xp: newXp,
      level: newLevel,
      qCoins: newQCoins,
      badges: nextBadges,
      lastSeasonClaimed: seasonKey,
    },
  };
}

export async function fetchLeaderboard(
  timeframe: 'all' | 'monthly' | 'weekly' | 'ranked',
  limitCount = 100
): Promise<UserPublicProfile[]> {
  const orderField =
    timeframe === 'ranked'
      ? 'mmr'
      : timeframe === 'weekly'
      ? 'weeklyPoints'
      : timeframe === 'monthly'
      ? 'monthlyPoints'
      : 'totalPoints';

  try {
    const q = query(
      collection(db, 'users_public'),
      where('isBanned', '==', false),
      orderBy(orderField, 'desc'),
      limit(limitCount)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as UserPublicProfile);
  } catch (error) {
    // Fallback without orderBy in case composite index is still building or legacy docs omit mmr
    try {
      const fallbackQ = query(
        collection(db, 'users_public'),
        where('isBanned', '==', false),
        limit(limitCount)
      );
      const snap = await getDocs(fallbackQ);
      const rows = snap.docs.map((d) => d.data() as UserPublicProfile);
      rows.sort((a, b) => {
        const av = timeframe === 'ranked' ? a.mmr ?? DEFAULT_MMR : a[orderField] || 0;
        const bv = timeframe === 'ranked' ? b.mmr ?? DEFAULT_MMR : b[orderField] || 0;
        return bv - av;
      });
      return rows;
    } catch {
      handleFirestoreError(error, OperationType.LIST, 'users_public');
    }
  }
}

export async function fetchUserMatches(uid: string): Promise<MatchHistoryRecord[]> {
  try {
    const q = query(
      collection(db, 'matches'),
      where('participantIds', 'array-contains', uid),
      limit(25)
    );
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as MatchHistoryRecord) }));
    list.sort((a, b) => {
      const ta =
        a.createdAt && typeof a.createdAt === 'object' && 'seconds' in a.createdAt
          ? Number((a.createdAt as { seconds: number }).seconds)
          : 0;
      const tb =
        b.createdAt && typeof b.createdAt === 'object' && 'seconds' in b.createdAt
          ? Number((b.createdAt as { seconds: number }).seconds)
          : 0;
      return tb - ta;
    });
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'matches');
  }
}

// ---------- Questions & Categories ----------
export async function fetchApprovedQuestions(): Promise<TriviaQuestion[]> {
  try {
    const q = query(
      collection(db, 'questions'),
      where('status', '==', 'approved'),
      limit(150)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TriviaQuestion, 'id'>) }));
  } catch {
    return [];
  }
}

export async function fetchAllQuestionsAdmin(): Promise<TriviaQuestion[]> {
  try {
    const q = query(collection(db, 'questions'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TriviaQuestion, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'questions');
  }
}

export async function saveQuestionAdmin(
  adminUid: string,
  question: {
    id?: string;
    text: string;
    category: string;
    difficulty: DifficultyLevel;
    options: [string, string, string, string];
    correctIndex: number;
    explanation: string;
    status: 'approved' | 'pending' | 'flagged';
  }
): Promise<string> {
  const id = question.id || `q-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const ref = doc(db, 'questions', id);
  const payload = {
    text: question.text.trim().slice(0, 320),
    normalizedHash: normalizeQuestionText(question.text).slice(0, 320),
    category: question.category.trim().slice(0, 64),
    difficulty: question.difficulty,
    options: question.options.map((o) => o.trim().slice(0, 140)),
    correctIndex: Math.max(0, Math.min(3, Math.floor(question.correctIndex))),
    explanation: question.explanation.trim().slice(0, 400),
    status: question.status,
    createdBy: adminUid,
    updatedAt: serverTimestamp(),
  };

  try {
    if (question.id) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `questions/${id}`);
  }
  return id;
}

export async function deleteQuestionAdmin(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'questions', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `questions/${id}`);
  }
}

export async function seedSampleQuestionsAdmin(adminUid: string): Promise<number> {
  // Batch seed up to 24 representative questions to stay quota-friendly
  const sample = SEED_QUESTIONS.slice(0, 24);
  try {
    const batch = writeBatch(db);
    for (const q of sample) {
      batch.set(doc(db, 'questions', q.id), {
        text: q.text,
        normalizedHash: q.normalizedHash,
        category: q.category,
        difficulty: q.difficulty,
        options: q.options,
        correctIndex: q.correctIndex,
        explanation: q.explanation,
        status: 'approved',
        createdBy: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'questions');
  }
  return sample.length;
}

export async function fetchCategoriesPublic(): Promise<TriviaCategoryMeta[]> {
  try {
    const q = query(collection(db, 'categories'), where('enabled', '==', true), limit(40));
    const snap = await getDocs(q);
    if (snap.empty) return DEFAULT_CATEGORIES;
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TriviaCategoryMeta, 'id'>) }));
  } catch {
    return DEFAULT_CATEGORIES;
  }
}

export async function fetchCategoriesAdmin(): Promise<TriviaCategoryMeta[]> {
  try {
    const snap = await getDocs(query(collection(db, 'categories'), limit(40)));
    if (snap.empty) return DEFAULT_CATEGORIES;
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TriviaCategoryMeta, 'id'>) }));
  } catch {
    return DEFAULT_CATEGORIES;
  }
}

export async function saveCategoryAdmin(cat: TriviaCategoryMeta): Promise<void> {
  const safeId = cat.id.toLowerCase().replace(/[^a-z0-9_-]/g, '-').slice(0, 64);
  try {
    await setDoc(doc(db, 'categories', safeId), {
      name: cat.name.trim().slice(0, 64),
      description: cat.description.trim().slice(0, 200),
      accent: cat.accent.slice(0, 16),
      enabled: Boolean(cat.enabled),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `categories/${safeId}`);
  }
}

// ---------- Admin Players & Moderation ----------
export async function fetchAllPlayersAdmin(): Promise<UserPublicProfile[]> {
  try {
    const q = query(collection(db, 'users_public'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as UserPublicProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users_public');
  }
}

export async function moderatePlayerAdmin(
  uid: string,
  updates: { isBanned?: boolean; isFlagged?: boolean; username?: string; premiumTier?: PremiumTier }
): Promise<void> {
  try {
    await updateDoc(doc(db, 'users_public', uid), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users_public/${uid}`);
  }
}

export async function setPremiumTierAdmin(uid: string, tier: PremiumTier): Promise<void> {
  return moderatePlayerAdmin(uid, { premiumTier: tier });
}

export interface PlayerCohortSummary {
  totalUsers: number;
  newLast7Days: number;
  newLast30Days: number;
  activeLast24h: number;
  activeLast7Days: number;
  retention7dPct: number;
  premiumUsers: number;
  totalFlaggedSuspicion: number;
  leagueDistribution: Record<LeagueId, number>;
}

function toMs(ts: unknown): number {
  if (!ts) return 0;
  if (typeof ts === 'number') return ts;
  if (typeof ts === 'object' && ts !== null && 'seconds' in ts) {
    return Number((ts as { seconds: number }).seconds) * 1000;
  }
  return 0;
}

export async function fetchAnalyticsPlayersSummary(): Promise<PlayerCohortSummary> {
  const players = await fetchAllPlayersAdmin();
  const now = Date.now();
  const dayMs = 86_400_000;
  const dist: Record<LeagueId, number> = {
    bronze: 0,
    silver: 0,
    gold: 0,
    diamond: 0,
    elite: 0,
  };
  let newLast7Days = 0;
  let newLast30Days = 0;
  let activeLast24h = 0;
  let activeLast7Days = 0;
  let eligibleForRetention = 0;
  let retained7d = 0;
  let premiumUsers = 0;
  let totalFlaggedSuspicion = 0;

  for (const p of players) {
    const created = toMs(p.createdAt);
    const updated = toMs(p.updatedAt);
    const age = created > 0 ? now - created : 0;
    if (created > 0 && age <= 7 * dayMs) newLast7Days += 1;
    if (created > 0 && age <= 30 * dayMs) newLast30Days += 1;
    if (updated > 0 && now - updated <= dayMs) activeLast24h += 1;
    if (updated > 0 && now - updated <= 7 * dayMs) activeLast7Days += 1;
    if (created > 0 && age >= 7 * dayMs) {
      eligibleForRetention += 1;
      if (updated - created >= dayMs && now - updated <= 7 * dayMs) {
        retained7d += 1;
      }
    }
    if (p.premiumTier === 'premium') premiumUsers += 1;
    if ((p.suspicionCount || 0) > 0) totalFlaggedSuspicion += p.suspicionCount || 0;
    const lg = getLeagueForMmr(p.mmr ?? DEFAULT_MMR).id;
    dist[lg] += 1;
  }

  return {
    totalUsers: players.length,
    newLast7Days,
    newLast30Days,
    activeLast24h,
    activeLast7Days,
    retention7dPct:
      eligibleForRetention > 0 ? Math.round((retained7d / eligibleForRetention) * 100) : 0,
    premiumUsers,
    totalFlaggedSuspicion,
    leagueDistribution: dist,
  };
}

export async function submitModerationReport(
  reporterUid: string,
  targetUid: string,
  targetUsername: string,
  reason: string
): Promise<void> {
  const id = `rep-${Date.now().toString(36)}`;
  try {
    await setDoc(doc(db, 'moderation_reports', id), {
      targetUid,
      targetUsername: targetUsername.slice(0, 32),
      reason: reason.trim().slice(0, 240),
      reportedBy: reporterUid,
      status: 'open',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `moderation_reports/${id}`);
  }
}

export async function fetchModerationReportsAdmin(): Promise<ModerationReport[]> {
  try {
    const q = query(collection(db, 'moderation_reports'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as ModerationReport) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'moderation_reports');
  }
}

export async function resolveReportAdmin(
  reportId: string,
  status: 'resolved' | 'dismissed'
): Promise<void> {
  try {
    await updateDoc(doc(db, 'moderation_reports', reportId), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `moderation_reports/${reportId}`);
  }
}
