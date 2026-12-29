import { useEffect, useState } from 'react';
import {
  Award,
  BarChart3,
  Check,
  Crown,
  Globe,
  LogIn,
  LogOut,
  Palette,
  Save,
  Swords,
  Target,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { PlayerAvatar } from './PlayerAvatar';
import { DailyCheckInCard } from './DailyCheckInCard';
import { StreakMultiplierBanner } from './StreakMultiplierBanner';
import { QuestsChecklistPanel } from './QuestsChecklistPanel';
import { LeagueBadge } from './LeagueBadge';
import { CategoryMasteryTracker } from './CategoryMasteryTracker';
import {
  ACHIEVEMENT_BADGES,
  AVATAR_OPTIONS,
  SHOP_BADGES,
  calculateLevelFromXp,
  formatResponseTime,
} from '../shared/constants';
import {
  DEFAULT_MMR,
  PREMIUM_ACHIEVEMENTS,
  PREMIUM_THEMES,
  computePlayerWeakestCategory,
  getLeagueForMmr,
  getPromotionProgress,
} from '../shared/competitive';
import { ROMANIAN_QUESTIONS, SEED_QUESTIONS } from '../shared/questionsSeed';
import { fetchUserMatches, updateUserIdentity } from '../lib/firestoreService';
import type {
  AppLanguage,
  DifficultyLevel,
  MatchHistoryRecord,
  PremiumThemeId,
  UserPublicProfile,
} from '../shared/types';

interface ProfileViewProps {
  user: User | null;
  profile: UserPublicProfile | null;
  onProfileUpdated: (next: UserPublicProfile) => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onStartMatch?: () => void;
  language?: AppLanguage;
  activeTheme?: PremiumThemeId;
  onLanguageChange?: (lang: AppLanguage) => void;
  onSelectTheme?: (theme: PremiumThemeId) => Promise<void>;
  onOpenRanked?: () => void;
  onPlayCategory?: (categoryName: string) => void;
}

const BADGE_ENTER_DELAYS = [
  '[animation-delay:0ms]',
  '[animation-delay:45ms]',
  '[animation-delay:90ms]',
  '[animation-delay:135ms]',
  '[animation-delay:180ms]',
  '[animation-delay:225ms]',
  '[animation-delay:270ms]',
  '[animation-delay:315ms]',
] as const;

export function ProfileView({
  user,
  profile,
  onProfileUpdated,
  onSignIn,
  onSignOut,
  onStartMatch,
  language = 'en',
  activeTheme = 'default',
  onLanguageChange,
  onSelectTheme,
  onOpenRanked,
  onPlayCategory,
}: ProfileViewProps) {
  const [username, setUsername] = useState(profile?.username || '');
  const [avatarId, setAvatarId] = useState(profile?.avatarId || 'pulse');
  const [avatarColor, setAvatarColor] = useState(profile?.avatarColor || '#3B82F6');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [matches, setMatches] = useState<MatchHistoryRecord[]>([]);
  const [loadingMatches, setLoadingMatches] = useState(false);
  const [themeBusy, setThemeBusy] = useState<PremiumThemeId | null>(null);

  useEffect(() => {
    if (!profile) return;
    setUsername(profile.username);
    setAvatarId(profile.avatarId);
    setAvatarColor(profile.avatarColor);
  }, [profile]);

  useEffect(() => {
    if (!user) {
      setMatches([]);
      return;
    }
    let active = true;
    setLoadingMatches(true);
    fetchUserMatches(user.uid)
      .then((rows) => {
        if (active) setMatches(rows);
      })
      .catch(() => {
        if (active) setMatches([]);
      })
      .finally(() => {
        if (active) setLoadingMatches(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  if (!user || !profile) {
    return (
      <div className="qvizora-panel rounded-2xl p-10 sm:p-14 text-center max-w-xl mx-auto animate-qv-enter">
        <h1 className="font-display font-extrabold text-3xl text-white mb-3">
          Your QVIZORA Career
        </h1>
        <p className="text-sm sm:text-base text-[#9AA7C7] mb-7 leading-relaxed">
          Sign in with Google to save your custom avatar, lifetime points, victories, achievement badges, friend rankings, and full match history.
        </p>
        <button
          type="button"
          onClick={onSignIn}
          className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl font-display font-bold text-base text-white qvizora-gradient-btn cursor-pointer"
        >
          <LogIn size={18} />
          Sign in with Google
        </button>
      </div>
    );
  }

  const { level, currentLevelXp, nextLevelXp } = calculateLevelFromXp(profile.xp);
  const accuracyPct =
    profile.totalQuestions > 0
      ? Math.round((profile.correctAnswers / profile.totalQuestions) * 100)
      : 0;
  const mmr = profile.mmr ?? DEFAULT_MMR;
  const peakMmr = profile.peakMmr ?? mmr;
  const leagueDef = getLeagueForMmr(mmr);
  const promo = getPromotionProgress(mmr);
  const isPremium = profile.premiumTier === 'premium';
  const weakestCategory = computePlayerWeakestCategory(profile);
  const categoryRows = Object.entries(profile.categoryStats || {})
    .filter(([, b]) => b && b.total > 0)
    .map(([key, b]) => ({
      key,
      label: key.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      accuracy: Math.round((b.correct / b.total) * 100),
      correct: b.correct,
      total: b.total,
      points: b.points,
    }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 8);
  const difficultyOrder: DifficultyLevel[] = ['easy', 'medium', 'hard', 'expert'];
  const difficultyRows = difficultyOrder
    .map((d) => {
      const b = profile.difficultyStats?.[d];
      if (!b || b.total === 0) return null;
      return {
        difficulty: d,
        accuracy: Math.round((b.correct / b.total) * 100),
        correct: b.correct,
        total: b.total,
      };
    })
    .filter((r): r is NonNullable<typeof r> => Boolean(r));

  const handleThemePick = async (themeId: PremiumThemeId) => {
    if (!onSelectTheme) return;
    const def = PREMIUM_THEMES.find((t) => t.id === themeId);
    if (def?.isPremium && !isPremium) return;
    setThemeBusy(themeId);
    try {
      await onSelectTheme(themeId);
    } finally {
      setThemeBusy(null);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateUserIdentity(user.uid, { username, avatarId, avatarColor });
      onProfileUpdated({
        ...profile,
        username: username.trim().slice(0, 24) || profile.username,
        avatarId,
        avatarColor,
      });
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 animate-qv-enter">
      {/* Header identity & XP */}
      <section className="qvizora-panel rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <PlayerAvatar
            username={profile.username}
            avatarId={avatarId}
            color={avatarColor}
            frameId={profile.equippedFrame}
            glowId={profile.avatarGlow}
            size="lg"
          />
          <div className="space-y-1.5">
            <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-white flex flex-wrap items-center gap-2.5">
              <span>{profile.username}</span>
              <LeagueBadge mmr={mmr} league={leagueDef.id} size="sm" />
              {isPremium && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#F5B731]/15 border border-[#F5B731]/40 text-[#F5B731]">
                  <Crown size={11} />
                  Premium
                </span>
              )}
            </h1>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#9AA7C7]">
              <span className="text-[#F5B731] font-semibold">Level {level}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-nums">{profile.xp.toLocaleString()} XP</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-nums text-[#F5B731]">{(profile.qCoins || 0).toLocaleString()} Q-Coins</span>
              <span aria-hidden="true">·</span>
              <span>{user.email}</span>
            </div>
            <div className="w-56 sm:w-72 h-2 rounded-full bg-[#070C1B] overflow-hidden border border-[#1F2B4D]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#22D3EE] via-[#3B82F6] to-[#A855F7] transition-all duration-300"
                style={{ width: `${Math.min(100, Math.round((currentLevelXp / nextLevelXp) * 100))}%` }}
              />
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onSignOut}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-[#9AA7C7] hover:text-white bg-[#080E20] border border-[#1F2B4D] hover:border-rose-500/40 transition-colors self-start md:self-center cursor-pointer"
        >
          <LogOut size={15} />
          Sign Out
        </button>
      </section>

      {/* Daily Streak Reward Multiplier Banner */}
      <StreakMultiplierBanner
        variant="profile"
        uid={user.uid}
        profile={profile}
        language={language}
        onProfileUpdated={onProfileUpdated}
      />

      {/* Daily Check-In Streak Rewards */}
      <DailyCheckInCard
        uid={user.uid}
        profile={profile}
        onProfileUpdated={onProfileUpdated}
      />

      {/* Daily Quests & Achievement Checklist */}
      <QuestsChecklistPanel
        uid={user.uid}
        profile={profile}
        language={language}
        onProfileUpdated={onProfileUpdated}
        onStartMatch={onStartMatch}
      />

      {/* KPI Grid */}
      <section className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3.5">
        {[
          { label: 'Total Points', value: profile.totalPoints.toLocaleString(), color: '#F5B731' },
          { label: 'Q-Coins', value: (profile.qCoins || 0).toLocaleString(), color: '#F5B731' },
          { label: 'Victories', value: String(profile.victories), color: '#FFFFFF' },
          { label: 'Tourney Wins', value: String(profile.tournamentWins || 0), color: '#F5B731' },
          { label: 'Accuracy', value: `${accuracyPct}%`, color: '#22D3EE' },
          { label: 'Avg. Speed', value: formatResponseTime(profile.avgResponseMs), color: '#A855F7' },
          { label: 'Best Streak', value: String(profile.bestStreak), color: '#D946EF' },
        ].map((stat, idx) => {
          const isStreakHighlight = stat.label === 'Best Streak' && profile.bestStreak > 0;
          const delayClass = BADGE_ENTER_DELAYS[Math.min(idx, BADGE_ENTER_DELAYS.length - 1)];
          return (
            <div
              key={stat.label}
              className={`qvizora-panel rounded-2xl p-4 ${delayClass} ${
                isStreakHighlight ? 'qv-streak-magenta-pulse border-[#D946EF]/45!' : 'animate-qv-badge-enter'
              }`}
            >
              <div className="text-xs text-[#9AA7C7] mb-1">{stat.label}</div>
              <div className="font-mono-nums font-bold text-xl" style={{ color: stat.color }}>
                {stat.value}
              </div>
            </div>
          );
        })}
      </section>

      {/* Competitive League + Preferences Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-6 qvizora-panel rounded-2xl p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display font-bold text-lg text-white flex items-center gap-2">
                <Swords size={18} className="text-[#22D3EE]" />
                Competitive League Standing
              </h2>
              <p className="text-xs text-[#9AA7C7] mt-1">
                {leagueDef.description}
              </p>
            </div>
            <LeagueBadge mmr={mmr} league={leagueDef.id} size="md" showMmr />
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl bg-[#070C1B] border border-[#1F2B4D] p-3">
              <div className="text-[11px] text-[#647499]">Peak MMR</div>
              <div className="font-mono-nums font-bold text-base text-[#F5B731]">{peakMmr}</div>
            </div>
            <div className="rounded-xl bg-[#070C1B] border border-[#1F2B4D] p-3">
              <div className="text-[11px] text-[#647499]">Ranked W / L</div>
              <div className="font-mono-nums font-bold text-base text-white">
                {profile.rankedWins || 0} / {profile.rankedLosses || 0}
              </div>
            </div>
            <div className="rounded-xl bg-[#070C1B] border border-[#1F2B4D] p-3">
              <div className="text-[11px] text-[#647499]">Season Titles</div>
              <div className="font-mono-nums font-bold text-base text-[#D946EF]">
                {(profile.seasonChampionSeasons || []).length}
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-[#9AA7C7]">
              <span>
                {promo.next
                  ? `${promo.mmrNeeded} MMR to ${promo.next.name}`
                  : 'Apex Elite Division'}
              </span>
              <span className="font-mono-nums">{promo.progressPct}%</span>
            </div>
            <div className="h-2 rounded-full bg-[#070C1B] border border-[#1F2B4D] overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{ width: `${promo.progressPct}%`, background: leagueDef.color }}
              />
            </div>
          </div>

          {onOpenRanked && (
            <button
              type="button"
              onClick={onOpenRanked}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl font-display font-bold text-sm text-white qvizora-gradient-btn cursor-pointer"
            >
              <Swords size={15} />
              Enter Ranked Arena
            </button>
          )}
        </section>

        {/* Language & Cosmetic Theme Preferences */}
        <section className="lg:col-span-6 qvizora-panel rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-lg text-white flex items-center gap-2">
              <Palette size={18} className="text-[#A855F7]" />
              Language &amp; Cosmetic Themes
            </h2>
            {isPremium ? (
              <span className="text-[11px] font-semibold text-[#F5B731]">All Themes Unlocked</span>
            ) : (
              <span className="text-[11px] text-[#647499]">Cosmetic only · No pay-to-win</span>
            )}
          </div>

          <div>
            <div className="text-xs font-semibold text-[#9AA7C7] mb-2 flex items-center gap-1.5">
              <Globe size={13} />
              Interface &amp; Question Language
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {(
                [
                  { id: 'en', label: 'English (EN)', note: `${SEED_QUESTIONS.length} built-in Qs` },
                  { id: 'ro', label: 'Română (RO)', note: `${ROMANIAN_QUESTIONS.length} built-in Qs` },
                ] as const
              ).map((opt) => {
                const active = language === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onLanguageChange?.(opt.id)}
                    className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#101B38] border-[#22D3EE]'
                        : 'bg-[#070C1B] border-[#1F2B4D] hover:border-[#2F4273]'
                    }`}
                  >
                    <div className="text-sm font-bold text-white">{opt.label}</div>
                    <div className="text-[11px] text-[#9AA7C7]">{opt.note}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="text-xs font-semibold text-[#9AA7C7] mb-2">Arena Palette</div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {PREMIUM_THEMES.map((theme) => {
                const locked = theme.isPremium && !isPremium;
                const active = activeTheme === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    disabled={locked || themeBusy === theme.id}
                    onClick={() => void handleThemePick(theme.id)}
                    className={`p-2.5 rounded-xl border text-left transition-all ${
                      active
                        ? 'border-[#F5B731] bg-[#101933]'
                        : locked
                        ? 'border-[#1A2542] bg-[#070C1B] opacity-55 cursor-not-allowed'
                        : 'border-[#1F2B4D] bg-[#070C1B] hover:border-[#3B82F6] cursor-pointer'
                    }`}
                  >
                    <div
                      className="h-5 w-full rounded-md mb-1.5"
                      style={{ background: theme.previewGradient }}
                    />
                    <div className="text-[11px] font-semibold text-white truncate">{theme.name}</div>
                    <div className="text-[10px] text-[#647499]">
                      {active ? 'Active' : locked ? 'Premium' : 'Apply'}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* Advanced Statistics Panel */}
      <section className="qvizora-panel rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-lg text-white flex items-center gap-2">
              <BarChart3 size={18} className="text-[#22D3EE]" />
              Advanced Performance Analytics
            </h2>
            <p className="text-xs text-[#9AA7C7] mt-0.5">
              Category accuracy breakdown, difficulty calibration, and personalized focus recommendations.
            </p>
          </div>
          {weakestCategory && (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-500/12 border border-amber-500/35 text-xs text-amber-200">
              <Target size={13} />
              Focus Drill:{' '}
              <strong className="capitalize">
                {weakestCategory.categoryKey.replace(/-/g, ' ')} ({weakestCategory.accuracyPct}%)
              </strong>
            </div>
          )}
        </div>

        {categoryRows.length === 0 && difficultyRows.length === 0 ? (
          <div className="p-6 rounded-xl bg-[#070C1B] border border-[#1A2542] text-center text-sm text-[#9AA7C7]">
            Play matches to unlock your category accuracy bars and difficulty telemetry.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 space-y-2.5">
              <div className="text-xs font-semibold text-[#9AA7C7]">Category Accuracy</div>
              {categoryRows.map((row) => (
                <div key={row.key} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-white font-medium">{row.label}</span>
                    <span className="font-mono-nums text-[#9AA7C7]">
                      {row.correct}/{row.total} ·{' '}
                      <strong className="text-[#22D3EE]">{row.accuracy}%</strong>
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#070C1B] border border-[#1F2B4D] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#3B82F6] to-[#22D3EE]"
                      style={{ width: `${row.accuracy}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="lg:col-span-5 space-y-2.5">
              <div className="text-xs font-semibold text-[#9AA7C7]">Difficulty Breakdown</div>
              <div className="grid grid-cols-2 gap-3">
                {difficultyRows.map((row) => (
                  <div
                    key={row.difficulty}
                    className="rounded-xl bg-[#070C1B] border border-[#1F2B4D] p-3.5 space-y-1"
                  >
                    <div className="text-xs capitalize font-semibold text-[#9AA7C7]">
                      {row.difficulty}
                    </div>
                    <div className="font-mono-nums font-bold text-xl text-white">
                      {row.accuracy}%
                    </div>
                    <div className="text-[11px] font-mono-nums text-[#647499]">
                      {row.correct}/{row.total} correct
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Category Mastery & Unlockable Holographic Badge Frames */}
      <CategoryMasteryTracker
        uid={user.uid}
        profile={profile}
        matches={matches}
        language={language}
        onProfileUpdated={onProfileUpdated}
        onPlayCategory={onPlayCategory}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Identity Editor */}
        <form onSubmit={handleSaveProfile} className="lg:col-span-5 qvizora-panel rounded-2xl p-6 space-y-5">
          <h2 className="font-display font-bold text-lg text-white">Customize Player Identity</h2>

          <div>
            <label htmlFor="profile-username" className="block text-xs font-semibold text-[#9AA7C7] mb-2">
              Display Username
            </label>
            <input
              id="profile-username"
              type="text"
              value={username}
              minLength={2}
              maxLength={24}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-[#070C1B] border border-[#1F2B4D] focus:border-[#3B82F6] text-sm text-white focus:outline-none"
            />
          </div>

          <div>
            <div className="text-xs font-semibold text-[#9AA7C7] mb-2">Avatar Emblem</div>
            <div className="grid grid-cols-4 gap-2.5">
              {AVATAR_OPTIONS.map((opt) => {
                const active = avatarId === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setAvatarId(opt.id);
                      setAvatarColor(opt.color);
                    }}
                    className={`flex flex-col items-center gap-1.5 p-2.5 rounded-xl border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#101B38] border-[#3B82F6]'
                        : 'bg-[#080E20] border-[#1F2B4D] hover:border-[#2F4273]'
                    }`}
                  >
                    <PlayerAvatar
                      username={opt.label}
                      avatarId={opt.id}
                      color={opt.color}
                      size="sm"
                    />
                    <span className="text-[11px] text-[#9AA7C7]">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={saving || username.trim().length < 2}
            className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl font-display font-bold text-sm text-white qvizora-gradient-btn disabled:opacity-50 cursor-pointer"
          >
            {savedNotice ? <Check size={16} /> : <Save size={16} />}
            {savedNotice ? 'Profile Saved' : saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>

        {/* Badges Gallery */}
        <section className="lg:col-span-7 qvizora-panel rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-lg text-white flex items-center gap-2">
              <Award size={19} className="text-[#F5B731]" />
              Badges &amp; Prestige
            </h2>
            <span className="text-xs font-mono-nums text-[#9AA7C7]">
              {profile.badges.length} / {ACHIEVEMENT_BADGES.length + SHOP_BADGES.length} Unlocked
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              ...ACHIEVEMENT_BADGES.map((b) => ({ ...b, tag: 'Achievement' })),
              ...SHOP_BADGES.map((b) => ({ ...b, tag: 'Shop' })),
              ...PREMIUM_ACHIEVEMENTS.map((b) => ({ ...b, tag: 'Premium' })),
            ].map((badge, idx) => {
              const unlocked =
                profile.badges.includes(badge.id) ||
                (badge.id === 'prem-patron' && isPremium) ||
                (badge.id === 'prem-analyst' && profile.gamesPlayed >= 25) ||
                (badge.id === 'prem-customizer' &&
                  activeTheme !== 'default' &&
                  Boolean(profile.equippedFrame && profile.equippedFrame !== 'none'));
              const isStreakBadge = unlocked && /streak/i.test(badge.id);
              const delayClass = BADGE_ENTER_DELAYS[Math.min(idx, BADGE_ENTER_DELAYS.length - 1)];
              return (
                <div
                  key={badge.id}
                  className={`p-4 rounded-xl border transition-opacity ${delayClass} ${
                    isStreakBadge
                      ? 'qv-streak-magenta-pulse'
                      : unlocked
                      ? 'qv-streak-badge-pulse'
                      : 'animate-qv-badge-enter'
                  } ${
                    unlocked
                      ? isStreakBadge
                        ? 'bg-[#171235] border-[#D946EF]/60'
                        : 'bg-[#101933] border-[#F5B731]/50'
                      : 'bg-[#070C1B] border-[#1A2542] opacity-55'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-display font-bold text-sm text-white">
                      {badge.title}
                    </span>
                    <span
                      className="text-[11px] font-semibold"
                      style={{ color: unlocked ? (isStreakBadge ? '#E879F9' : '#F5B731') : '#647499' }}
                    >
                      {unlocked ? 'Unlocked' : badge.tag}
                    </span>
                  </div>
                  <p className="text-xs text-[#9AA7C7]">{badge.description}</p>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Match History */}
      <section className="qvizora-panel rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#1F2B4D] flex items-center justify-between">
          <h2 className="font-display font-bold text-base text-white">Recent Match History</h2>
          <span className="text-xs text-[#647499]">{matches.length} records</span>
        </div>
        {loadingMatches ? (
          <div className="p-8 text-center text-sm text-[#9AA7C7]">Loading matches...</div>
        ) : matches.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#9AA7C7]">
            Complete a solo or multiplayer match to record your game history here.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-[#647499] border-b border-[#1F2B4D]">
                <tr>
                  <th className="px-5 py-3 font-medium">Room</th>
                  <th className="px-5 py-3 font-medium">Mode</th>
                  <th className="px-5 py-3 font-medium">Category</th>
                  <th className="px-5 py-3 font-medium text-right">Rank</th>
                  <th className="px-5 py-3 font-medium text-right">Score</th>
                  <th className="px-5 py-3 font-medium text-right">MMR</th>
                  <th className="px-5 py-3 font-medium text-right">Accuracy</th>
                  <th className="px-5 py-3 font-medium text-right">Duration</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#182341]">
                {matches.map((m) => {
                  const delta = m.ratingDelta;
                  const durSec = m.durationMs ? Math.round(m.durationMs / 1000) : 0;
                  return (
                    <tr key={m.id || m.roomCode}>
                      <td className="px-5 py-3 font-mono-nums text-[#9AA7C7]">
                        <span>{m.roomCode}</span>
                        {m.language && (
                          <span className="ml-1.5 text-[10px] uppercase text-[#647499]">
                            {m.language}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3 text-white">
                        {m.isRanked ? (
                          <span className="inline-flex items-center gap-1 text-[#22D3EE] font-semibold">
                            <Swords size={12} />
                            Ranked
                          </span>
                        ) : m.mode === 'solo' ? (
                          'Solo'
                        ) : m.mode === 'multiplayer_turn' ? (
                          'Turn-Based'
                        ) : (
                          'Classic Race'
                        )}
                      </td>
                      <td className="px-5 py-3 text-[#9AA7C7]">{m.category}</td>
                      <td className={`px-5 py-3 text-right font-mono-nums font-bold ${m.playerRank === 1 ? 'text-[#F5B731]' : 'text-white'}`}>
                        #{m.playerRank}/{m.totalPlayers}
                      </td>
                      <td className="px-5 py-3 text-right font-mono-nums font-bold text-white">
                        {m.playerScore.toLocaleString()}
                      </td>
                      <td className="px-5 py-3 text-right font-mono-nums font-bold">
                        {m.isRanked && typeof delta === 'number' ? (
                          <span className={delta >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                            {delta >= 0 ? `+${delta}` : delta}
                          </span>
                        ) : (
                          <span className="text-[#647499]">—</span>
                        )}
                      </td>
                      <td className="px-5 py-3 text-right font-mono-nums text-[#22D3EE]">
                        {m.accuracyPct}%
                      </td>
                      <td className="px-5 py-3 text-right font-mono-nums text-[#9AA7C7]">
                        {durSec > 0 ? `${durSec}s` : formatResponseTime(m.avgResponseMs)}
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
