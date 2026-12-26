import { Crown, Flame, Orbit, Sparkles, Star, Trophy, Zap } from 'lucide-react';
import { getAvatarFrameDef } from '../shared/constants';

interface PlayerAvatarProps {
  username: string;
  avatarId?: string;
  color?: string;
  frameId?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  isHost?: boolean;
  disconnected?: boolean;
}

const SIZE_CLASSES = {
  xs: 'h-7 w-7 text-xs',
  sm: 'h-9 w-9 text-sm',
  md: 'h-11 w-11 text-base',
  lg: 'h-16 w-16 text-xl',
};

const FRAME_PADDING = {
  xs: 'p-[1.5px] rounded-[11px]',
  sm: 'p-[2px] rounded-[14px]',
  md: 'p-[2.5px] rounded-[15px]',
  lg: 'p-[3px] rounded-[19px]',
};

const ICON_SIZES = {
  xs: 13,
  sm: 16,
  md: 20,
  lg: 28,
};

function renderAvatarGlyph(avatarId: string, size: number) {
  switch (avatarId) {
    case 'pulse':
      return <Zap size={size} strokeWidth={2.2} />;
    case 'nova':
      return <Sparkles size={size} strokeWidth={2.2} />;
    case 'volt':
      return <Flame size={size} strokeWidth={2.2} />;
    case 'crown':
      return <Crown size={size} strokeWidth={2.2} />;
    case 'orbit':
      return <Orbit size={size} strokeWidth={2.2} />;
    case 'apex':
      return <Trophy size={size} strokeWidth={2.2} />;
    case 'comet':
      return <Star size={size} strokeWidth={2.2} />;
    default:
      return null;
  }
}

export function PlayerAvatar({
  username,
  avatarId = 'pulse',
  color = '#3B82F6',
  frameId,
  size = 'sm',
  isHost = false,
  disconnected = false,
}: PlayerAvatarProps) {
  const glyph = renderAvatarGlyph(avatarId, ICON_SIZES[size]);
  const initial = (username || 'P').slice(0, 1).toUpperCase();
  const frameDef = getAvatarFrameDef(frameId);
  const isHolo = Boolean(frameDef?.isHolographic);

  const avatarEl = (
    <div
      className={`${SIZE_CLASSES[size]} rounded-xl flex items-center justify-center font-display font-bold text-white border ${
        frameDef ? 'border-[#050814]/80' : 'border-white/15'
      } transition-opacity ${disconnected ? 'opacity-45 grayscale' : ''}`}
      style={{
        background: `radial-gradient(circle at 30% 25%, ${color}ee, ${color}88 65%, #0b1124 100%)`,
        boxShadow:
          disconnected || frameDef ? 'none' : `0 6px 18px -6px ${color}99`,
      }}
      title={username}
    >
      {glyph || initial}
    </div>
  );

  return (
    <div className="relative inline-flex shrink-0">
      {frameDef ? (
        <div
          className={`${FRAME_PADDING[size]} ${isHolo ? 'qv-holo-ring' : ''} ${
            disconnected ? 'opacity-50 grayscale' : ''
          }`}
          style={{
            background: frameDef.ringStyle,
            boxShadow: disconnected
              ? 'none'
              : isHolo
              ? `0 0 22px -3px ${frameDef.glowColor}, 0 0 6px 0 rgba(255,255,255,0.22)`
              : `0 0 16px -4px ${frameDef.glowColor}`,
          }}
          title={`${username} · ${frameDef.title}`}
        >
          {avatarEl}
        </div>
      ) : (
        avatarEl
      )}
      {isHolo && !disconnected && (size === 'md' || size === 'lg') && (
        <span
          className="absolute -bottom-1 -right-1 rounded-full bg-[#050814] border border-white/40 text-white flex items-center justify-center shadow-lg"
          style={{
            width: size === 'lg' ? 18 : 14,
            height: size === 'lg' ? 18 : 14,
            boxShadow: `0 0 10px ${frameDef?.glowColor}`,
          }}
          title={frameDef?.title}
        >
          <Sparkles size={size === 'lg' ? 10 : 8} strokeWidth={2.5} />
        </span>
      )}
      {isHost && (
        <span
          className="absolute -top-1.5 -right-1.5 h-4 w-4 rounded-full bg-[#F5B731] text-[#050814] flex items-center justify-center shadow"
          title="Room Host"
        >
          <Crown size={10} strokeWidth={2.8} />
        </span>
      )}
    </div>
  );
}
