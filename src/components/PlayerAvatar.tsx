import type { CSSProperties } from 'react';
import { Crown, Flame, Orbit, Sparkles, Star, Trophy, Zap } from 'lucide-react';
import { getAvatarFrameDef, getAvatarGlowDef } from '../shared/constants';
import type { AvatarGlowId } from '../shared/types';

interface PlayerAvatarProps {
  username: string;
  avatarId?: string;
  color?: string;
  frameId?: string;
  glowId?: AvatarGlowId;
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

const GLOW_SPREAD = {
  xs: '-inset-[3px] rounded-[13px] blur-[4px]',
  sm: '-inset-[4px] rounded-[16px] blur-[6px]',
  md: '-inset-[5px] rounded-[18px] blur-[8px]',
  lg: '-inset-[8px] rounded-[23px] blur-[12px]',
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

const FRAME_AURA_SPREAD = {
  xs: '-inset-[2px] rounded-[13px] blur-[4px]',
  sm: '-inset-[4px] rounded-[16px] blur-[6px]',
  md: '-inset-[6px] rounded-[19px] blur-[9px]',
  lg: '-inset-[10px] rounded-[25px] blur-[14px]',
};

const FRAME_AURORA_SPREAD = {
  xs: '-inset-[3px] rounded-[14px] blur-[5px]',
  sm: '-inset-[5px] rounded-[18px] blur-[8px]',
  md: '-inset-[8px] rounded-[22px] blur-[11px]',
  lg: '-inset-[13px] rounded-[28px] blur-[16px]',
};

interface AuroraParticleSpec {
  top: string;
  left: string;
  px: string;
  py: string;
  dur: string;
  delay: string;
  tone: 'primary' | 'secondary' | 'core';
  scale: number;
}

const AURORA_PARTICLES_SM: AuroraParticleSpec[] = [
  { top: '-6%', left: '18%', px: '2px', py: '-3px', dur: '2.9s', delay: '0s', tone: 'core', scale: 0.75 },
  { top: '12%', left: '98%', px: '3px', py: '-2px', dur: '3.2s', delay: '0.8s', tone: 'primary', scale: 0.8 },
  { top: '96%', left: '26%', px: '-2px', py: '3px', dur: '3.5s', delay: '1.4s', tone: 'secondary', scale: 0.75 },
];

const AURORA_PARTICLES_MD: AuroraParticleSpec[] = [
  { top: '-7%', left: '16%', px: '3px', py: '-4px', dur: '2.7s', delay: '0s', tone: 'core', scale: 1 },
  { top: '8%', left: '98%', px: '4px', py: '-3px', dur: '3.1s', delay: '0.6s', tone: 'primary', scale: 1.05 },
  { top: '68%', left: '101%', px: '3px', py: '3px', dur: '2.9s', delay: '1.2s', tone: 'secondary', scale: 0.9 },
  { top: '99%', left: '34%', px: '-3px', py: '4px', dur: '3.4s', delay: '1.7s', tone: 'primary', scale: 0.95 },
  { top: '42%', left: '-6%', px: '-4px', py: '-3px', dur: '3.0s', delay: '2.1s', tone: 'core', scale: 0.85 },
];

const AURORA_PARTICLES_LG: AuroraParticleSpec[] = [
  { top: '-8%', left: '14%', px: '4px', py: '-6px', dur: '2.6s', delay: '0s', tone: 'core', scale: 1.2 },
  { top: '-4%', left: '78%', px: '4px', py: '-5px', dur: '3.2s', delay: '0.5s', tone: 'secondary', scale: 1.1 },
  { top: '36%', left: '103%', px: '5px', py: '-4px', dur: '2.9s', delay: '1.0s', tone: 'primary', scale: 1.25 },
  { top: '84%', left: '96%', px: '4px', py: '5px', dur: '3.4s', delay: '1.5s', tone: 'core', scale: 1.05 },
  { top: '101%', left: '32%', px: '-4px', py: '5px', dur: '3.1s', delay: '1.9s', tone: 'secondary', scale: 1.15 },
  { top: '48%', left: '-7%', px: '-5px', py: '-4px', dur: '2.8s', delay: '2.3s', tone: 'primary', scale: 1.1 },
];

const FRAME_VARIANT_CLASS = {
  cryo: 'qv-frame-v-cryo',
  electric: 'qv-frame-v-electric',
  quantum: 'qv-frame-v-quantum',
  emerald: 'qv-frame-v-emerald',
  solar: 'qv-frame-v-solar',
  nova: 'qv-frame-v-nova',
  holo: 'qv-frame-v-holo',
} as const;

export function PlayerAvatar({
  username,
  avatarId = 'pulse',
  color = '#3B82F6',
  frameId,
  glowId,
  size = 'sm',
  isHost = false,
  disconnected = false,
}: PlayerAvatarProps) {
  const glyph = renderAvatarGlyph(avatarId, ICON_SIZES[size]);
  const initial = (username || 'P').slice(0, 1).toUpperCase();
  const frameDef = getAvatarFrameDef(frameId);
  const glowDef = getAvatarGlowDef(glowId);
  const hasDynamicGlow = glowDef.isAnimated && !disconnected;
  const isHolo = Boolean(frameDef?.isHolographic);
  const variantClass = frameDef ? FRAME_VARIANT_CLASS[frameDef.motionVariant] : '';
  const particles =
    frameDef && !disconnected
      ? size === 'lg'
        ? AURORA_PARTICLES_LG
        : size === 'md'
        ? AURORA_PARTICLES_MD
        : size === 'sm'
        ? AURORA_PARTICLES_SM
        : []
      : [];
  const baseParticlePx = size === 'lg' ? 4 : size === 'md' ? 3.2 : 2.6;

  const avatarEl = (
    <div
      className={`relative z-10 ${SIZE_CLASSES[size]} rounded-xl flex items-center justify-center font-display font-bold text-white border ${
        frameDef
          ? 'border-[#050814]/85 ring-1 ring-inset ring-white/15'
          : hasDynamicGlow
          ? 'border-white/35'
          : 'border-white/15'
      } transition-opacity ${disconnected ? 'opacity-45 grayscale' : ''}`}
      style={{
        background: `radial-gradient(circle at 30% 25%, ${color}ee, ${color}88 65%, #0b1124 100%)`,
        boxShadow:
          disconnected || frameDef
            ? frameDef && !disconnected
              ? 'inset 0 1px 0 rgba(255,255,255,0.24)'
              : 'none'
            : hasDynamicGlow
            ? `0 0 0 1px ${glowDef.accentHex}88, 0 0 18px -2px ${glowDef.shadowColor}`
            : `0 6px 18px -6px ${color}99`,
      }}
      title={username}
    >
      {glyph || initial}
    </div>
  );

  return (
    <div className={`qv-frame-wrap relative inline-flex shrink-0 isolate ${variantClass}`}>
      {/* Outer multi-layered aurora ribbon glows & fluid radial cloud */}
      {frameDef && !disconnected && (
        <>
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute z-0 qv-frame-aurora-layer ${FRAME_AURORA_SPREAD[size]} ${
              hasDynamicGlow ? 'opacity-65' : ''
            }`}
            style={{
              background: `conic-gradient(from 40deg, ${frameDef.glowColor}, transparent 28%, ${frameDef.secondaryGlow} 52%, transparent 78%, ${frameDef.glowColor})`,
            }}
          />
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute z-0 qv-frame-aurora-layer-b ${FRAME_AURORA_SPREAD[size]} ${
              hasDynamicGlow ? 'opacity-55' : ''
            }`}
            style={{
              background: `radial-gradient(ellipse at 20% 20%, ${frameDef.secondaryGlow}, transparent 55%), radial-gradient(ellipse at 85% 80%, ${frameDef.glowColor}, transparent 58%)`,
            }}
          />
        </>
      )}

      {hasDynamicGlow ? (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute z-0 ${GLOW_SPREAD[size]} ${
            glowDef.isAurora ? 'qv-avatar-glow-aurora' : 'qv-avatar-glow-halo'
          }`}
          style={{
            background: glowDef.haloBackground,
            boxShadow: `0 0 22px -2px ${glowDef.shadowColor}`,
          }}
        />
      ) : (
        frameDef &&
        !disconnected && (
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute z-0 qv-frame-aura ${FRAME_AURA_SPREAD[size]}`}
            style={{
              background: `radial-gradient(circle at 22% 18%, ${frameDef.glowColor}, transparent 54%), radial-gradient(circle at 82% 84%, ${frameDef.secondaryGlow}, transparent 58%), radial-gradient(circle at 50% 50%, rgba(255,255,255,0.16), transparent 65%)`,
            }}
          />
        )
      )}

      <div className="relative z-10 inline-flex">
        {frameDef ? (
          <div
            className={`qv-frame-ring ${FRAME_PADDING[size]} ${
              disconnected ? 'opacity-50 grayscale' : ''
            }`}
            style={{
              background: frameDef.ringStyle,
              boxShadow: disconnected
                ? 'none'
                : isHolo
                ? `0 0 22px -2px ${frameDef.glowColor}, 0 0 14px -2px ${frameDef.secondaryGlow}, 0 0 0 1px rgba(255,255,255,0.24)`
                : `0 0 18px -2px ${frameDef.glowColor}, 0 0 12px -3px ${frameDef.secondaryGlow}, 0 0 0 1px rgba(255,255,255,0.14)`,
            }}
            title={`${username} · ${frameDef.title}`}
          >
            {!disconnected && (
              <>
                <span
                  aria-hidden="true"
                  className="qv-frame-conic"
                  style={
                    {
                      '--qv-frame-conic': frameDef.conicStyle,
                    } as CSSProperties
                  }
                />
                {/* Fluid radial gradient sheen flowing underneath the avatar bezel */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-[35%] z-[2] qv-frame-fluid-radial"
                  style={{
                    background: `radial-gradient(ellipse at 26% 24%, rgba(255,255,255,0.52), transparent 44%), radial-gradient(ellipse at 78% 76%, ${frameDef.secondaryGlow}, transparent 52%), radial-gradient(ellipse at 32% 82%, ${frameDef.glowColor}, transparent 56%)`,
                    mixBlendMode: 'screen',
                  }}
                />
                <span aria-hidden="true" className="qv-frame-sheen z-[5]" />
              </>
            )}
            {avatarEl}
          </div>
        ) : (
          avatarEl
        )}
      </div>

      {/* Orbiting aurora glow particles */}
      {particles.length > 0 && frameDef && (
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 z-[15]">
          {particles.map((pt, idx) => {
            const pSize = Math.max(2, baseParticlePx * pt.scale);
            const pColor =
              pt.tone === 'core'
                ? '#FFFFFF'
                : pt.tone === 'secondary'
                ? frameDef.secondaryGlow
                : frameDef.glowColor;
            const pHalo =
              pt.tone === 'secondary' ? frameDef.secondaryGlow : frameDef.glowColor;
            return (
              <span
                key={idx}
                className="qv-frame-particle"
                style={
                  {
                    top: pt.top,
                    left: pt.left,
                    width: `${pSize}px`,
                    height: `${pSize}px`,
                    background: `radial-gradient(circle, ${pColor} 0%, ${pHalo} 60%, transparent 100%)`,
                    boxShadow: `0 0 ${Math.round(pSize * 2.4)}px ${pSize * 0.5}px ${pHalo}`,
                    '--qv-px': pt.px,
                    '--qv-py': pt.py,
                    '--qv-p-dur': pt.dur,
                    '--qv-p-delay': pt.delay,
                  } as CSSProperties
                }
              />
            );
          })}
        </span>
      )}
      {isHolo && !disconnected && (size === 'md' || size === 'lg') && (
        <span
          className="qv-holo-sparkle absolute z-20 -bottom-1 -right-1 rounded-full bg-[#050814] border border-white/50 text-white flex items-center justify-center shadow-lg"
          style={{
            width: size === 'lg' ? 19 : 15,
            height: size === 'lg' ? 19 : 15,
            boxShadow: `0 0 12px ${frameDef?.glowColor}, 0 0 6px ${frameDef?.secondaryGlow}`,
          }}
          title={frameDef?.title}
        >
          <Sparkles size={size === 'lg' ? 10 : 8} strokeWidth={2.5} />
        </span>
      )}
      {isHost && (
        <span
          className="absolute z-20 -top-1.5 -right-1.5 h-4 w-4 rounded-full bg-[#F5B731] text-[#050814] flex items-center justify-center shadow"
          title="Room Host"
        >
          <Crown size={10} strokeWidth={2.8} />
        </span>
      )}
    </div>
  );
}
