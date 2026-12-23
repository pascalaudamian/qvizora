import React from 'react';
import { Crown, Gem, Shield, Sparkles, Trophy } from 'lucide-react';
import { getLeagueDef, getLeagueForMmr } from '../shared/competitive';
import type { LeagueId } from '../shared/types';

interface LeagueBadgeProps {
  league?: LeagueId;
  mmr?: number;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  showMmr?: boolean;
}

export const LeagueBadge: React.FC<LeagueBadgeProps> = ({
  league,
  mmr,
  size = 'sm',
  showMmr = false,
}) => {
  const def = league ? getLeagueDef(league) : getLeagueForMmr(mmr ?? 1000);

  const Icon =
    def.id === 'elite'
      ? Crown
      : def.id === 'diamond'
      ? Gem
      : def.id === 'gold'
      ? Trophy
      : def.id === 'silver'
      ? Sparkles
      : Shield;

  const sizeClass =
    size === 'xs'
      ? 'px-2 py-0.5 text-[10px] gap-1'
      : size === 'lg'
      ? 'px-4 py-1.5 text-sm gap-2'
      : size === 'md'
      ? 'px-3 py-1 text-xs gap-1.5'
      : 'px-2.5 py-0.5 text-[11px] gap-1.5';

  const iconSize = size === 'xs' ? 11 : size === 'lg' ? 17 : size === 'md' ? 14 : 12;

  return (
    <span
      className={`inline-flex items-center rounded-full font-display font-bold uppercase tracking-wider border ${sizeClass}`}
      style={{
        color: def.color,
        background: def.bgTint,
        borderColor: `${def.color}55`,
        boxShadow: `0 0 14px ${def.glow}`,
      }}
    >
      <Icon size={iconSize} />
      <span>{def.name}</span>
      {showMmr && typeof mmr === 'number' && (
        <span className="font-mono opacity-90 text-white/90">{Math.round(mmr)}</span>
      )}
    </span>
  );
};
