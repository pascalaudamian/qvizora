import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  Check,
  ClipboardCheck,
  Clock,
  Coins,
  Gift,
  LogIn,
  Sparkles,
  X,
} from 'lucide-react';
import {
  DAILY_QUESTS,
  formatCountdownMs,
  getDailyCheckInStatus,
  getDailyQuestProgress,
  getEffectiveDailyQuestState,
  translateDailyQuest,
} from '../shared/constants';
import { getUiDict } from '../shared/i18n';
import { soundFx } from '../lib/audio';
import type { AppLanguage, UserPublicProfile } from '../shared/types';

interface DailyQuestsFloatingWidgetProps {
  uid?: string | null;
  profile?: UserPublicProfile | null;
  language?: AppLanguage;
  nowMs: number;
  busyQuestId: string | null;
  feedback?: { text: string; tone: 'ok' | 'err' } | null;
  onClaimQuest: (questId: string, title: string) => void;
  onClaimAll: () => void;
  onOpenFullQuests?: () => void;
  onSignIn?: () => void;
}

export function DailyQuestsFloatingWidget({
  uid = null,
  profile = null,
  language = 'en',
  nowMs,
  busyQuestId,
  feedback = null,
  onClaimQuest,
  onClaimAll,
  onOpenFullQuests,
  onSignIn,
}: DailyQuestsFloatingWidgetProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const mobileSheetRef = useRef<HTMLDivElement | null>(null);
  const titleId = useId();
  const dict = getUiDict(language);
  const isRo = language === 'ro';

  const nowDate = new Date(nowMs);
  const msUntilReset = getDailyCheckInStatus(
    profile?.lastCheckInDate,
    profile?.checkInStreak,
    nowDate
  ).msUntilNextReset;

  const isSignedIn = Boolean(uid && profile);
  const questState = profile
    ? getEffectiveDailyQuestState(profile.dailyQuestState, nowDate)
    : null;

  const questItems = DAILY_QUESTS.map((def) => {
    const localized = translateDailyQuest(def, language);
    const raw = questState
      ? getDailyQuestProgress(def, questState)
      : { current: 0, target: def.target, completed: false, claimed: false };
    const pct =
      raw.target > 0 ? Math.min(100, Math.round((raw.current / raw.target) * 100)) : 0;
    return { def, localized, prog: { ...raw, pct } };
  });

  const totalCount = questItems.length;
  const claimedCount = questItems.filter((item) => item.prog.claimed).length;
  const completedCount = questItems.filter((item) => item.prog.completed || item.prog.claimed).length;
  const readyItems = questItems.filter((item) => item.prog.completed && !item.prog.claimed);
  const readyCoins = readyItems.reduce((sum, item) => sum + item.def.qCoins, 0);
  const totalDailyCoins = questItems.reduce((sum, item) => sum + item.def.qCoins, 0);
  const overallPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const ringRadius = 6;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringDashOffset = ringCircumference * (1 - overallPct / 100);
  const allClaimed = isSignedIn && totalCount > 0 && claimedCount === totalCount;

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      const inRoot = rootRef.current?.contains(target);
      const inMobileSheet = mobileSheetRef.current?.contains(target);
      if (!inRoot && !inMobileSheet) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const renderPanelBody = (headingId: string) => (
    <>
      {/* Header */}
      <div className="flex items-start justify-between gap-3 px-4 pt-4 pb-3 border-b border-[#1A2542]">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3
              id={headingId}
              className="font-display font-bold text-sm text-white flex items-center gap-1.5"
            >
              <ClipboardCheck size={15} className="text-[#22D3EE]" />
              <span>{dict.quests.dailyTitle}</span>
            </h3>
            <span className="font-mono-nums text-[11px] font-bold text-[#22D3EE]">
              {claimedCount}/{totalCount}
            </span>
            <span className="inline-flex items-center gap-1 font-mono-nums text-[11px] text-[#F5B731]">
              <Coins size={11} />
              {totalDailyCoins} Q
            </span>
          </div>
          <div className="text-[11px] text-[#9AA7C7] inline-flex items-center gap-1.5">
            <Clock size={11} className="text-[#22D3EE]" />
            <span>
              {dict.quests.resetIn}:{' '}
              <strong className="font-mono-nums text-white">
                {formatCountdownMs(msUntilReset)}
              </strong>
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            soundFx.playClick('subtle');
            setOpen(false);
          }}
          aria-label={dict.common.close}
          className="h-7 w-7 rounded-lg bg-[#0D1630] border border-[#1F2B4D] hover:border-[#3B82F6] text-[#9AA7C7] hover:text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer"
        >
          <X size={14} />
        </button>
      </div>

      {/* Overall Progress Bar */}
      <div className="px-4 pt-3">
        <div className="flex items-center justify-between text-[10px] font-semibold text-[#647499] mb-1">
          <span>{isRo ? 'Progres azi' : "Today's progress"}</span>
          <span className="font-mono-nums text-[#9AA7C7]">{overallPct}%</span>
        </div>
        <div
          className="qv-progress-track h-2 w-full"
          role="progressbar"
          aria-valuenow={isSignedIn ? overallPct : 0}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={isRo ? 'Progres azi' : "Today's progress"}
        >
          {isSignedIn && overallPct > 0 && (
            <div
              className={`qv-progress-fill ${
                allClaimed
                  ? 'qv-progress-fill-claimed'
                  : readyItems.length > 0
                  ? 'qv-progress-fill-claimable'
                  : 'qv-progress-fill-active'
              }`}
              style={{ width: `${overallPct}%` }}
            />
          )}
        </div>
      </div>

      {/* Inline Claim Feedback */}
      {feedback && (
        <div
          className={`mx-4 mt-3 rounded-xl border px-3 py-2 text-[11px] flex items-center gap-2 ${
            feedback.tone === 'ok'
              ? 'bg-emerald-500/12 border-emerald-400/35 text-emerald-200'
              : 'bg-rose-500/12 border-rose-400/35 text-rose-200'
          }`}
        >
          {feedback.tone === 'ok' && <Sparkles size={13} className="text-[#F5B731] shrink-0" />}
          <span className="leading-snug">{feedback.text}</span>
        </div>
      )}

      {/* Active Daily Quests List */}
      <div className="p-4 space-y-2.5">
        {questItems.map(({ def, localized, prog }) => {
          const isClaimable = isSignedIn && prog.completed && !prog.claimed;
          const isBusy = busyQuestId === def.id || busyQuestId === '__all__';

          return (
            <div
              key={def.id}
              className={`rounded-xl border p-3 space-y-2 transition-colors ${
                prog.claimed
                  ? 'bg-emerald-500/8 border-emerald-400/30'
                  : isClaimable
                  ? 'bg-[#101D3D] border-[#F5B731]/55 shadow-[0_0_16px_-10px_rgba(245,183,49,0.55)]'
                  : 'bg-[#070C1B] border-[#1A2542]'
              }`}
            >
              <div className="flex items-start justify-between gap-2.5">
                <div className="min-w-0 space-y-0.5">
                  <div className="text-xs font-display font-bold text-white truncate">
                    {localized.title}
                  </div>
                  <p className="text-[11px] text-[#9AA7C7] leading-snug">
                    {localized.description}
                  </p>
                </div>

                {isSignedIn ? (
                  prog.claimed ? (
                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-500/15 border border-emerald-400/30 text-[10px] font-semibold text-emerald-300 shrink-0">
                      <Check size={11} />
                      {dict.quests.claimed}
                    </span>
                  ) : isClaimable ? (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => onClaimQuest(def.id, localized.title)}
                      className="qv-claim-reward-btn inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[30px] rounded-lg bg-[#F5B731] hover:bg-[#fbbf24] text-[#050814] font-display font-bold text-[11px] whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 transition-colors"
                    >
                      <Gift size={12} />
                      {busyQuestId === def.id ? '...' : `${dict.quests.claimReward}`}
                    </button>
                  ) : (
                    <span className="font-mono-nums text-[11px] font-bold text-[#9AA7C7] shrink-0">
                      {prog.current}/{prog.target}
                    </span>
                  )
                ) : (
                  <span className="font-mono-nums text-[11px] font-semibold text-[#647499] shrink-0">
                    0/{def.target}
                  </span>
                )}
              </div>

              {/* Progress & Reward Footer */}
              <div className="flex items-center justify-between gap-3">
                <div
                  className="qv-progress-track flex-1 h-1.5"
                  role="progressbar"
                  aria-valuenow={isSignedIn ? prog.pct : 0}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={localized.title}
                >
                  {isSignedIn && prog.pct > 0 && (
                    <div
                      className={`qv-progress-fill ${
                        prog.claimed
                          ? 'qv-progress-fill-claimed'
                          : isClaimable
                          ? 'qv-progress-fill-claimable'
                          : 'qv-progress-fill-active'
                      }`}
                      style={{ width: `${prog.pct}%` }}
                    />
                  )}
                </div>
                <div className="flex items-center gap-2 font-mono-nums text-[10px] font-bold shrink-0">
                  <span className="text-[#F5B731]">+{def.qCoins} Q</span>
                  <span className="text-[#22D3EE]">+{def.xp} XP</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer Action Bar */}
      <div className="px-4 py-3 border-t border-[#1A2542] bg-[#070C1C]/80 flex items-center justify-between gap-2.5">
        {isSignedIn ? (
          <>
            {readyItems.length > 1 ? (
              <button
                type="button"
                disabled={busyQuestId !== null}
                onClick={onClaimAll}
                className="qv-claim-reward-btn inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[36px] rounded-xl text-xs font-display font-bold text-[#050814] bg-[#F5B731] hover:bg-[#fbbf24] disabled:opacity-50 whitespace-nowrap cursor-pointer transition-colors"
              >
                <Gift size={13} />
                {busyQuestId === '__all__'
                  ? '...'
                  : `${isRo ? 'Revendică tot' : 'Claim All'} (+${readyCoins} Q)`}
              </button>
            ) : (
              <span className="text-[11px] text-[#647499] truncate">
                {allClaimed
                  ? isRo
                    ? 'Toate misiunile revendicate!'
                    : 'All daily quests claimed!'
                  : dict.quests.claimAllHint}
              </span>
            )}

            {onOpenFullQuests && (
              <button
                type="button"
                onClick={() => {
                  soundFx.playLobbyClick('subtle');
                  setOpen(false);
                  onOpenFullQuests();
                }}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#60A5FA] hover:text-white whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <span>{isRo ? 'Profil' : 'Profile'}</span>
                <ArrowRight size={12} />
              </button>
            )}
          </>
        ) : (
          <div className="w-full flex items-center justify-between gap-3">
            <span className="text-[11px] text-[#9AA7C7] leading-snug">
              {dict.quests.signInPrompt}
            </span>
            {onSignIn && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onSignIn();
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-display font-bold text-white qvizora-gradient-btn whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogIn size={13} />
                {dict.nav.signIn}
              </button>
            )}
          </div>
        )}
      </div>
    </>
  );

  return (
    <div ref={rootRef} className="relative shrink-0">
      {/* Compact Header Trigger Pill with Live Progress Ring */}
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          soundFx.playLobbyClick('select');
          setOpen((prev) => !prev);
        }}
        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
          readyItems.length > 0
            ? 'bg-[#F5B731]/14 border-[#F5B731]/60 text-[#F5B731] hover:bg-[#F5B731]/22 qv-streak-badge-pulse'
            : allClaimed
            ? 'bg-emerald-500/12 border-emerald-400/40 text-emerald-300 hover:bg-emerald-500/18'
            : open
            ? 'bg-[#101D3D] border-[#22D3EE]/70 text-white'
            : 'bg-[#080E20] border-[#1F2B4D] text-[#C8D3F0] hover:border-[#22D3EE]/60 hover:text-white'
        }`}
      >
        <span className="relative h-4 w-4 shrink-0 flex items-center justify-center" aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 16 16" className="-rotate-90">
            <circle
              cx="8"
              cy="8"
              r={ringRadius}
              fill="none"
              stroke="rgba(148,163,184,0.22)"
              strokeWidth="2"
            />
            {isSignedIn && overallPct > 0 && (
              <circle
                cx="8"
                cy="8"
                r={ringRadius}
                fill="none"
                stroke={
                  readyItems.length > 0
                    ? '#F5B731'
                    : allClaimed
                    ? '#34D399'
                    : '#22D3EE'
                }
                strokeWidth="2"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringDashOffset}
                className="transition-all duration-300"
              />
            )}
          </svg>
          {allClaimed ? (
            <Check size={9} className="absolute text-emerald-300" />
          ) : readyItems.length > 0 ? (
            <Gift size={8} className="absolute text-[#F5B731]" />
          ) : (
            <ClipboardCheck size={8} className="absolute text-[#22D3EE]" />
          )}
        </span>

        <span>
          {isSignedIn
            ? `${dict.quests.dailyTitle} ${claimedCount}/${totalCount}`
            : dict.quests.dailyTitle}
        </span>

        {readyItems.length > 0 && (
          <span className="font-mono-nums text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-[#F5B731] text-[#050814] leading-none">
            +{readyCoins} Q
          </span>
        )}
      </button>

      {/* Anchored Popover on sm+ */}
      {open && (
        <div
          role="dialog"
          aria-modal="false"
          aria-labelledby={`${titleId}-desktop`}
          className="hidden sm:block absolute right-0 top-full mt-2 z-50 w-[376px] max-h-[72vh] overflow-y-auto rounded-2xl border border-[#2A3B6A] bg-[#0A1124]/98 shadow-[0_24px_64px_-12px_rgba(0,0,0,0.9)] backdrop-blur-md animate-qv-pop"
        >
          {renderPanelBody(`${titleId}-desktop`)}
        </div>
      )}

      {/* Portaled Sheet on <sm so ancestor hover transforms never offset fixed positioning */}
      {open && typeof document !== 'undefined' &&
        createPortal(
          <div
            className="sm:hidden fixed inset-0 z-50 flex items-start justify-center p-3 pt-20 bg-[#030612]/70 backdrop-blur-[2px]"
            onClick={() => setOpen(false)}
          >
            <div
              ref={mobileSheetRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby={`${titleId}-mobile`}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm max-h-[78vh] overflow-y-auto rounded-2xl border border-[#2A3B6A] bg-[#0A1124] shadow-[0_24px_64px_-12px_rgba(0,0,0,0.92)] animate-qv-pop"
            >
              {renderPanelBody(`${titleId}-mobile`)}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
