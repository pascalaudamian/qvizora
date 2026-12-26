import { useMemo, useState } from 'react';
import { Check, Lock, Play, Sparkles, Trophy } from 'lucide-react';
import { PlayerAvatar } from './PlayerAvatar';
import {
  CATEGORY_MASTERY_FRAMES,
  CATEGORY_MASTERY_TARGET,
  DEFAULT_CATEGORIES,
  toCategoryKey,
  translateCategoryName,
} from '../shared/constants';
import { claimAndEquipMasteryFrame, equipAvatarFrame } from '../lib/firestoreService';
import type {
  AppLanguage,
  MatchHistoryRecord,
  UserPublicProfile,
} from '../shared/types';

type MasteryFilter = 'all' | 'unlocked' | 'in_progress';

interface CategoryMasteryTrackerProps {
  uid: string;
  profile: UserPublicProfile;
  matches: MatchHistoryRecord[];
  language?: AppLanguage;
  onProfileUpdated: (next: UserPublicProfile) => void;
  onPlayCategory?: (categoryName: string) => void;
}

const MASTERY_CARD_DELAYS = [
  '[animation-delay:0ms]',
  '[animation-delay:40ms]',
  '[animation-delay:80ms]',
  '[animation-delay:120ms]',
  '[animation-delay:160ms]',
  '[animation-delay:200ms]',
  '[animation-delay:240ms]',
  '[animation-delay:280ms]',
  '[animation-delay:320ms]',
  '[animation-delay:360ms]',
  '[animation-delay:400ms]',
  '[animation-delay:440ms]',
] as const;

export function CategoryMasteryTracker({
  uid,
  profile,
  matches,
  language = 'en',
  onProfileUpdated,
  onPlayCategory,
}: CategoryMasteryTrackerProps) {
  const isRo = language === 'ro';
  const [filter, setFilter] = useState<MasteryFilter>('all');
  const [busyFrameId, setBusyFrameId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const ownedFrames = useMemo(() => profile.ownedFrames || [], [profile.ownedFrames]);
  const equippedFrame = profile.equippedFrame || 'none';

  // Count wins per category from persisted profile.categoryWins and fall back to
  // fetched match history (whichever is higher) so legacy wins are immediately reflected.
  const rows = useMemo(() => {
    const historyWins: Record<string, number> = {};
    for (const m of matches) {
      if (m.playerRank === 1 || (m.mode === 'solo' && m.correctCount >= 7)) {
        const key = toCategoryKey(m.category);
        if (key && key !== 'all-categories' && key !== 'all') {
          historyWins[key] = (historyWins[key] || 0) + 1;
        }
      }
    }

    return DEFAULT_CATEGORIES.map((cat) => {
      const frame = CATEGORY_MASTERY_FRAMES.find((f) => f.categoryId === cat.id);
      const storedWins = Math.max(0, Math.round(Number(profile.categoryWins?.[cat.id]) || 0));
      const wins = Math.max(storedWins, historyWins[cat.id] || 0);
      const target = frame?.requiredWins ?? CATEGORY_MASTERY_TARGET;
      const pct = Math.min(100, Math.round((wins / target) * 100));
      const frameId = frame?.id || `holo-${cat.id}`;
      const isOwned = ownedFrames.includes(frameId);
      const unlocked = isOwned || wins >= target;
      const equipped = equippedFrame === frameId;

      return {
        category: cat,
        frame,
        frameId,
        wins,
        target,
        pct,
        remaining: Math.max(0, target - wins),
        isOwned,
        unlocked,
        equipped,
      };
    }).sort((a, b) => {
      if (a.equipped !== b.equipped) return a.equipped ? -1 : 1;
      if (a.unlocked !== b.unlocked) return a.unlocked ? -1 : 1;
      if (b.wins !== a.wins) return b.wins - a.wins;
      return a.category.name.localeCompare(b.category.name);
    });
  }, [matches, profile.categoryWins, ownedFrames, equippedFrame]);

  const unlockedCount = rows.filter((r) => r.unlocked).length;
  const visibleRows = rows.filter((r) => {
    if (filter === 'unlocked') return r.unlocked;
    if (filter === 'in_progress') return !r.unlocked;
    return true;
  });

  const handleEquip = async (frameId: string, wins: number) => {
    setErrorMsg(null);
    setBusyFrameId(frameId);
    try {
      const updated = await claimAndEquipMasteryFrame(uid, profile, frameId, wins);
      onProfileUpdated(updated);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : isRo
          ? 'Nu s-a putut echipa rama holografică.'
          : 'Could not equip holographic frame.'
      );
    } finally {
      setBusyFrameId(null);
    }
  };

  const handleUnequip = async () => {
    setErrorMsg(null);
    setBusyFrameId('none');
    try {
      const updated = await equipAvatarFrame(uid, profile, 'none');
      onProfileUpdated(updated);
    } catch {
      setErrorMsg(
        isRo ? 'Nu s-a putut reseta rama.' : 'Could not reset frame.'
      );
    } finally {
      setBusyFrameId(null);
    }
  };

  const isWearingMastery = CATEGORY_MASTERY_FRAMES.some((f) => f.id === equippedFrame);

  return (
    <section className="qvizora-panel rounded-2xl p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-lg text-white flex items-center gap-2">
            <Trophy size={19} className="text-[#F5B731]" />
            {isRo ? 'Măiestrie pe Categorii' : 'Category Mastery'}
          </h2>
          <p className="text-xs text-[#9AA7C7] mt-0.5">
            {isRo
              ? `Câștigă ${CATEGORY_MASTERY_TARGET}+ meciuri într-o categorie pentru a debloca rama ei holografică.`
              : `Win ${CATEGORY_MASTERY_TARGET}+ matches in a specific category to unlock its holographic badge frame.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isWearingMastery && (
            <button
              type="button"
              disabled={busyFrameId !== null}
              onClick={() => void handleUnequip()}
              className="text-xs font-semibold text-[#9AA7C7] hover:text-white transition-colors cursor-pointer disabled:opacity-50"
            >
              {isRo ? 'Revino la rama implicită' : 'Reset Rim'}
            </button>
          )}
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#070C1B] border border-[#1F2B4D] text-xs">
            <Sparkles size={13} className="text-[#22D3EE]" />
            <span className="font-mono-nums font-bold text-white">
              {unlockedCount} / {DEFAULT_CATEGORIES.length}
            </span>
            <span className="text-[#9AA7C7]">
              {isRo ? 'deblocate' : 'unlocked'}
            </span>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#1F2B4D] pb-3">
        {(
          [
            {
              id: 'all',
              label: isRo
                ? `Toate (${rows.length})`
                : `All (${rows.length})`,
            },
            {
              id: 'unlocked',
              label: isRo
                ? `Deblocate (${unlockedCount})`
                : `Unlocked (${unlockedCount})`,
            },
            {
              id: 'in_progress',
              label: isRo
                ? `În progres (${rows.length - unlockedCount})`
                : `In Progress (${rows.length - unlockedCount})`,
            },
          ] as const
        ).map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? 'bg-[#101B38] text-white border border-[#22D3EE]/60'
                  : 'text-[#9AA7C7] hover:text-white bg-[#070C1B] border border-transparent hover:border-[#1F2B4D]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-rose-500/12 border border-rose-500/35 text-xs text-rose-200">
          {errorMsg}
        </div>
      )}

      {visibleRows.length === 0 ? (
        <div className="p-8 rounded-xl bg-[#070C1B] border border-[#1A2542] text-center space-y-1.5">
          <p className="text-sm font-semibold text-white">
            {filter === 'unlocked'
              ? isRo
                ? 'Încă nu ai deblocat nicio ramă holografică.'
                : 'No holographic mastery frames unlocked yet.'
              : isRo
              ? 'Ai stăpânit toate categoriile!'
              : 'Every category mastered!'}
          </p>
          <p className="text-xs text-[#9AA7C7]">
            {filter === 'unlocked'
              ? isRo
                ? `Câștigă ${CATEGORY_MASTERY_TARGET} meciuri în categoria preferată pentru prima ramă.`
                : `Win ${CATEGORY_MASTERY_TARGET} matches in any category to claim your first holographic rim.`
              : isRo
              ? 'Toate cele 12 rame holografice sunt deblocate.'
              : 'All 12 holographic badge frames are in your collection.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {visibleRows.map((row, idx) => {
            const displayCat = translateCategoryName(row.category.name, language);
            const displayFrameTitle =
              (isRo ? row.frame?.titleRo : row.frame?.title) || row.frame?.title || displayCat;
            const busy = busyFrameId === row.frameId;
            const delayClass =
              MASTERY_CARD_DELAYS[Math.min(idx, MASTERY_CARD_DELAYS.length - 1)];

            return (
              <div
                key={row.category.id}
                className={`rounded-2xl p-4 border transition-all flex flex-col justify-between gap-3.5 hover:z-30 focus-within:z-30 qv-mastery-frame-in ${delayClass} ${
                  row.equipped
                    ? 'qv-holo-card bg-[#101933] border-[#F5B731]/70'
                    : row.unlocked
                    ? 'qv-holo-card bg-[#0D1630] border-[#22D3EE]/45'
                    : 'bg-[#070C1B] border-[#1F2B4D]'
                }`}
              >
                <div className="relative z-20 flex items-center gap-3.5 min-w-0">
                  {row.unlocked ? (
                    <div
                      className={`relative group/badge shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE] rounded-2xl qv-mastery-avatar-in ${delayClass}`}
                      tabIndex={0}
                      aria-describedby={`mastery-tip-${row.category.id}`}
                    >
                      {/* Pulsing holographic ambient halo */}
                      <span
                        aria-hidden="true"
                        className="qv-holo-halo absolute -inset-1.5 rounded-2xl pointer-events-none blur-md"
                        style={{
                          background: row.frame?.ringStyle || row.category.accent,
                        }}
                      />
                      {/* Floating animated badge preview */}
                      <div className="relative z-10 qv-holo-float transition-transform duration-200 cursor-pointer">
                        <PlayerAvatar
                          username={profile.username}
                          avatarId={profile.avatarId}
                          color={profile.avatarColor}
                          frameId={row.frameId}
                          size="md"
                        />
                      </div>

                      {/* Accessible Hover / Focus Tooltip */}
                      <div
                        id={`mastery-tip-${row.category.id}`}
                        role="tooltip"
                        className="pointer-events-none absolute bottom-full left-0 mb-3 w-56 z-40 rounded-xl bg-[#050814]/95 border backdrop-blur-md px-3.5 py-2.5 shadow-[0_14px_32px_-8px_rgba(0,0,0,0.85)] opacity-0 translate-y-1.5 scale-95 transition-all duration-200 ease-out group-hover/badge:opacity-100 group-hover/badge:translate-y-0 group-hover/badge:scale-100 group-focus-within/badge:opacity-100 group-focus-within/badge:translate-y-0 group-focus-within/badge:scale-100"
                        style={{
                          borderColor: row.equipped
                            ? 'rgba(245, 183, 49, 0.55)'
                            : `${row.category.accent}77`,
                        }}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="font-display font-bold text-xs text-white flex items-center gap-1.5 truncate">
                            <Sparkles
                              size={11}
                              className="shrink-0"
                              style={{ color: row.equipped ? '#F5B731' : row.category.accent }}
                            />
                            <span className="truncate">{displayFrameTitle}</span>
                          </span>
                          <span
                            className="text-[10px] font-bold shrink-0"
                            style={{ color: row.equipped ? '#F5B731' : '#22D3EE' }}
                          >
                            {row.equipped
                              ? isRo
                                ? 'Echipată'
                                : 'Equipped'
                              : isRo
                              ? 'Deblocată'
                              : 'Unlocked'}
                          </span>
                        </div>
                        <div className="text-[11px] font-mono-nums text-[#E2E8F0]">
                          {displayCat} · {row.wins}/{row.target}{' '}
                          <span className="font-sans text-[#9AA7C7]">
                            {isRo ? 'victorii' : 'wins'}
                          </span>
                        </div>
                        <div className="text-[10px] text-[#9AA7C7] mt-1 leading-snug">
                          {row.equipped
                            ? isRo
                              ? 'Această ramă holografică este activă pe avatarul tău.'
                              : 'Currently showcased around your avatar.'
                            : isRo
                            ? 'Ramă holografică de maestru · Apasă jos pentru echipare.'
                            : 'Holographic mastery rim · Click below to equip.'}
                        </div>
                        {/* Caret pointer */}
                        <span
                          aria-hidden="true"
                          className="absolute -bottom-1.5 left-5 h-2.5 w-2.5 rotate-45 bg-[#050814] border-r border-b"
                          style={{
                            borderColor: row.equipped
                              ? 'rgba(245, 183, 49, 0.55)'
                              : `${row.category.accent}77`,
                          }}
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="opacity-75 shrink-0">
                      <PlayerAvatar
                        username={profile.username}
                        avatarId={profile.avatarId}
                        color={profile.avatarColor}
                        frameId={row.frameId}
                        size="md"
                      />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="font-display font-bold text-sm text-white truncate">
                        {displayCat}
                      </span>
                      {row.unlocked ? (
                        <Sparkles
                          size={13}
                          className="shrink-0"
                          style={{ color: row.equipped ? '#F5B731' : row.category.accent }}
                        />
                      ) : (
                        <Lock size={12} className="shrink-0 text-[#647499]" />
                      )}
                    </div>
                    <div className="text-[11px] text-[#9AA7C7] truncate">
                      {displayFrameTitle}
                    </div>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="relative z-10 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-mono-nums font-semibold text-white">
                      {row.wins} / {row.target}{' '}
                      <span className="font-sans font-normal text-[#9AA7C7]">
                        {isRo ? 'victorii' : 'wins'}
                      </span>
                    </span>
                    <span
                      className="font-mono-nums font-semibold"
                      style={{ color: row.unlocked ? '#F5B731' : row.category.accent }}
                    >
                      {row.unlocked
                        ? isRo
                          ? 'Maestru'
                          : 'Mastered'
                        : `${row.pct}%`}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#050814] border border-[#1F2B4D] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        row.unlocked ? 'qv-holo-ring' : ''
                      }`}
                      style={{
                        width: `${row.pct}%`,
                        background: row.unlocked && row.frame
                          ? row.frame.ringStyle
                          : row.category.accent,
                      }}
                    />
                  </div>
                </div>

                {/* Action Row */}
                <div className="relative z-10 flex items-center justify-between gap-2 pt-0.5">
                  {row.equipped ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#F5B731]">
                      <Check size={14} />
                      {isRo ? 'Echipată' : 'Equipped'}
                    </span>
                  ) : row.unlocked ? (
                    <button
                      type="button"
                      disabled={busyFrameId !== null}
                      onClick={() => void handleEquip(row.frameId, row.wins)}
                      className="w-full py-2 px-3 rounded-xl text-xs font-bold text-white qvizora-gradient-btn disabled:opacity-50 cursor-pointer"
                    >
                      {busy
                        ? isRo
                          ? 'Se aplică...'
                          : 'Applying...'
                        : row.isOwned
                        ? isRo
                          ? 'Echipează Rama'
                          : 'Equip Frame'
                        : isRo
                        ? 'Revendică & Echipează'
                        : 'Claim & Equip'}
                    </button>
                  ) : (
                    <>
                      <span className="text-[11px] text-[#647499] truncate">
                        {isRo
                          ? `Încă ${row.remaining} ${row.remaining === 1 ? 'victorie' : 'victorii'}`
                          : `${row.remaining} more ${row.remaining === 1 ? 'win' : 'wins'}`}
                      </span>
                      {onPlayCategory && (
                        <button
                          type="button"
                          onClick={() => onPlayCategory(row.category.name)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-white bg-[#101B38] border border-[#2F4273] hover:border-[#22D3EE] transition-colors shrink-0 cursor-pointer"
                        >
                          <Play size={10} fill="currentColor" />
                          {isRo ? 'Joacă' : 'Play'}
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
