import { useCallback, useEffect, useState } from 'react';
import {
  Globe,
  Layers,
  Lock,
  LogIn,
  Pencil,
  Play,
  Plus,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  DIFFICULTY_CONFIG,
  normalizeQuestionText,
  translateCategoryName,
  translateDifficulty,
} from '../shared/constants';
import { getUiDict } from '../shared/i18n';
import {
  deleteTriviaPack,
  fetchTriviaPacks,
  saveTriviaPack,
} from '../lib/firestoreService';
import type {
  AppLanguage,
  DifficultyLevel,
  GameMode,
  TriviaCategoryMeta,
  TriviaPack,
  TriviaPackQuestion,
  TriviaQuestion,
  UserPublicProfile,
} from '../shared/types';

interface CustomPacksViewProps {
  user: User | null;
  profile: UserPublicProfile | null;
  categories: TriviaCategoryMeta[];
  language?: AppLanguage;
  onPlayPack: (mode: GameMode, pack: TriviaPack, questions: TriviaQuestion[]) => void;
  onSignIn: () => void;
}

const EMPTY_Q = (): TriviaPackQuestion => ({
  text: '',
  difficulty: 'medium',
  options: ['', '', '', ''],
  correctIndex: 0,
  explanation: '',
});

export function CustomPacksView({
  user,
  profile,
  categories,
  language = 'en',
  onPlayPack,
  onSignIn,
}: CustomPacksViewProps) {
  const dict = getUiDict(language);
  const isRo = language === 'ro';
  const [packs, setPacks] = useState<TriviaPack[]>([]);
  const [loading, setLoading] = useState(true);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(categories[0]?.name || 'General Knowledge');
  const [isPublic, setIsPublic] = useState(true);
  const [questions, setQuestions] = useState<TriviaPackQuestion[]>([
    EMPTY_Q(),
    EMPTY_Q(),
    EMPTY_Q(),
    EMPTY_Q(),
  ]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadPacks = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchTriviaPacks(user?.uid || null);
      setPacks(list);
    } finally {
      setLoading(false);
    }
  }, [user?.uid]);

  useEffect(() => {
    void loadPacks();
  }, [loadPacks]);

  const openNewEditor = () => {
    if (!user) {
      onSignIn();
      return;
    }
    setEditingId(undefined);
    setTitle('');
    setDescription('');
    setCategory(categories[0]?.name || 'General Knowledge');
    setIsPublic(true);
    setQuestions([EMPTY_Q(), EMPTY_Q(), EMPTY_Q(), EMPTY_Q()]);
    setError(null);
    setEditorOpen(true);
  };

  const openEdit = (p: TriviaPack) => {
    setEditingId(p.id);
    setTitle(p.title);
    setDescription(p.description || '');
    setCategory(p.category);
    setIsPublic(p.isPublic);
    setQuestions(p.questions.map((q) => ({ ...q, options: [...q.options] as [string, string, string, string] })));
    setError(null);
    setEditorOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile) return;
    setError(null);

    if (title.trim().length < 2) {
      setError('Give your pack a title of at least 2 characters.');
      return;
    }
    if (questions.length < 4) {
      setError('Add at least 4 questions to save a playable pack.');
      return;
    }
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (q.text.trim().length < 8) {
        setError(`Question ${i + 1} needs at least 8 characters.`);
        return;
      }
      if (q.options.some((o) => !o.trim())) {
        setError(`Fill in all 4 answer choices for Question ${i + 1}.`);
        return;
      }
    }

    setSaving(true);
    try {
      await saveTriviaPack(user.uid, profile.username, {
        id: editingId,
        title,
        description,
        category,
        isPublic,
        questions,
      });
      setEditorOpen(false);
      await loadPacks();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save trivia pack.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    await deleteTriviaPack(id);
    setPacks((prev) => prev.filter((p) => p.id !== id));
  };

  const launchPack = (mode: GameMode, p: TriviaPack) => {
    const converted: TriviaQuestion[] = p.questions.map((q, idx) => ({
      id: `${p.id || 'pack'}-q${idx}`,
      text: q.text,
      normalizedHash: normalizeQuestionText(q.text),
      category: p.category,
      difficulty: q.difficulty,
      options: q.options,
      correctIndex: q.correctIndex,
      explanation: q.explanation || '',
      status: 'approved',
      createdBy: p.ownerId,
    }));
    onPlayPack(mode, p, converted);
  };

  return (
    <div className="space-y-6 animate-qv-enter">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-extrabold text-3xl text-white flex items-center gap-2.5">
            <Layers size={26} className="text-[#A855F7]" />
            {dict.packs.title}
          </h1>
          <p className="text-sm text-[#9AA7C7] mt-1">
            {dict.packs.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={openNewEditor}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl font-display font-bold text-sm text-white qvizora-gradient-btn whitespace-nowrap self-start sm:self-center cursor-pointer"
        >
          <Plus size={16} />
          {dict.packs.createPack}
        </button>
      </div>

      {/* Pack Editor Modal / Card */}
      {editorOpen && (
        <form
          onSubmit={(e) => void handleSave(e)}
          className="qvizora-panel-elevated rounded-2xl p-6 space-y-5 border-[#A855F7]/50"
        >
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display font-bold text-xl text-white">
              {editingId ? (isRo ? 'Editează Pachetul' : 'Edit Trivia Pack') : (isRo ? 'Pachet Nou' : 'New Trivia Pack')}
            </h2>
            <button
              type="button"
              onClick={() => setEditorOpen(false)}
              className="h-8 w-8 rounded-lg bg-[#080E20] border border-[#1F2B4D] text-[#9AA7C7] hover:text-white flex items-center justify-center cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>

          {error && (
            <div className="rounded-xl bg-rose-500/12 border border-rose-500/40 px-4 py-2.5 text-sm text-rose-200">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-[#9AA7C7] mb-1.5">{dict.packs.packTitleLabel}</label>
              <input
                type="text"
                maxLength={64}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={isRo ? 'ex. Noapte Sci-Fi' : 'e.g. 90s Sci-Fi Night'}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#070C1B] border border-[#1F2B4D] focus:border-[#A855F7] text-sm text-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#9AA7C7] mb-1.5">{dict.common.category}</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#070C1B] border border-[#1F2B4D] text-sm text-white focus:outline-none"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.name}>
                    {translateCategoryName(c.name, language)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#9AA7C7] mb-1.5">{dict.common.visibility}</label>
              <div className="grid grid-cols-2 gap-1 p-1 bg-[#070C1B] border border-[#1F2B4D] rounded-xl">
                <button
                  type="button"
                  onClick={() => setIsPublic(true)}
                  className={`py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    isPublic ? 'bg-[#1D2B54] text-white' : 'text-[#9AA7C7]'
                  }`}
                >
                  {dict.common.public}
                </button>
                <button
                  type="button"
                  onClick={() => setIsPublic(false)}
                  className={`py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    !isPublic ? 'bg-[#1D2B54] text-white' : 'text-[#9AA7C7]'
                  }`}
                >
                  {dict.common.private}
                </button>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#9AA7C7] mb-1.5">
              Short Description (optional)
            </label>
            <input
              type="text"
              maxLength={200}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What makes this deck fun?"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#070C1B] border border-[#1F2B4D] text-sm text-white focus:outline-none"
            />
          </div>

          {/* Questions Builder */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#9AA7C7]">
                {isRo ? 'Întrebări' : 'Questions'} ({questions.length} / 20)
              </span>
              {questions.length < 20 && (
                <button
                  type="button"
                  onClick={() => setQuestions((prev) => [...prev, EMPTY_Q()])}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#22D3EE] hover:text-white cursor-pointer"
                >
                  <Plus size={14} />
                  {dict.packs.addQuestion}
                </button>
              )}
            </div>

            {questions.map((q, qIdx) => (
              <div
                key={qIdx}
                className="rounded-xl bg-[#070C1B] border border-[#1F2B4D] p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono-nums text-xs font-bold text-[#9AA7C7]">
                    {dict.arena.questionProgress} {qIdx + 1}
                  </span>
                  <div className="flex items-center gap-2">
                    <select
                      value={q.difficulty}
                      onChange={(e) => {
                        const val = e.target.value as DifficultyLevel;
                        setQuestions((prev) =>
                          prev.map((item, i) => (i === qIdx ? { ...item, difficulty: val } : item))
                        );
                      }}
                      className="px-2.5 py-1 rounded-lg bg-[#0D152C] border border-[#1F2B4D] text-xs text-white"
                      style={{ color: DIFFICULTY_CONFIG[q.difficulty].color }}
                    >
                      <option value="easy">{translateDifficulty('easy', language)}</option>
                      <option value="medium">{translateDifficulty('medium', language)}</option>
                      <option value="hard">{translateDifficulty('hard', language)}</option>
                      <option value="expert">{translateDifficulty('expert', language)}</option>
                    </select>
                    {questions.length > 4 && (
                      <button
                        type="button"
                        onClick={() =>
                          setQuestions((prev) => prev.filter((_, i) => i !== qIdx))
                        }
                        className="text-[#647499] hover:text-rose-400 cursor-pointer"
                        aria-label={`Remove question ${qIdx + 1}`}
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>

                <input
                  type="text"
                  maxLength={320}
                  value={q.text}
                  onChange={(e) =>
                    setQuestions((prev) =>
                      prev.map((item, i) => (i === qIdx ? { ...item, text: e.target.value } : item))
                    )
                  }
                  placeholder="Enter trivia question prompt..."
                  className="w-full px-3 py-2 rounded-lg bg-[#0B1124] border border-[#1F2B4D] text-sm text-white focus:outline-none"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.options.map((opt, oIdx) => (
                    <div key={oIdx} className="flex items-center gap-2">
                      <input
                        type="radio"
                        name={`correct-${qIdx}`}
                        checked={q.correctIndex === oIdx}
                        onChange={() =>
                          setQuestions((prev) =>
                            prev.map((item, i) =>
                              i === qIdx ? { ...item, correctIndex: oIdx } : item
                            )
                          )
                        }
                        className="accent-emerald-400 cursor-pointer"
                        title="Mark as correct answer"
                      />
                      <input
                        type="text"
                        maxLength={140}
                        value={opt}
                        onChange={(e) =>
                          setQuestions((prev) =>
                            prev.map((item, i) => {
                              if (i !== qIdx) return item;
                              const nextOpts = [...item.options] as [string, string, string, string];
                              nextOpts[oIdx] = e.target.value;
                              return { ...item, options: nextOpts };
                            })
                          )
                        }
                        placeholder={`Option ${['A', 'B', 'C', 'D'][oIdx]}`}
                        className="flex-1 px-3 py-1.5 rounded-lg bg-[#0B1124] border border-[#1F2B4D] text-xs text-white focus:outline-none"
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#1F2B4D]">
            <button
              type="button"
              onClick={() => setEditorOpen(false)}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold text-[#9AA7C7] hover:text-white cursor-pointer"
            >
              {dict.common.cancel}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-xl font-display font-bold text-sm text-white qvizora-gradient-btn disabled:opacity-50 cursor-pointer"
            >
              {saving ? dict.common.loading : dict.packs.savePack}
            </button>
          </div>
        </form>
      )}

      {/* Pack Grid */}
      {loading ? (
        <div className="qvizora-panel rounded-2xl p-10 text-center text-sm text-[#9AA7C7]">
          {dict.common.loading}
        </div>
      ) : packs.length === 0 ? (
        <div className="qvizora-panel rounded-2xl p-12 text-center space-y-3">
          <p className="font-display font-bold text-lg text-white">{dict.packs.emptyMyPacks}</p>
          <p className="text-sm text-[#9AA7C7] max-w-md mx-auto">
            {dict.packs.signInHint}
          </p>
          {!user && (
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-white qvizora-gradient-btn cursor-pointer"
            >
              <LogIn size={14} />
              {dict.title.signInGoogle}
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {packs.map((pack) => {
            const isOwner = Boolean(user && pack.ownerId === user.uid);
            return (
              <div
                key={pack.id}
                className="qvizora-panel rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#647499]">
                    <span className="text-[#22D3EE] font-semibold">
                      {translateCategoryName(pack.category, language)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      {pack.isPublic ? <Globe size={12} /> : <Lock size={12} />}
                      {pack.isPublic ? dict.common.public : dict.common.private}
                    </span>
                  </div>
                  <h3 className="font-display font-bold text-lg text-white">{pack.title}</h3>
                  {pack.description && (
                    <p className="text-xs text-[#9AA7C7] line-clamp-2">{pack.description}</p>
                  )}
                  <div className="text-xs text-[#647499]">
                    {pack.ownerName} · <span className="font-mono-nums">{pack.questions.length} {dict.packs.questionsCount}</span>
                  </div>
                </div>

                <div className="space-y-2 pt-3 border-t border-[#182341]">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => launchPack('solo', pack)}
                      className="inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold text-white bg-[#101933] border border-[#2F4273] hover:border-[#22D3EE] cursor-pointer"
                    >
                      <Play size={13} fill="currentColor" />
                      Solo
                    </button>
                    <button
                      type="button"
                      onClick={() => launchPack('multiplayer_classic', pack)}
                      className="inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold text-white qvizora-gradient-btn cursor-pointer"
                    >
                      <Users size={13} />
                      {dict.packs.playPack}
                    </button>
                  </div>

                  {isOwner && pack.id && (
                    <div className="flex items-center justify-end gap-3 text-[11px]">
                      <button
                        type="button"
                        onClick={() => openEdit(pack)}
                        className="inline-flex items-center gap-1 text-[#9AA7C7] hover:text-white cursor-pointer"
                      >
                        <Pencil size={12} />
                        {dict.profile.editName}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(pack.id!)}
                        className="inline-flex items-center gap-1 text-[#647499] hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 size={12} />
                        {dict.packs.deletePack}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
