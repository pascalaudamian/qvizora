import { useEffect, useMemo, useState } from 'react';
import { Trophy, Flag, Play, RotateCcw, UserMinus, UserPlus, Crown } from 'lucide-react';
import { PlayerAvatar } from './PlayerAvatar';
import { LeagueBadge } from './LeagueBadge';
import { LEAGUE_DIVISIONS, DEFAULT_MMR, getLeagueForMmr } from '../shared/competitive';
import {
  DEFAULT_CATEGORIES,
  DIFFICULTY_CONFIG,
  DIFFICULTY_LEVELS,
  formatResponseTime,
  toCategoryKey,
  translateCategoryName,
  translateDifficulty,
} from '../shared/constants';
import { getUiDict } from '../shared/i18n';
import {
  fetchLeaderboard,
  submitModerationReport,
  toggleFriendUid,
} from '../lib/firestoreService';
import type {
  AppLanguage,
  DifficultyLevel,
  LeagueId,
  StatBucket,
  TriviaCategoryMeta,
  UserPublicProfile,
} from '../shared/types';

interface LeaderboardViewProps {
  currentUserProfile: UserPublicProfile | null;
  categories?: TriviaCategoryMeta[];
  language?: AppLanguage;
  onProfileUpdated: (profile: UserPublicProfile) => void;
  onRequireSignIn: () => void;
  onPlayCategory?: (categoryName: string) => void;
}

interface RankedLeaderboardEntry {
  profile: UserPublicProfile;
  points: number;
  correct: number;
  total: number;
  accuracy: number;
}

export function LeaderboardView({
  currentUserProfile,
  categories,
  language = 'en',
  onProfileUpdated,
  onRequireSignIn,
  onPlayCategory,
}: LeaderboardViewProps) {
  const dict = getUiDict(language);
  const isRo = language === 'ro';
  const [scope, setScope] = useState<'global' | 'friends'>('global');
  const [timeframe, setTimeframe] = useState<'ranked' | 'weekly' | 'monthly' | 'all'>('ranked');
  const [selectedLeague, setSelectedLeague] = useState<'all' | LeagueId>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState<'all' | DifficultyLevel>('all');
  const [rows, setRows] = useState<UserPublicProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const availableCategories = useMemo(
    () => (categories && categories.length > 0 ? categories : DEFAULT_CATEGORIES),
    [categories]
  );

  const isFiltered =
    selectedCategory !== 'all' || selectedDifficulty !== 'all' || selectedLeague !== 'all';

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    const queryMode =
      selectedCategory !== 'all' || selectedDifficulty !== 'all' ? 'all' : timeframe;
    fetchLeaderboard(queryMode, 100)
      .then((data) => {
        if (!active) return;
        setRows(data);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load rankings.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [timeframe, selectedCategory, selectedDifficulty]);

  const pointsKey =
    timeframe === 'weekly'
      ? 'weeklyPoints'
      : timeframe === 'monthly'
      ? 'monthlyPoints'
      : 'totalPoints';

  const activeCategoryMeta = useMemo(
    () => availableCategories.find((c) => c.name === selectedCategory) || null,
    [availableCategories, selectedCategory]
  );

  const visibleEntries = useMemo<RankedLeaderboardEntry[]>(() => {
    let scoped =
      scope === 'friends' && currentUserProfile
        ? rows.filter(
            (r) =>
              r.uid === currentUserProfile.uid ||
              currentUserProfile.friends.includes(r.uid)
          )
        : rows;

    if (selectedLeague !== 'all') {
      scoped = scoped.filter((p) => getLeagueForMmr(p.mmr ?? DEFAULT_MMR).id === selectedLeague);
    }

    const catDiffFiltered = selectedCategory !== 'all' || selectedDifficulty !== 'all';
    if (!catDiffFiltered) {
      return scoped.map((p) => {
        const total = p.totalQuestions || 0;
        const correct = p.correctAnswers || 0;
        return {
          profile: p,
          points: timeframe === 'ranked' ? Math.round(p.mmr ?? DEFAULT_MMR) : p[pointsKey] || 0,
          correct,
          total,
          accuracy: total > 0 ? Math.round((correct / total) * 100) : 0,
        };
      });
    }

    const catKey = selectedCategory !== 'all' ? toCategoryKey(selectedCategory) : '';
    const entries: RankedLeaderboardEntry[] = [];

    for (const p of scoped) {
      let bucket: StatBucket | undefined;
      if (selectedCategory !== 'all' && selectedDifficulty !== 'all') {
        bucket = p.comboStats?.[`${catKey}__${selectedDifficulty}`];
      } else if (selectedCategory !== 'all') {
        bucket = p.categoryStats?.[catKey];
      } else if (selectedDifficulty !== 'all') {
        bucket = p.difficultyStats?.[selectedDifficulty];
      }

      if (!bucket || bucket.total <= 0) continue;
      const accuracy = Math.round((bucket.correct / bucket.total) * 100);
      entries.push({
        profile: p,
        points: bucket.points || 0,
        correct: bucket.correct || 0,
        total: bucket.total || 0,
        accuracy,
      });
    }

    entries.sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      if (b.accuracy !== a.accuracy) return b.accuracy - a.accuracy;
      return b.correct - a.correct;
    });

    return entries;
  }, [
    rows,
    scope,
    currentUserProfile,
    timeframe,
    pointsKey,
    selectedCategory,
    selectedDifficulty,
    selectedLeague,
  ]);

  const activeFilterSummary = useMemo(() => {
    const parts: string[] = [];
    if (selectedLeague !== 'all') {
      const l = LEAGUE_DIVISIONS.find((d) => d.id === selectedLeague);
      if (l) parts.push(isRo ? `Liga ${l.name}` : `${l.name} League`);
    }
    if (selectedCategory !== 'all') parts.push(translateCategoryName(selectedCategory, language));
    if (selectedDifficulty !== 'all') parts.push(translateDifficulty(selectedDifficulty, language));
    return parts.join(' · ');
  }, [selectedCategory, selectedDifficulty, selectedLeague, isRo, language]);

  const handleToggleFriend = async (targetUid: string) => {
    if (!currentUserProfile) {
      onRequireSignIn();
      return;
    }
    const nextFriends = await toggleFriendUid(
      currentUserProfile.uid,
      currentUserProfile.friends,
      targetUid
    );
    onProfileUpdated({ ...currentUserProfile, friends: nextFriends });
  };

  const handleReport = async (target: UserPublicProfile) => {
    if (!currentUserProfile) {
      onRequireSignIn();
      return;
    }
    await submitModerationReport(
      currentUserProfile.uid,
      target.uid,
      target.username,
      'Flagged from leaderboard for username review.'
    );
    setToast(`Reported "${target.username}" for moderator review.`);
    setTimeout(() => setToast(null), 3000);
  };

  const resetFilters = () => {
    setSelectedCategory('all');
    setSelectedDifficulty('all');
    setSelectedLeague('all');
  };

  return (
    <div className="space-y-5 animate-qv-enter">
      {/* Header & Primary Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-extrabold text-3xl text-white flex items-center gap-2.5">
            <Trophy size={26} className="text-[#F5B731]" />
            {dict.leaderboard.title}
          </h1>
          <p className="text-sm text-[#9AA7C7] mt-1">
            {isFiltered
              ? isRo
                ? `Clasament filtrat pentru ${activeFilterSummary}.`
                : `Filtered standings for ${activeFilterSummary}.`
              : timeframe === 'ranked'
              ? dict.leaderboard.subtitle
              : isRo
              ? 'Clasament live actualizat automat după fiecare meci QVIZORA.'
              : 'Live persistent player standings powered by completed QVIZORA matches.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 max-w-full">
          {/* Scope segmented control */}
          <div className="flex items-center gap-1 p-1 bg-[#0B1124] border border-[#1F2B4D] rounded-xl">
            <button
              type="button"
              onClick={() => setScope('global')}
              className={`px-3.5 py-2 sm:py-1.5 min-h-[34px] sm:min-h-0 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                scope === 'global' ? 'bg-[#1A284E] text-white' : 'text-[#9AA7C7] hover:text-white'
              }`}
            >
              Global
            </button>
            <button
              type="button"
              onClick={() => setScope('friends')}
              className={`px-3.5 py-2 sm:py-1.5 min-h-[34px] sm:min-h-0 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                scope === 'friends' ? 'bg-[#1A284E] text-white' : 'text-[#9AA7C7] hover:text-white'
              }`}
            >
              {isRo ? 'Prieteni' : 'Friends'}
            </button>
          </div>

          {/* Timeframe segmented control */}
          <div
            className="flex items-center gap-1 p-1 bg-[#0B1124] border border-[#1F2B4D] rounded-xl max-w-full overflow-x-auto"
            title={isFiltered ? (isRo ? 'Filtrele pe categorie și dificultate afișează totalurile' : 'Category & difficulty filters display all-time totals') : undefined}
          >
            {(
              [
                { id: 'ranked', label: dict.leaderboard.rankedTab },
                { id: 'weekly', label: dict.leaderboard.weeklyTab },
                { id: 'monthly', label: dict.leaderboard.monthlyTab },
                { id: 'all', label: dict.leaderboard.globalTab },
              ] as const
            ).map((t) => {
              const catDiffActive = selectedCategory !== 'all' || selectedDifficulty !== 'all';
              const disabledForFilter = catDiffActive && t.id !== 'all';
              const isSelected = catDiffActive ? t.id === 'all' : timeframe === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  disabled={disabledForFilter}
                  onClick={() => setTimeframe(t.id)}
                  className={`px-3.5 py-2 sm:py-1.5 min-h-[34px] sm:min-h-0 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    isSelected
                      ? t.id === 'ranked'
                        ? 'bg-cyan-500/20 text-cyan-300 cursor-pointer'
                        : 'bg-[#F5B731]/20 text-[#F5B731] cursor-pointer'
                      : disabledForFilter
                      ? 'text-[#4F6085] cursor-not-allowed'
                      : 'text-[#9AA7C7] hover:text-white cursor-pointer'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Category & Difficulty Filter Chips */}
      <section
        aria-label="Ranking filters"
        className="qvizora-panel rounded-2xl p-4 space-y-3"
      >
        {/* Competitive Divisions */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 pb-2.5 border-b border-[#182341]">
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#647499] sm:w-20 shrink-0">
            {isRo ? 'Ligă' : 'League'}
          </span>
          <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0 sm:flex-wrap no-scrollbar">
            <button
              type="button"
              onClick={() => setSelectedLeague('all')}
              className={`px-3 py-1.5 min-h-[32px] sm:min-h-0 sm:py-1 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedLeague === 'all'
                  ? 'bg-[#1A2D5C] border-[#3B82F6] text-white'
                  : 'bg-[#080E20] border-[#1F2B4D] text-[#9AA7C7] hover:text-white'
              }`}
            >
              {dict.leaderboard.allDivisions}
            </button>
            {LEAGUE_DIVISIONS.map((div) => {
              const active = selectedLeague === div.id;
              return (
                <button
                  key={div.id}
                  type="button"
                  onClick={() => setSelectedLeague(active ? 'all' : div.id)}
                  className={`px-3 py-1.5 min-h-[32px] sm:min-h-0 sm:py-1 rounded-xl text-xs font-bold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active ? 'text-white' : 'bg-[#080E20] border-[#1F2B4D] text-[#9AA7C7] hover:text-white'
                  }`}
                  style={
                    active
                      ? { backgroundColor: div.bgTint, borderColor: `${div.color}99`, color: div.color }
                      : undefined
                  }
                >
                  {div.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Categories */}
        <div className="flex flex-col sm:flex-row sm:items-start gap-2.5">
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#647499] sm:w-20 sm:pt-1.5 shrink-0">
            {dict.common.category}
          </span>
          <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0 sm:flex-wrap no-scrollbar flex-1">
            <button
              type="button"
              aria-pressed={selectedCategory === 'all'}
              onClick={() => setSelectedCategory('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCategory === 'all'
                  ? 'bg-[#1A2D5C] border-[#3B82F6] text-white'
                  : 'bg-[#080E20] border-[#1F2B4D] text-[#9AA7C7] hover:text-white hover:border-[#3B82F6]/60'
              }`}
            >
              {isRo ? 'Toate Categoriile' : 'All Categories'}
            </button>

            {availableCategories.map((cat) => {
              const isActive = selectedCategory === cat.name;
              return (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setSelectedCategory(isActive ? 'all' : cat.name)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'text-white'
                      : 'bg-[#080E20] border-[#1F2B4D] text-[#9AA7C7] hover:text-white hover:border-[#3B82F6]/50'
                  }`}
                  style={
                    isActive
                      ? {
                          backgroundColor: `${cat.accent}24`,
                          borderColor: `${cat.accent}99`,
                          color: '#FFFFFF',
                        }
                      : undefined
                  }
                >
                  <span
                    className="h-2 w-2 rounded-full shrink-0"
                    style={{ backgroundColor: cat.accent }}
                    aria-hidden="true"
                  />
                  {translateCategoryName(cat.name, language)}
                </button>
              );
            })}
          </div>
        </div>

        {/* Difficulty */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2.5 border-t border-[#182341]">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#647499] sm:w-20 shrink-0">
              {isRo ? 'Nivel' : 'Difficulty'}
            </span>
            <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0 sm:flex-wrap no-scrollbar">
              <button
                type="button"
                aria-pressed={selectedDifficulty === 'all'}
                onClick={() => setSelectedDifficulty('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedDifficulty === 'all'
                    ? 'bg-[#1A2D5C] border-[#3B82F6] text-white'
                    : 'bg-[#080E20] border-[#1F2B4D] text-[#9AA7C7] hover:text-white hover:border-[#3B82F6]/60'
                }`}
              >
                {isRo ? 'Toate' : 'All Levels'}
              </button>

              {DIFFICULTY_LEVELS.map((diff) => {
                const cfg = DIFFICULTY_CONFIG[diff];
                const isActive = selectedDifficulty === diff;
                return (
                  <button
                    key={diff}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setSelectedDifficulty(isActive ? 'all' : diff)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'text-white'
                        : 'bg-[#080E20] border-[#1F2B4D] text-[#9AA7C7] hover:text-white hover:border-[#3B82F6]/50'
                    }`}
                    style={
                      isActive
                        ? {
                            backgroundColor: `${cfg.color}24`,
                            borderColor: `${cfg.color}99`,
                            color: cfg.color,
                          }
                        : undefined
                    }
                  >
                    {translateDifficulty(diff, language)}
                  </button>
                );
              })}
            </div>
          </div>

          {isFiltered && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 self-start sm:self-auto px-3 py-1.5 rounded-lg text-xs font-semibold text-[#9AA7C7] hover:text-white bg-[#080E20] border border-[#1F2B4D] hover:border-[#3B82F6]/60 transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw size={12} />
              {isRo ? 'Resetează' : 'Clear Filters'}
            </button>
          )}
        </div>
      </section>

      {toast && (
        <div className="rounded-xl bg-emerald-500/12 border border-emerald-500/35 px-4 py-2.5 text-sm text-emerald-200">
          {toast}
        </div>
      )}

      {error && (
        <div className="rounded-xl bg-rose-500/12 border border-rose-500/35 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      {/* Table */}
      <section className="qvizora-panel rounded-2xl overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-sm text-[#9AA7C7]">{dict.common.loading}</div>
        ) : visibleEntries.length === 0 ? (
          <div className="p-12 text-center space-y-4">
            <div className="space-y-1.5">
              <p className="font-display font-bold text-lg text-white">
                {isFiltered
                  ? isRo
                    ? `Niciun scor pentru ${activeFilterSummary} încă`
                    : `No ranked scores for ${activeFilterSummary} yet`
                  : scope === 'friends'
                  ? isRo
                    ? 'Nu ai adăugat prieteni încă'
                    : 'No friends added yet'
                  : dict.leaderboard.noEntries}
              </p>
              <p className="text-sm text-[#9AA7C7] max-w-md mx-auto">
                {isFiltered
                  ? isRo
                    ? 'Finalizează un meci în această categorie sau dificultate pentru locul #1.'
                    : 'Complete a match with questions in this category or difficulty to claim #1 on this board.'
                  : scope === 'friends'
                  ? isRo
                    ? 'Comută pe Global și adaugă prieteni pentru a compara scorurile.'
                    : 'Switch to Global and add players to track your rivalry head-to-head.'
                  : dict.leaderboard.signInPrompt}
              </p>
            </div>
            {isFiltered && (
              <div className="flex items-center justify-center gap-3 flex-wrap">
                {onPlayCategory && (
                  <button
                    type="button"
                    onClick={() =>
                      onPlayCategory(
                        activeCategoryMeta ? activeCategoryMeta.name : 'All Categories'
                      )
                    }
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-display font-bold text-xs text-white qvizora-gradient-btn cursor-pointer"
                  >
                    <Play size={14} fill="currentColor" />
                    {activeCategoryMeta
                      ? `${dict.common.play} ${translateCategoryName(activeCategoryMeta.name, language)}`
                      : isRo
                      ? 'Joacă un meci'
                      : 'Play a Match'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold text-[#9AA7C7] hover:text-white bg-[#080E20] border border-[#1F2B4D] hover:border-[#3B82F6] transition-colors cursor-pointer"
                >
                  <RotateCcw size={13} />
                  {isRo ? 'Afișează tot clasamentul' : 'Show All Rankings'}
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-[#647499] border-b border-[#1F2B4D]">
                <tr>
                  <th className="px-5 py-3.5 font-medium">{dict.leaderboard.rank}</th>
                  <th className="px-5 py-3.5 font-medium">{dict.leaderboard.player}</th>
                  <th className="px-5 py-3.5 font-medium">{isRo ? 'Ligă' : 'League'}</th>
                  <th className="px-5 py-3.5 font-medium text-right">
                    {selectedCategory !== 'all'
                      ? isRo
                        ? 'Puncte'
                        : 'Category Pts'
                      : selectedDifficulty !== 'all'
                      ? `${translateDifficulty(selectedDifficulty, language)} ${dict.common.pts}`
                      : timeframe === 'ranked'
                      ? dict.leaderboard.rating
                      : dict.leaderboard.points}
                  </th>
                  <th className="px-5 py-3.5 font-medium text-right">
                    {selectedCategory !== 'all' || selectedDifficulty !== 'all'
                      ? isRo
                        ? 'Răspunse'
                        : 'Answered'
                      : dict.leaderboard.wins}
                  </th>
                  <th className="px-5 py-3.5 font-medium text-right">{dict.leaderboard.accuracy}</th>
                  <th className="px-5 py-3.5 font-medium text-right">{isRo ? 'Viteză Medie' : 'Avg Speed'}</th>
                  <th className="px-5 py-3.5 font-medium text-right">{isRo ? 'Acțiuni' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#182341]">
                {visibleEntries.map((entry, idx) => {
                  const p = entry.profile;
                  const isMe = currentUserProfile?.uid === p.uid;
                  const isFriend = Boolean(currentUserProfile?.friends.includes(p.uid));

                  return (
                    <tr key={p.uid} className={isMe ? 'bg-[#101933]/80' : 'hover:bg-[#0D152C]'}>
                      <td
                        className={`px-5 py-3.5 font-mono-nums font-bold ${
                          idx === 0
                            ? 'text-[#F5B731]'
                            : idx === 1
                            ? 'text-slate-300'
                            : idx === 2
                            ? 'text-amber-600'
                            : 'text-[#647499]'
                        }`}
                      >
                        #{idx + 1}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <PlayerAvatar
                            username={p.username}
                            avatarId={p.avatarId}
                            color={p.avatarColor}
                            frameId={p.equippedFrame}
                            size="sm"
                          />
                          <div>
                            <div className="font-semibold text-white flex items-center gap-1.5">
                              <span>{p.username}</span>
                              {Boolean(p.seasonChampionSeasons?.length) && (
                                <span title="Season Champion">
                                  <Crown size={13} className="text-[#F5B731]" />
                                </span>
                              )}
                              {isMe && (
                                <span className="text-xs font-normal text-[#60A5FA]">(You)</span>
                              )}
                            </div>
                            <div className="text-xs text-[#647499]">
                              Level {p.level} · {p.gamesPlayed} matches
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <LeagueBadge mmr={p.mmr ?? DEFAULT_MMR} size="xs" />
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono-nums font-bold text-white">
                        {entry.points.toLocaleString()}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono-nums text-[#F5B731]">
                        {isFiltered ? `${entry.correct}/${entry.total}` : p.victories}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono-nums text-[#22D3EE]">
                        {entry.accuracy}%
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono-nums text-[#9AA7C7]">
                        {formatResponseTime(p.avgResponseMs)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        {!isMe && (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => void handleToggleFriend(p.uid)}
                              title={isFriend ? 'Remove friend' : 'Add friend'}
                              className="h-8 w-8 rounded-lg bg-[#080E20] border border-[#1F2B4D] hover:border-[#3B82F6] text-[#9AA7C7] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                            >
                              {isFriend ? <UserMinus size={14} /> : <UserPlus size={14} />}
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleReport(p)}
                              title="Report username"
                              className="h-8 w-8 rounded-lg bg-[#080E20] border border-[#1F2B4D] hover:border-rose-500/50 text-[#647499] hover:text-rose-300 flex items-center justify-center transition-colors cursor-pointer"
                            >
                              <Flag size={13} />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
