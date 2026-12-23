import { useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { Clock, Coins, Disc3, LogIn, Sparkles } from 'lucide-react';
import {
  DAILY_SPIN_PRIZES,
  formatCountdownMs,
  getDailySpinStatus,
  rollDailySpinPrize,
  type SpinPrizeDef,
} from '../shared/constants';
import { claimDailySpinReward } from '../lib/firestoreService';
import { soundFx } from '../lib/audio';
import { getUiDict } from '../shared/i18n';
import type { AppLanguage, UserPublicProfile } from '../shared/types';

interface DailySpinWheelProps {
  uid: string | null;
  profile: UserPublicProfile | null;
  language?: AppLanguage;
  onProfileUpdated: (next: UserPublicProfile) => void;
  onSignIn: () => void;
}

const SLICE_COUNT = DAILY_SPIN_PRIZES.length;
const SLICE_ANGLE = 360 / SLICE_COUNT;
const CX = 150;
const CY = 150;
const R = 132;
const TOTAL_WEIGHT = DAILY_SPIN_PRIZES.reduce((sum, p) => sum + p.weight, 0);

function polarToCartesian(cx: number, cy: number, radius: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad),
  };
}

function describeSlice(index: number): string {
  const startAngle = index * SLICE_ANGLE;
  const endAngle = startAngle + SLICE_ANGLE;
  const start = polarToCartesian(CX, CY, R, endAngle);
  const end = polarToCartesian(CX, CY, R, startAngle);
  const largeArc = SLICE_ANGLE <= 180 ? '0' : '1';
  return [
    `M ${CX} ${CY}`,
    `L ${end.x} ${end.y}`,
    `A ${R} ${R} 0 ${largeArc} 1 ${start.x} ${start.y}`,
    'Z',
  ].join(' ');
}

const RARITY_COLORS: Record<SpinPrizeDef['rarity'], string> = {
  common: '#9AA7C7',
  uncommon: '#22D3EE',
  rare: '#A855F7',
  legendary: '#F5B731',
};

export function DailySpinWheel({
  uid,
  profile,
  language = 'en',
  onProfileUpdated,
  onSignIn,
}: DailySpinWheelProps) {
  const dict = getUiDict(language);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [rotationDeg, setRotationDeg] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [loadingClaim, setLoadingClaim] = useState(false);
  const [wonBanner, setWonBanner] = useState<{
    text: string;
    rarity: SpinPrizeDef['rarity'];
    leveledUp: boolean;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const finishTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingProfileRef = useRef<UserPublicProfile | null>(null);
  const onProfileUpdatedRef = useRef(onProfileUpdated);
  onProfileUpdatedRef.current = onProfileUpdated;

  const status = getDailySpinStatus(profile?.lastSpinDate, new Date(nowMs));

  // Tick countdown when spin already used today
  useEffect(() => {
    if (status.canSpin || !profile) return;
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [status.canSpin, profile]);

  useEffect(() => {
    return () => {
      if (finishTimerRef.current) {
        clearTimeout(finishTimerRef.current);
      }
      if (pendingProfileRef.current) {
        onProfileUpdatedRef.current(pendingProfileRef.current);
        pendingProfileRef.current = null;
      }
    };
  }, []);

  const handleSpin = async () => {
    if (!uid || !profile) {
      onSignIn();
      return;
    }
    if (!status.canSpin || spinning || loadingClaim) return;

    setErrorMsg(null);
    setWonBanner(null);
    setLoadingClaim(true);

    const { prize, index } = rollDailySpinPrize();

    try {
      const result = await claimDailySpinReward(uid, profile, prize);
      pendingProfileRef.current = result.updatedProfile;
      setLoadingClaim(false);
      setSpinning(true);
      soundFx.playCountdownTick(false);

      // Compute clockwise target rotation so slice center stops under the 12 o'clock pointer
      const sliceCenterDeg = index * SLICE_ANGLE + SLICE_ANGLE / 2;
      const landingMod = (360 - sliceCenterDeg) % 360;
      const currentMod = ((rotationDeg % 360) + 360) % 360;
      const delta = (landingMod - currentMod + 360) % 360;
      const nextRotation = rotationDeg + 360 * 6 + delta;
      setRotationDeg(nextRotation);

      finishTimerRef.current = setTimeout(() => {
        finishTimerRef.current = null;
        setSpinning(false);
        const committed = pendingProfileRef.current;
        pendingProfileRef.current = null;
        if (committed) {
          onProfileUpdated(committed);
        }
        setWonBanner({
          text: result.rewardText,
          rarity: prize.rarity,
          leveledUp: result.leveledUp,
        });
        soundFx.playVictory();
        try {
          void confetti({
            particleCount: prize.rarity === 'legendary' ? 110 : prize.rarity === 'rare' ? 80 : 50,
            spread: 70,
            origin: { y: 0.55 },
            colors: ['#F5B731', '#22D3EE', '#A855F7', '#3B82F6', '#D946EF'],
          });
        } catch {
          // confetti optional
        }
      }, 4700);
    } catch (err) {
      setLoadingClaim(false);
      setErrorMsg(err instanceof Error ? err.message : 'Unable to spin right now.');
    }
  };

  return (
    <section className="qvizora-panel rounded-2xl p-6 sm:p-7 overflow-hidden">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left: Interactive SVG Wheel */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center">
          <div className="relative w-[280px] h-[280px] sm:w-[300px] sm:h-[300px] select-none">
            {/* Top Pointer Needle */}
            <div
              className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-20 pointer-events-none"
              aria-hidden="true"
            >
              <div
                className="w-0 h-0 border-l-[13px] border-l-transparent border-r-[13px] border-r-transparent border-t-[24px] border-t-[#F5B731]"
                style={{ filter: 'drop-shadow(0 4px 10px rgba(245, 183, 49, 0.65))' }}
              />
            </div>

            {/* Outer ambient halo */}
            <div
              className="absolute inset-2 rounded-full pointer-events-none"
              style={{
                boxShadow:
                  status.canSpin && !spinning
                    ? '0 0 42px rgba(245, 183, 49, 0.18), 0 0 60px rgba(59, 130, 246, 0.22)'
                    : '0 0 28px rgba(59, 130, 246, 0.14)',
              }}
            />

            {/* Rotating Wheel SVG */}
            <div
              className="w-full h-full"
              style={{
                transform: `rotate(${rotationDeg}deg)`,
                transition: spinning
                  ? 'transform 4.6s cubic-bezier(0.12, 0.82, 0.14, 1)'
                  : 'none',
              }}
            >
              <svg viewBox="0 0 300 300" className="w-full h-full">
                <defs>
                  <radialGradient id="qvWheelGloss" cx="50%" cy="35%" r="65%">
                    <stop offset="0%" stopColor="rgba(255,255,255,0.22)" />
                    <stop offset="100%" stopColor="rgba(5,8,20,0.25)" />
                  </radialGradient>
                </defs>

                {/* Outer rim */}
                <circle cx={CX} cy={CY} r={146} fill="#0A1228" stroke="#F5B731" strokeWidth="3.5" />

                {/* Rim studs */}
                {Array.from({ length: 16 }).map((_, idx) => {
                  const pt = polarToCartesian(CX, CY, 139, idx * 22.5);
                  return (
                    <circle
                      key={idx}
                      cx={pt.x}
                      cy={pt.y}
                      r={idx % 2 === 0 ? 3 : 2}
                      fill={idx % 2 === 0 ? '#F5B731' : '#22D3EE'}
                      opacity={0.9}
                    />
                  );
                })}

                {/* 8 Prize Slices */}
                {DAILY_SPIN_PRIZES.map((prize, idx) => {
                  const midAngle = idx * SLICE_ANGLE + SLICE_ANGLE / 2;
                  const labelPos = polarToCartesian(CX, CY, 88, midAngle);
                  return (
                    <g key={prize.id}>
                      <path
                        d={describeSlice(idx)}
                        fill={prize.color}
                        stroke="#050814"
                        strokeWidth="2.5"
                        opacity={profile && !status.canSpin && !spinning ? 0.65 : 1}
                      />
                      <text
                        x={labelPos.x}
                        y={labelPos.y}
                        fill="#FFFFFF"
                        fontSize="12"
                        fontWeight="800"
                        textAnchor="middle"
                        dominantBaseline="middle"
                        transform={`rotate(${midAngle}, ${labelPos.x}, ${labelPos.y})`}
                        style={{
                          fontFamily: 'Space Grotesk, system-ui, sans-serif',
                          textShadow: '0 1px 4px rgba(0,0,0,0.65)',
                        }}
                      >
                        {prize.shortLabel}
                      </text>
                    </g>
                  );
                })}

                {/* Subtle glossy overlay */}
                <circle cx={CX} cy={CY} r={R} fill="url(#qvWheelGloss)" pointerEvents="none" />
              </svg>
            </div>

            {/* Center Hub Button */}
            <button
              type="button"
              onClick={() => void handleSpin()}
              disabled={Boolean(profile) && (!status.canSpin || spinning || loadingClaim)}
              aria-label="Spin daily prize wheel"
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-16 w-16 rounded-full bg-[#050814] border-2 border-[#F5B731] flex flex-col items-center justify-center text-white font-display font-extrabold text-[11px] tracking-[0.12em] uppercase shadow-lg transition-transform hover:scale-105 active:scale-95 disabled:opacity-75 disabled:hover:scale-100 cursor-pointer disabled:cursor-default z-10"
            >
              {spinning ? (
                <Disc3 size={20} className="text-[#F5B731] animate-spin" />
              ) : (
                <span className="text-[#F5B731]">{status.canSpin || !profile ? 'SPIN' : 'DONE'}</span>
              )}
            </button>
          </div>
        </div>

        {/* Right: Info, Prize Odds Legend & CTA */}
        <div className="lg:col-span-7 space-y-5">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#9AA7C7]">
              <span className="text-[#F5B731] font-semibold">{dict.spinWheel.title}</span>
              <span aria-hidden="true">·</span>
              <span>{dict.spinWheel.nextSpin}</span>
              {profile && (profile.totalSpins || 0) > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-nums">{profile.totalSpins}</span>
                </>
              )}
            </div>
            <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-white">
              {dict.spinWheel.title}
            </h2>
            <p className="text-sm text-[#9AA7C7] leading-relaxed">{dict.spinWheel.subtitle}</p>
          </div>

          {wonBanner && (
            <div className="rounded-xl bg-emerald-500/12 border border-[#F5B731]/55 px-4 py-3 text-sm flex items-center gap-2.5 animate-qv-enter">
              <Sparkles size={18} className="text-[#F5B731] shrink-0" />
              <div className="text-white">
                <span className="font-display font-bold">{dict.spinWheel.youWon}: </span>
                <span className="font-semibold text-[#F5B731]">{wonBanner.text}</span>
                {wonBanner.leveledUp && profile && (
                  <span className="text-[#22D3EE] ml-2 font-semibold">
                    {dict.profile.level} {profile.level}
                  </span>
                )}
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="rounded-xl bg-rose-500/12 border border-rose-500/40 px-4 py-2.5 text-sm text-rose-200">
              {errorMsg}
            </div>
          )}

          {/* Compact Prize Legend */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {DAILY_SPIN_PRIZES.map((p) => {
              const chance = Math.round((p.weight / TOTAL_WEIGHT) * 100);
              return (
                <div
                  key={p.id}
                  className="rounded-xl bg-[#070C1B] border border-[#1A2542] px-3 py-2 space-y-0.5"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className="h-2 w-2 rounded-full shrink-0"
                      style={{ backgroundColor: p.color }}
                      aria-hidden="true"
                    />
                    <span
                      className="text-[10px] font-mono-nums font-semibold"
                      style={{ color: RARITY_COLORS[p.rarity] }}
                    >
                      {chance}%
                    </span>
                  </div>
                  <div className="text-xs font-semibold text-white truncate" title={p.label}>
                    {p.shortLabel}
                  </div>
                  <div className="text-[10px] capitalize text-[#647499]">{p.rarity}</div>
                </div>
              );
            })}
          </div>

          {/* Primary Action */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            {!profile ? (
              <button
                type="button"
                onClick={onSignIn}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-display font-bold text-sm text-white qvizora-gradient-btn cursor-pointer"
              >
                <LogIn size={16} />
                {dict.nav.signIn}
              </button>
            ) : status.canSpin || spinning || loadingClaim ? (
              <button
                type="button"
                disabled={spinning || loadingClaim}
                onClick={() => void handleSpin()}
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl font-display font-bold text-sm text-[#050814] bg-[#F5B731] hover:bg-[#fbbf24] disabled:opacity-60 transition-colors cursor-pointer"
              >
                <Disc3 size={17} className={spinning || loadingClaim ? 'animate-spin' : ''} />
                {loadingClaim
                  ? dict.common.loading
                  : spinning
                  ? dict.spinWheel.spinning
                  : dict.spinWheel.spinNow}
              </button>
            ) : (
              <div className="inline-flex items-center gap-2.5 px-5 py-3 rounded-xl bg-[#081226] border border-[#1F2B4D] text-sm font-semibold text-[#9AA7C7]">
                <Clock size={16} className="text-[#22D3EE]" />
                <span>{dict.spinWheel.nextSpin}</span>
                <span className="font-mono-nums text-white font-bold">
                  {formatCountdownMs(status.msUntilNextReset)}
                </span>
              </div>
            )}

            {profile && (
              <span className="inline-flex items-center gap-1.5 text-xs font-mono-nums text-[#F5B731]">
                <Coins size={14} />
                {(profile.qCoins || 0).toLocaleString()} Q-Coins
              </span>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
