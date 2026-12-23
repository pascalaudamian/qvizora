import { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Brain,
  Crown,
  Database,
  Edit3,
  Plus,
  Radio,
  RefreshCw,
  Shield,
  ShieldAlert,
  Trash2,
  Users,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { LeagueBadge } from './LeagueBadge';
import { DEFAULT_MMR, LEAGUE_DIVISIONS } from '../shared/competitive';
import { ALL_SEED_QUESTIONS } from '../shared/questionsSeed';
import {
  deleteQuestionAdmin,
  fetchAllPlayersAdmin,
  fetchAllQuestionsAdmin,
  fetchAnalyticsPlayersSummary,
  fetchCategoriesAdmin,
  fetchModerationReportsAdmin,
  moderatePlayerAdmin,
  resolveReportAdmin,
  saveCategoryAdmin,
  saveQuestionAdmin,
  seedSampleQuestionsAdmin,
  setPremiumTierAdmin,
  type PlayerCohortSummary,
} from '../lib/firestoreService';
import type {
  ActiveRoomSummary,
  AppLanguage,
  DifficultyLevel,
  ModerationReport,
  QuestionDuplicateCluster,
  QuestionIntegrityIssue,
  QuestionTelemetrySummary,
  ServerAnalyticsSnapshot,
  TriviaCategoryMeta,
  TriviaQuestion,
  UserPublicProfile,
} from '../shared/types';

interface QuestionIntelligencePayload {
  generatedAt: number;
  totalQuestions: number;
  byLanguage: Record<AppLanguage, number>;
  duplicateClusters: QuestionDuplicateCluster[];
  integrityIssues: QuestionIntegrityIssue[];
  telemetry: QuestionTelemetrySummary[];
}

interface AdminPanelProps {
  user: User | null;
  isAdmin: boolean;
  onQuestionsChanged: () => void;
  onCategoriesChanged: () => void;
}

type AdminTab = 'analytics' | 'intelligence' | 'questions' | 'categories' | 'rooms' | 'players';

export function AdminPanel({
  user,
  isAdmin,
  onQuestionsChanged,
  onCategoriesChanged,
}: AdminPanelProps) {
  const [tab, setTab] = useState<AdminTab>('analytics');
  const [questions, setQuestions] = useState<TriviaQuestion[]>([]);
  const [categories, setCategories] = useState<TriviaCategoryMeta[]>([]);
  const [players, setPlayers] = useState<UserPublicProfile[]>([]);
  const [reports, setReports] = useState<ModerationReport[]>([]);
  const [activeRooms, setActiveRooms] = useState<ActiveRoomSummary[]>([]);
  const [serverAnalytics, setServerAnalytics] = useState<ServerAnalyticsSnapshot | null>(null);
  const [cohort, setCohort] = useState<PlayerCohortSummary | null>(null);
  const [intel, setIntel] = useState<QuestionIntelligencePayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [duplicateWarning, setDuplicateWarning] = useState<string | null>(null);

  // Question editor form
  const [editingId, setEditingId] = useState<string | null>(null);
  const [qText, setQText] = useState('');
  const [qCategory, setQCategory] = useState('General Knowledge');
  const [qDifficulty, setQDifficulty] = useState<DifficultyLevel>('easy');
  const [qOptions, setQOptions] = useState<[string, string, string, string]>(['', '', '', '']);
  const [qCorrect, setQCorrect] = useState(0);
  const [qExplanation, setQExplanation] = useState('');
  const [qStatus, setQStatus] = useState<'approved' | 'pending' | 'flagged'>('approved');

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 3200);
  };

  const authFetch = async (url: string, init?: RequestInit) => {
    const token = user ? await user.getIdToken() : '';
    return fetch(url, {
      ...init,
      headers: {
        ...(init?.headers || {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
  };

  const loadTabData = async (activeTab: AdminTab) => {
    if (!isAdmin || !user) return;
    setLoading(true);
    try {
      if (activeTab === 'analytics') {
        const [srvRes, cohortData] = await Promise.all([
          authFetch('/api/admin/analytics').then(async (r) => {
            if (!r.ok) throw new Error(`Analytics request failed (${r.status})`);
            return (await r.json()) as ServerAnalyticsSnapshot;
          }),
          fetchAnalyticsPlayersSummary(),
        ]);
        setServerAnalytics(srvRes);
        setCohort(cohortData);
      } else if (activeTab === 'intelligence') {
        const res = await authFetch('/api/questions/intelligence');
        if (!res.ok) throw new Error(`Intelligence audit failed (${res.status})`);
        const json = (await res.json()) as QuestionIntelligencePayload;
        setIntel(json);
      } else if (activeTab === 'questions') {
        const list = await fetchAllQuestionsAdmin();
        setQuestions(list);
      } else if (activeTab === 'categories') {
        const list = await fetchCategoriesAdmin();
        setCategories(list);
      } else if (activeTab === 'players') {
        const [pls, reps] = await Promise.all([
          fetchAllPlayersAdmin(),
          fetchModerationReportsAdmin(),
        ]);
        setPlayers(pls);
        setReports(reps);
      } else if (activeTab === 'rooms') {
        const res = await authFetch('/api/rooms/active');
        if (!res.ok) throw new Error(`Active rooms request failed (${res.status})`);
        const json = (await res.json()) as { rooms?: ActiveRoomSummary[] };
        setActiveRooms(json.rooms || []);
      }
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Failed to load admin data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadTabData(tab);
  }, [tab, isAdmin]);

  if (!user || !isAdmin) {
    return (
      <div className="qvizora-panel rounded-2xl p-10 text-center max-w-lg mx-auto animate-qv-enter">
        <div className="mx-auto mb-4 h-12 w-12 rounded-xl bg-amber-500/15 border border-amber-500/35 text-[#F5B731] flex items-center justify-center">
          <Shield size={24} />
        </div>
        <h1 className="font-display font-bold text-2xl text-white mb-2">Admin Access Required</h1>
        <p className="text-sm text-[#9AA7C7]">
          Sign in with an authorized administrator account to manage questions, categories, active rooms, and player moderation.
        </p>
      </div>
    );
  }

  const resetForm = () => {
    setEditingId(null);
    setQText('');
    setQCategory('General Knowledge');
    setQDifficulty('easy');
    setQOptions(['', '', '', '']);
    setQCorrect(0);
    setQExplanation('');
    setQStatus('approved');
    setDuplicateWarning(null);
  };

  const handleCheckDuplicate = async () => {
    if (qText.trim().length < 8) return;
    try {
      const res = await authFetch('/api/admin/check-duplicate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: qText }),
      });
      const json = (await res.json()) as {
        duplicate: boolean;
        matches: Array<{ text: string; similarity: number }>;
      };
      if (json.duplicate && json.matches.length > 0) {
        setDuplicateWarning(
          `Potential duplicate (${Math.round(json.matches[0].similarity * 100)}% match): "${json.matches[0].text}"`
        );
      } else {
        setDuplicateWarning(null);
        flash('No similar question detected.');
      }
    } catch {
      // ignore check error
    }
  };

  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (qText.trim().length < 8 || qOptions.some((o) => !o.trim())) {
      flash('Enter a valid question and all four answer options.');
      return;
    }
    await saveQuestionAdmin(user.uid, {
      id: editingId || undefined,
      text: qText,
      category: qCategory,
      difficulty: qDifficulty,
      options: qOptions,
      correctIndex: qCorrect,
      explanation: qExplanation,
      status: qStatus,
    });
    flash(editingId ? 'Question updated.' : 'Question added to Firestore.');
    resetForm();
    onQuestionsChanged();
    void loadTabData('questions');
  };

  const handleEditQuestion = (q: TriviaQuestion) => {
    setEditingId(q.id);
    setQText(q.text);
    setQCategory(q.category);
    setQDifficulty(q.difficulty);
    setQOptions([...q.options] as [string, string, string, string]);
    setQCorrect(q.correctIndex);
    setQExplanation(q.explanation || '');
    setQStatus(q.status);
    setDuplicateWarning(null);
  };

  const handleDeleteQuestion = async (id: string) => {
    await deleteQuestionAdmin(id);
    flash('Question deleted.');
    onQuestionsChanged();
    void loadTabData('questions');
  };

  const handleSeedSamples = async () => {
    const count = await seedSampleQuestionsAdmin(user.uid);
    flash(`Seeded ${count} sample questions into Firestore.`);
    onQuestionsChanged();
    void loadTabData('questions');
  };

  const handleToggleCategory = async (cat: TriviaCategoryMeta) => {
    await saveCategoryAdmin({ ...cat, enabled: !cat.enabled });
    flash(`${cat.name} ${!cat.enabled ? 'enabled' : 'disabled'}.`);
    onCategoriesChanged();
    void loadTabData('categories');
  };

  return (
    <div className="space-y-6 animate-qv-enter">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-extrabold text-3xl text-white flex items-center gap-2.5">
            <Shield size={26} className="text-[#A855F7]" />
            Admin Studio
          </h1>
          <p className="text-sm text-[#9AA7C7] mt-1">
            Manage trivia content, duplicate checks, live rooms, and player moderation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0B1124] border border-[#1F2B4D] rounded-xl">
          {(
            [
              { id: 'analytics', label: 'Analytics' },
              { id: 'intelligence', label: 'Intelligence' },
              { id: 'questions', label: 'Questions' },
              { id: 'categories', label: 'Categories' },
              { id: 'rooms', label: 'Active Rooms' },
              { id: 'players', label: 'Players & Reports' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                tab === t.id ? 'bg-[#1D2B54] text-white' : 'text-[#9AA7C7] hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {notice && (
        <div className="rounded-xl bg-emerald-500/12 border border-emerald-500/35 px-4 py-2.5 text-sm text-emerald-200">
          {notice}
        </div>
      )}

      {/* ANALYTICS DASHBOARD TAB */}
      {tab === 'analytics' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-lg text-white flex items-center gap-2">
              <Activity size={18} className="text-[#22D3EE]" />
              Platform Telemetry &amp; Retention
            </h2>
            <button
              type="button"
              onClick={() => void loadTabData('analytics')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9AA7C7] hover:text-white cursor-pointer"
            >
              <RefreshCw size={13} />
              Refresh
            </button>
          </div>

          <section className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            {[
              {
                label: 'DAU (24h)',
                value: String(Math.max(cohort?.activeLast24h || 0, serverAnalytics?.dau || 0)),
                sub: `${serverAnalytics?.dau || 0} server WS · ${cohort?.activeLast24h || 0} Firestore`,
                color: '#22D3EE',
              },
              {
                label: 'MAU (30d)',
                value: String(Math.max(cohort?.totalUsers || 0, serverAnalytics?.mau || 0)),
                sub: `${serverAnalytics?.mau || 0} server active · ${cohort?.totalUsers || 0} registered`,
                color: '#3B82F6',
              },
              {
                label: 'New Signups (7d / 30d)',
                value: `${cohort?.newLast7Days ?? 0} / ${cohort?.newLast30Days ?? 0}`,
                sub: 'From Firestore timestamps',
                color: '#A855F7',
              },
              {
                label: 'D7 Retention',
                value: `${cohort?.retention7dPct ?? 0}%`,
                sub: 'Users active after day 1',
                color: '#10B981',
              },
              {
                label: 'Matches Played',
                value: String(serverAnalytics?.totalMatchesPlayed ?? 0),
                sub: `${serverAnalytics?.rankedMatchesPlayed ?? 0} ranked (since boot)`,
                color: '#F5B731',
              },
              {
                label: 'Avg. Match Duration',
                value: `${Math.round((serverAnalytics?.avgMatchDurationMs || 0) / 1000)}s`,
                sub: 'Server-measured',
                color: '#FFFFFF',
              },
              {
                label: 'Premium Members',
                value: String(cohort?.premiumUsers ?? 0),
                sub: 'Cosmetic tier (admin/Stripe)',
                color: '#D946EF',
              },
              {
                label: 'Flagged Events',
                value: String(
                  (serverAnalytics?.antiCheat.suspiciousSpeedCount || 0) +
                    (serverAnalytics?.antiCheat.replayRejectedCount || 0) +
                    (serverAnalytics?.antiCheat.duplicateRejectedCount || 0) +
                    (serverAnalytics?.antiCheat.rateLimitedCount || 0)
                ),
                sub: `${cohort?.totalFlaggedSuspicion ?? 0} profile flags`,
                color: '#F43F5E',
              },
            ].map((kpi) => (
              <div key={kpi.label} className="qvizora-panel rounded-2xl p-4 space-y-1">
                <div className="text-xs text-[#9AA7C7]">{kpi.label}</div>
                <div className="font-mono-nums font-bold text-2xl" style={{ color: kpi.color }}>
                  {kpi.value}
                </div>
                <div className="text-[11px] text-[#647499]">{kpi.sub}</div>
              </div>
            ))}
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* League Distribution */}
            <section className="lg:col-span-6 qvizora-panel rounded-2xl p-6 space-y-4">
              <h3 className="font-display font-bold text-base text-white flex items-center gap-2">
                <Users size={16} className="text-[#F5B731]" />
                League Distribution (Firestore)
              </h3>
              <div className="space-y-3">
                {LEAGUE_DIVISIONS.map((div) => {
                  const count = cohort?.leagueDistribution[div.id] || 0;
                  const pct =
                    cohort && cohort.totalUsers > 0
                      ? Math.round((count / cohort.totalUsers) * 100)
                      : 0;
                  return (
                    <div key={div.id} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold" style={{ color: div.color }}>
                          {div.name} ({div.minMmr}+)
                        </span>
                        <span className="font-mono-nums text-[#9AA7C7]">
                          {count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[#070C1B] border border-[#1F2B4D] overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${pct}%`, background: div.color }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Matchmaking & Revenue */}
            <div className="lg:col-span-6 space-y-6">
              <section className="qvizora-panel rounded-2xl p-6 space-y-3">
                <h3 className="font-display font-bold text-base text-white">
                  Matchmaking Performance
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                  <div className="rounded-xl bg-[#070C1B] border border-[#1F2B4D] p-3">
                    <div className="text-[11px] text-[#647499]">Queue Now</div>
                    <div className="font-mono-nums font-bold text-lg text-[#22D3EE]">
                      {serverAnalytics?.matchmaking.currentQueueSize ?? 0}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#070C1B] border border-[#1F2B4D] p-3">
                    <div className="text-[11px] text-[#647499]">Human Pairs</div>
                    <div className="font-mono-nums font-bold text-lg text-emerald-400">
                      {serverAnalytics?.matchmaking.humanMatches ?? 0}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#070C1B] border border-[#1F2B4D] p-3">
                    <div className="text-[11px] text-[#647499]">Bot Fallbacks</div>
                    <div className="font-mono-nums font-bold text-lg text-amber-300">
                      {serverAnalytics?.matchmaking.botFallbacks ?? 0}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#070C1B] border border-[#1F2B4D] p-3">
                    <div className="text-[11px] text-[#647499]">Avg Wait</div>
                    <div className="font-mono-nums font-bold text-lg text-white">
                      {Math.round((serverAnalytics?.matchmaking.avgWaitMs || 0) / 1000)}s
                    </div>
                  </div>
                </div>
              </section>

              <section className="qvizora-panel rounded-2xl p-6 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-bold text-base text-white">
                    Revenue Metrics (Stripe)
                  </h3>
                  <span
                    className={`text-xs font-semibold ${
                      serverAnalytics?.revenue.configured ? 'text-emerald-400' : 'text-amber-300'
                    }`}
                  >
                    {serverAnalytics?.revenue.configured ? 'Connected' : 'External Setup Required'}
                  </span>
                </div>
                <p className="text-xs text-[#9AA7C7] leading-relaxed">
                  {serverAnalytics?.revenue.note ||
                    'Connect STRIPE_SECRET_KEY and webhook handler to track live MRR and subscriptions.'}
                </p>
                {serverAnalytics?.revenue.configured && (
                  <div className="font-mono-nums text-lg font-bold text-white pt-1">
                    ${(serverAnalytics.revenue.mrrCents / 100).toFixed(2)} MRR ·{' '}
                    {serverAnalytics.revenue.activeSubscribers} active subscribers
                  </div>
                )}
              </section>
            </div>
          </div>

          {/* Anti-Cheat Audit Log */}
          <section className="qvizora-panel rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#1F2B4D] flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-display font-bold text-base text-white flex items-center gap-2">
                <ShieldAlert size={16} className="text-rose-400" />
                Anti-Cheat Enforcement Log
              </h3>
              <div className="flex flex-wrap items-center gap-3 text-xs font-mono-nums text-[#9AA7C7]">
                <span>Rate: {serverAnalytics?.antiCheat.rateLimitedCount ?? 0}</span>
                <span>Duplicate: {serverAnalytics?.antiCheat.duplicateRejectedCount ?? 0}</span>
                <span>Replay: {serverAnalytics?.antiCheat.replayRejectedCount ?? 0}</span>
                <span>Speed: {serverAnalytics?.antiCheat.suspiciousSpeedCount ?? 0}</span>
              </div>
            </div>
            {(serverAnalytics?.antiCheat.recentEvents || []).length === 0 ? (
              <div className="p-6 text-center text-sm text-[#9AA7C7]">
                No anti-cheat violations recorded since server start.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="text-[#647499] border-b border-[#1F2B4D]">
                    <tr>
                      <th className="px-4 py-2.5">Type</th>
                      <th className="px-4 py-2.5">Severity</th>
                      <th className="px-4 py-2.5">Player</th>
                      <th className="px-4 py-2.5">Match</th>
                      <th className="px-4 py-2.5">Reason</th>
                      <th className="px-4 py-2.5">Action</th>
                      <th className="px-4 py-2.5 text-right">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#182341]">
                    {serverAnalytics?.antiCheat.recentEvents.slice(0, 20).map((ev, i) => (
                      <tr key={`${ev.at}-${i}`}>
                        <td className="px-4 py-2.5 font-semibold text-rose-300">{ev.kind}</td>
                        <td className="px-4 py-2.5 uppercase text-[10px] font-bold">
                          <span
                            className={
                              ev.severity === 'high'
                                ? 'text-rose-400'
                                : ev.severity === 'medium'
                                ? 'text-amber-300'
                                : 'text-slate-300'
                            }
                          >
                            {ev.severity || 'low'}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 font-mono-nums text-[#9AA7C7]">
                          {ev.playerId.slice(0, 14)}
                        </td>
                        <td className="px-4 py-2.5 font-mono-nums text-[#647499]">
                          {ev.matchId || 'n/a'}
                        </td>
                        <td className="px-4 py-2.5 text-white">{ev.detectionReason || ev.detail}</td>
                        <td className="px-4 py-2.5 text-[#22D3EE]">{ev.actionTaken || 'logged'}</td>
                        <td className="px-4 py-2.5 text-right font-mono-nums text-[#647499]">
                          {new Date(ev.at).toLocaleTimeString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {/* QUESTION INTELLIGENCE TAB */}
      {tab === 'intelligence' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-lg text-white flex items-center gap-2">
              <Brain size={18} className="text-[#A855F7]" />
              Question Intelligence &amp; Difficulty Calibration
            </h2>
            <button
              type="button"
              onClick={() => void loadTabData('intelligence')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9AA7C7] hover:text-white cursor-pointer"
            >
              <RefreshCw size={13} />
              Run Audit
            </button>
          </div>

          <section className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            <div className="qvizora-panel rounded-2xl p-4">
              <div className="text-xs text-[#9AA7C7]">Total Active Pool</div>
              <div className="font-mono-nums font-bold text-2xl text-white">
                {intel?.totalQuestions ?? 0}
              </div>
            </div>
            <div className="qvizora-panel rounded-2xl p-4">
              <div className="text-xs text-[#9AA7C7]">English / Romanian</div>
              <div className="font-mono-nums font-bold text-2xl text-[#22D3EE]">
                {intel?.byLanguage.en ?? 0} / {intel?.byLanguage.ro ?? 0}
              </div>
            </div>
            <div className="qvizora-panel rounded-2xl p-4">
              <div className="text-xs text-[#9AA7C7]">Near-Duplicate Pairs</div>
              <div className="font-mono-nums font-bold text-2xl text-amber-300">
                {intel?.duplicateClusters.length ?? 0}
              </div>
            </div>
            <div className="qvizora-panel rounded-2xl p-4">
              <div className="text-xs text-[#9AA7C7]">Integrity Advisories</div>
              <div className="font-mono-nums font-bold text-2xl text-rose-300">
                {intel?.integrityIssues.length ?? 0}
              </div>
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="qvizora-panel rounded-2xl p-5 space-y-3">
              <h3 className="font-display font-bold text-base text-white">Duplicate Clusters</h3>
              {!intel || intel.duplicateClusters.length === 0 ? (
                <p className="text-xs text-emerald-300">
                  Zero duplicate or near-duplicate pairs detected above 72% similarity.
                </p>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {intel.duplicateClusters.map((c, idx) => (
                    <div key={idx} className="p-3 rounded-xl bg-[#070C1B] border border-amber-500/30 text-xs space-y-1">
                      <div className="flex justify-between text-amber-300 font-semibold">
                        <span>{Math.round(c.similarity * 100)}% similarity</span>
                        <span className="uppercase">{c.language}</span>
                      </div>
                      <div className="text-white">A: {c.aText}</div>
                      <div className="text-[#9AA7C7]">B: {c.bText}</div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="qvizora-panel rounded-2xl p-5 space-y-3">
              <h3 className="font-display font-bold text-base text-white">Answer Integrity Validator</h3>
              {!intel || intel.integrityIssues.length === 0 ? (
                <p className="text-xs text-emerald-300">
                  All active questions pass structure, uniqueness, and explanation checks.
                </p>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {intel.integrityIssues.slice(0, 20).map((item) => (
                    <div key={item.id} className="p-3 rounded-xl bg-[#070C1B] border border-rose-500/30 text-xs space-y-1">
                      <div className="text-white font-medium">{item.text}</div>
                      <div className="text-rose-300">{item.issues.join(' · ')}</div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          <section className="qvizora-panel rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#1F2B4D]">
              <h3 className="font-display font-bold text-base text-white">
                Question Telemetry &amp; Calibration Recommendations
              </h3>
            </div>
            <div className="overflow-x-auto max-h-96 overflow-y-auto">
              <table className="w-full text-xs text-left">
                <thead className="text-[#647499] border-b border-[#1F2B4D] sticky top-0 bg-[#0B1124]">
                  <tr>
                    <th className="px-5 py-3">Question</th>
                    <th className="px-4 py-3">Lang</th>
                    <th className="px-4 py-3">Current</th>
                    <th className="px-4 py-3 text-right">Attempts</th>
                    <th className="px-4 py-3 text-right">Accuracy</th>
                    <th className="px-5 py-3">Calibration</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#182341]">
                  {(intel?.telemetry || []).slice(0, 60).map((t) => (
                    <tr key={t.questionId}>
                      <td className="px-5 py-2.5 text-white max-w-md truncate">{t.text}</td>
                      <td className="px-4 py-2.5 uppercase text-[#9AA7C7]">{t.language}</td>
                      <td className="px-4 py-2.5 capitalize text-[#9AA7C7]">{t.difficulty}</td>
                      <td className="px-4 py-2.5 text-right font-mono-nums text-white">{t.attempts}</td>
                      <td className="px-4 py-2.5 text-right font-mono-nums text-[#22D3EE]">
                        {t.attempts > 0 ? `${t.accuracyPct}%` : '—'}
                      </td>
                      <td className="px-5 py-2.5 text-[#9AA7C7]">{t.calibrationNote}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* QUESTIONS TAB */}
      {tab === 'questions' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={handleSaveQuestion} className="lg:col-span-5 qvizora-panel rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-lg text-white">
                {editingId ? 'Edit Question' : 'Add Question'}
              </h2>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs text-[#9AA7C7] hover:text-white cursor-pointer"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#9AA7C7] mb-1.5">Question Text</label>
              <textarea
                rows={3}
                value={qText}
                onChange={(e) => setQText(e.target.value)}
                onBlur={() => void handleCheckDuplicate()}
                placeholder="Write a clear, unambiguous trivia prompt..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#070C1B] border border-[#1F2B4D] focus:border-[#3B82F6] text-sm text-white focus:outline-none resize-none"
              />
              <button
                type="button"
                onClick={() => void handleCheckDuplicate()}
                className="mt-1.5 text-xs text-[#22D3EE] hover:underline cursor-pointer"
              >
                Check for duplicates
              </button>
            </div>

            {duplicateWarning && (
              <div className="flex items-start gap-2 rounded-xl bg-amber-500/12 border border-amber-500/40 p-3 text-xs text-amber-200">
                <AlertTriangle size={14} className="shrink-0 mt-0.5" />
                <span>{duplicateWarning}</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#9AA7C7] mb-1.5">Category</label>
                <select
                  value={qCategory}
                  onChange={(e) => setQCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#070C1B] border border-[#1F2B4D] text-sm text-white focus:outline-none"
                >
                  {[
                    'General Knowledge', 'Geography', 'History', 'Science',
                    'Technology', 'Movies and TV', 'Music', 'Sports',
                    'Gaming', 'Literature', 'Art and Culture', 'Nature',
                  ].map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#9AA7C7] mb-1.5">Difficulty</label>
                <select
                  value={qDifficulty}
                  onChange={(e) => setQDifficulty(e.target.value as DifficultyLevel)}
                  className="w-full px-3 py-2 rounded-xl bg-[#070C1B] border border-[#1F2B4D] text-sm text-white focus:outline-none"
                >
                  <option value="easy">Easy (100 pts)</option>
                  <option value="medium">Medium (200 pts)</option>
                  <option value="hard">Hard (300 pts)</option>
                  <option value="expert">Expert (500 pts)</option>
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#9AA7C7]">Answer Options (select correct)</div>
              {qOptions.map((opt, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="correctIdx"
                    checked={qCorrect === idx}
                    onChange={() => setQCorrect(idx)}
                    aria-label={`Mark option ${idx + 1} correct`}
                    className="accent-[#10B981]"
                  />
                  <input
                    type="text"
                    value={opt}
                    onChange={(e) => {
                      const next = [...qOptions] as [string, string, string, string];
                      next[idx] = e.target.value;
                      setQOptions(next);
                    }}
                    placeholder={`Option ${idx + 1}`}
                    className="flex-1 px-3 py-2 rounded-xl bg-[#070C1B] border border-[#1F2B4D] focus:border-[#3B82F6] text-sm text-white focus:outline-none"
                  />
                </div>
              ))}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#9AA7C7] mb-1.5">Explanation</label>
              <input
                type="text"
                value={qExplanation}
                onChange={(e) => setQExplanation(e.target.value)}
                placeholder="Brief factual explanation shown after answer reveal"
                className="w-full px-3.5 py-2 rounded-xl bg-[#070C1B] border border-[#1F2B4D] text-sm text-white focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-3">
              <select
                value={qStatus}
                onChange={(e) => setQStatus(e.target.value as 'approved' | 'pending' | 'flagged')}
                className="px-3 py-2.5 rounded-xl bg-[#070C1B] border border-[#1F2B4D] text-sm text-white focus:outline-none"
              >
                <option value="approved">Approved</option>
                <option value="pending">Pending Review</option>
                <option value="flagged">Flagged</option>
              </select>
              <button
                type="submit"
                className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 rounded-xl font-display font-bold text-sm text-white qvizora-gradient-btn cursor-pointer"
              >
                <Plus size={16} />
                {editingId ? 'Save Changes' : 'Add Question'}
              </button>
            </div>
          </form>

          <section className="lg:col-span-7 qvizora-panel rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#1F2B4D] flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display font-bold text-base text-white">
                Firestore Question Bank ({questions.length})
              </h2>
              <button
                type="button"
                onClick={() => void handleSeedSamples()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-[#101933] border border-[#2F4273] hover:border-[#22D3EE] transition-colors cursor-pointer"
              >
                <Database size={14} />
                Seed 24 Sample Questions
              </button>
            </div>

            {loading ? (
              <div className="p-8 text-center text-sm text-[#9AA7C7]">Loading questions...</div>
            ) : questions.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#9AA7C7]">
                No custom Firestore questions yet. The built-in {ALL_SEED_QUESTIONS.length.toLocaleString()}-question bilingual EN/RO pool is live — click “Seed 24 Sample Questions” or add your own on the left.
              </div>
            ) : (
              <div className="divide-y divide-[#182341] max-h-[540px] overflow-y-auto">
                {questions.map((q) => (
                  <div key={q.id} className="p-4 flex items-start justify-between gap-4 hover:bg-[#0D152C]">
                    <div className="min-w-0 space-y-1">
                      <div className="text-xs text-[#9AA7C7]">
                        <span>{q.category}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="capitalize">{q.difficulty}</span>
                        <span aria-hidden="true"> · </span>
                        <span className={q.status === 'approved' ? 'text-emerald-400' : 'text-amber-300'}>
                          {q.status}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-white">{q.text}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleEditQuestion(q)}
                        aria-label="Edit question"
                        className="h-8 w-8 rounded-lg bg-[#080E20] border border-[#1F2B4D] hover:border-[#3B82F6] text-[#9AA7C7] hover:text-white flex items-center justify-center cursor-pointer"
                      >
                        <Edit3 size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteQuestion(q.id)}
                        aria-label="Delete question"
                        className="h-8 w-8 rounded-lg bg-[#080E20] border border-[#1F2B4D] hover:border-rose-500/50 text-[#9AA7C7] hover:text-rose-300 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* CATEGORIES TAB */}
      {tab === 'categories' && (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.map((cat) => (
            <div key={cat.id} className="qvizora-panel rounded-2xl p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-display font-bold text-base text-white">{cat.name}</span>
                  <span className="text-xs font-semibold" style={{ color: cat.enabled ? '#10B981' : '#F43F5E' }}>
                    {cat.enabled ? 'Enabled' : 'Hidden'}
                  </span>
                </div>
                <p className="text-xs text-[#9AA7C7]">{cat.description}</p>
              </div>
              <button
                type="button"
                onClick={() => void handleToggleCategory(cat)}
                className="w-full py-2 rounded-xl text-xs font-semibold bg-[#101933] border border-[#2F4273] hover:border-[#3B82F6] text-white cursor-pointer"
              >
                {cat.enabled ? 'Disable Category' : 'Enable Category'}
              </button>
            </div>
          ))}
        </section>
      )}

      {/* ACTIVE ROOMS TAB */}
      {tab === 'rooms' && (
        <section className="qvizora-panel rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#1F2B4D] flex items-center justify-between">
            <h2 className="font-display font-bold text-base text-white flex items-center gap-2">
              <Radio size={16} className="text-[#22D3EE]" />
              Live Multiplayer Rooms ({activeRooms.length})
            </h2>
            <button
              type="button"
              onClick={() => void loadTabData('rooms')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9AA7C7] hover:text-white cursor-pointer"
            >
              <RefreshCw size={13} />
              Refresh
            </button>
          </div>
          {activeRooms.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#9AA7C7]">
              No active multiplayer rooms running right now.
            </div>
          ) : (
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-[#647499] border-b border-[#1F2B4D]">
                <tr>
                  <th className="px-5 py-3">Code</th>
                  <th className="px-5 py-3">Mode</th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Players</th>
                  <th className="px-5 py-3 text-right">Progress</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#182341]">
                {activeRooms.map((r) => (
                  <tr key={r.roomCode}>
                    <td className="px-5 py-3 font-mono-nums font-bold text-white">{r.roomCode}</td>
                    <td className="px-5 py-3 text-[#9AA7C7]">{r.mode === 'multiplayer_turn' ? 'Turn-Based' : 'Classic Race'}</td>
                    <td className="px-5 py-3 text-[#9AA7C7]">{r.category}</td>
                    <td className="px-5 py-3 capitalize text-[#22D3EE]">{r.status}</td>
                    <td className="px-5 py-3 text-right font-mono-nums text-white">{r.playerCount}/{r.maxPlayers}</td>
                    <td className="px-5 py-3 text-right font-mono-nums text-[#9AA7C7]">
                      Q{Math.min(r.currentQuestionIndex + 1, r.totalQuestions)}/{r.totalQuestions}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}

      {/* PLAYERS & MODERATION TAB */}
      {tab === 'players' && (
        <div className="space-y-6">
          {reports.length > 0 && (
            <section className="qvizora-panel rounded-2xl overflow-hidden">
              <div className="px-5 py-4 border-b border-[#1F2B4D]">
                <h2 className="font-display font-bold text-base text-white">Moderation Queue ({reports.length})</h2>
              </div>
              <div className="divide-y divide-[#182341]">
                {reports.map((rep) => (
                  <div key={rep.id} className="p-4 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <div className="font-semibold text-white text-sm">{rep.targetUsername}</div>
                      <div className="text-xs text-[#9AA7C7]">{rep.reason} · Status: {rep.status}</div>
                    </div>
                    {rep.status === 'open' && rep.id && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            await moderatePlayerAdmin(rep.targetUid, { username: 'PlayerRenamed', isFlagged: true });
                            await resolveReportAdmin(rep.id!, 'resolved');
                            flash('Username reset and report resolved.');
                            void loadTabData('players');
                          }}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500/20 text-amber-200 cursor-pointer"
                        >
                          Rename & Resolve
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await resolveReportAdmin(rep.id!, 'dismissed');
                            flash('Report dismissed.');
                            void loadTabData('players');
                          }}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#101933] text-[#9AA7C7] cursor-pointer"
                        >
                          Dismiss
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="qvizora-panel rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#1F2B4D]">
              <h2 className="font-display font-bold text-base text-white">Registered Players ({players.length})</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-[#647499] border-b border-[#1F2B4D]">
                  <tr>
                    <th className="px-5 py-3">Username</th>
                    <th className="px-4 py-3">League</th>
                    <th className="px-4 py-3 text-right">Points</th>
                    <th className="px-4 py-3 text-right">Matches</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#182341]">
                  {players.map((p) => {
                    const isPrem = p.premiumTier === 'premium';
                    return (
                      <tr key={p.uid}>
                        <td className="px-5 py-3 font-semibold text-white">
                          <div className="flex items-center gap-2">
                            <span>{p.username}</span>
                            {isPrem && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#F5B731]/15 text-[10px] font-bold text-[#F5B731]">
                                <Crown size={10} />
                                PRO
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <LeagueBadge mmr={p.mmr ?? DEFAULT_MMR} league={p.league} size="sm" showMmr />
                        </td>
                        <td className="px-4 py-3 text-right font-mono-nums text-white">{p.totalPoints.toLocaleString()}</td>
                        <td className="px-4 py-3 text-right font-mono-nums text-[#9AA7C7]">{p.gamesPlayed}</td>
                        <td className="px-4 py-3 text-xs">
                          <span className={p.isBanned ? 'text-rose-400' : p.isFlagged ? 'text-amber-300' : 'text-emerald-400'}>
                            {p.isBanned ? 'Banned' : p.isFlagged ? 'Flagged' : 'Active'}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right whitespace-nowrap space-x-2">
                          <button
                            type="button"
                            onClick={async () => {
                              const nextTier = isPrem ? 'free' : 'premium';
                              await setPremiumTierAdmin(p.uid, nextTier);
                              flash(`${p.username} set to ${nextTier} tier.`);
                              void loadTabData('players');
                            }}
                            className={`px-3 py-1 rounded-lg text-xs font-semibold border cursor-pointer ${
                              isPrem
                                ? 'bg-[#F5B731]/15 border-[#F5B731]/45 text-[#F5B731]'
                                : 'bg-[#101933] border-[#2F4273] text-[#9AA7C7] hover:text-white'
                            }`}
                          >
                            {isPrem ? 'Revoke Pro' : 'Grant Pro'}
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await moderatePlayerAdmin(p.uid, { isBanned: !p.isBanned });
                              flash(`${p.username} ${!p.isBanned ? 'banned' : 'unbanned'}.`);
                              void loadTabData('players');
                            }}
                            className="px-3 py-1 rounded-lg text-xs font-semibold bg-[#101933] border border-[#2F4273] text-white cursor-pointer"
                          >
                            {p.isBanned ? 'Unban' : 'Ban'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
