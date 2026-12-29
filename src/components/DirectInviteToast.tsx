import { ArrowRight, Swords, X } from 'lucide-react';
import { PlayerAvatar } from './PlayerAvatar';
import { TIMER_PRESETS, translateCategoryName } from '../shared/constants';
import { getUiDict } from '../shared/i18n';
import type { AppLanguage, DirectRoomInvite } from '../shared/types';

interface DirectInviteToastProps {
  invite: DirectRoomInvite;
  language: AppLanguage;
  onAccept: (invite: DirectRoomInvite) => void;
  onDismiss: () => void;
}

export function DirectInviteToast({
  invite,
  language,
  onAccept,
  onDismiss,
}: DirectInviteToastProps) {
  const fullDict = getUiDict(language);
  const dict = fullDict.friends;
  const catLabel =
    invite.category === 'All Categories'
      ? fullDict.lobby.allCategoriesMix
      : translateCategoryName(invite.category, language);
  const modeLabel =
    invite.mode === 'multiplayer_turn' ? fullDict.lobby.turnBased : fullDict.lobby.classicRace;
  const timerLabel =
    language === 'ro'
      ? TIMER_PRESETS[invite.timerPreset]?.shortRo ?? 'Std'
      : TIMER_PRESETS[invite.timerPreset]?.shortEn ?? 'Std';

  return (
    <aside
      role="alert"
      aria-live="assertive"
      className="fixed top-3 inset-x-3 sm:left-auto sm:right-5 sm:top-5 sm:w-[356px] z-50 animate-qv-invite-in"
    >
      <div className="relative overflow-hidden rounded-2xl border border-emerald-400/45 bg-[#091229]/95 backdrop-blur-xl shadow-[0_22px_50px_-14px_rgba(16,185,129,0.4)]">
        <div className="p-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <PlayerAvatar
                username={invite.fromUsername}
                avatarId={invite.fromAvatarId}
                color={invite.fromAvatarColor}
                frameId={invite.fromFrame}
                size="sm"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-sm font-bold text-white">
                  <Swords size={13} className="text-emerald-300 shrink-0" />
                  <span className="truncate">{invite.fromUsername}</span>
                </div>
                <div className="text-xs text-emerald-200/90">{dict.inviteToastTitle}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={onDismiss}
              aria-label={dict.inviteToastDismiss}
              className="h-7 w-7 rounded-lg text-[#9AA7C7] hover:text-white hover:bg-white/10 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <X size={15} />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#9AA7C7]">
            <span className="font-semibold text-[#E2E8F0] truncate max-w-[160px]">
              {catLabel}
            </span>
            <span aria-hidden="true">·</span>
            <span>{modeLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-nums">
              {invite.questionCount}
              {fullDict.lobby.questionsShort}
            </span>
            <span aria-hidden="true">·</span>
            <span>{timerLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-nums text-emerald-300">
              {invite.playerCount}/{invite.maxPlayers}
            </span>
          </div>

          <div className="flex items-center gap-2 pt-0.5">
            <button
              type="button"
              onClick={() => onAccept(invite)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#041016] text-xs font-extrabold transition-colors cursor-pointer"
            >
              {dict.inviteToastJoin}
              <ArrowRight size={14} />
            </button>
            <button
              type="button"
              onClick={onDismiss}
              className="px-3.5 py-2.5 rounded-xl border border-[#1F2B4D] bg-[#0B1228] hover:border-[#334678] text-[#9AA7C7] hover:text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              {dict.inviteToastDismiss}
            </button>
          </div>
        </div>

        {/* 30s expiry bar */}
        <div className="h-1 w-full bg-[#131F40]">
          <div
            key={invite.inviteId}
            className="h-full w-full bg-gradient-to-r from-emerald-400 to-[#22D3EE] animate-qv-invite-timer"
          />
        </div>
      </div>
    </aside>
  );
}
