import { useState } from 'react';
import { QUICK_REACTIONS, QUICK_REACTION_MAP } from '../shared/constants';
import { getUiDict } from '../shared/i18n';
import type { AppLanguage, ReactionId, RoomReactionEvent } from '../shared/types';

interface QuickReactionsBarProps {
  reactions: RoomReactionEvent[];
  onReact: (reactionId: ReactionId) => void;
  language?: AppLanguage;
  compact?: boolean;
  className?: string;
}

export function QuickReactionsBar({
  reactions,
  onReact,
  language = 'en',
  compact = false,
  className = '',
}: QuickReactionsBarProps) {
  const [cooldown, setCooldown] = useState(false);
  const dict = getUiDict(language);

  const handlePress = (id: ReactionId) => {
    if (cooldown) return;
    setCooldown(true);
    onReact(id);
    window.setTimeout(() => setCooldown(false), 720);
  };

  return (
    <div className={`relative ${className}`}>
      {/* Non-blocking floating reaction stream */}
      {reactions.length > 0 && (
        <div
          aria-live="polite"
          className="pointer-events-none absolute bottom-full left-0 right-0 flex justify-center sm:justify-end gap-2 pb-2 overflow-visible z-30"
        >
          {reactions.slice(-5).map((evt, idx) => {
            const def = QUICK_REACTION_MAP[evt.reactionId];
            if (!def) return null;
            return (
              <div
                key={evt.id}
                style={{ transform: `translateX(${(idx % 3 - 1) * 4}px)` }}
                className="animate-qv-float-up inline-flex items-center gap-1.5 rounded-full bg-[#0B1124]/95 border border-[#2F4273] px-2.5 py-1 shadow-lg backdrop-blur-sm"
              >
                <span
                  className={
                    evt.reactionId === 'gg'
                      ? 'text-xs font-extrabold tracking-tight text-[#22D3EE]'
                      : 'text-sm leading-none'
                  }
                >
                  {def.emoji}
                </span>
                <span className="text-[11px] font-semibold text-[#E2E8F0] max-w-[90px] truncate">
                  {evt.username}
                </span>
              </div>
            );
          })}
        </div>
      )}

      <div
        className={`flex items-center gap-1.5 flex-wrap ${
          compact ? 'justify-center sm:justify-start' : 'justify-center'
        }`}
      >
        {!compact && (
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#647499] mr-1">
            {dict.common.reactions}
          </span>
        )}
        {QUICK_REACTIONS.map((item) => {
          const label = language === 'ro' ? item.labelRo : item.labelEn;
          return (
            <button
              key={item.id}
              type="button"
              disabled={cooldown}
              onClick={() => handlePress(item.id)}
              title={label}
              aria-label={label}
              className={`inline-flex items-center justify-center rounded-xl border border-[#1F2B4D] bg-[#0B1124]/90 hover:border-[#3B82F6] hover:bg-[#131F40] transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                compact ? 'h-8 min-w-[34px] px-2 text-xs' : 'h-9 min-w-[40px] px-2.5 text-sm'
              }`}
            >
              <span
                className={
                  item.id === 'gg'
                    ? 'text-[11px] font-extrabold tracking-tight text-[#22D3EE]'
                    : 'leading-none'
                }
              >
                {item.emoji}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
