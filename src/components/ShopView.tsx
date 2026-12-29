import { useState } from 'react';
import { Award, Check, Clock, Coins, LogIn, Scissors, ShieldCheck, Sparkles } from 'lucide-react';
import type { User } from 'firebase/auth';
import { PlayerAvatar } from './PlayerAvatar';
import {
  AVATAR_FRAMES,
  LIFELINE_ITEMS,
  SHOP_BADGES,
  type LifelineId,
} from '../shared/constants';
import {
  equipAvatarFrame,
  purchaseAvatarFrame,
  purchaseLifeline,
  purchaseShopBadge,
} from '../lib/firestoreService';
import { soundFx } from '../lib/audio';
import { getUiDict } from '../shared/i18n';
import type { AppLanguage, UserPublicProfile } from '../shared/types';

interface ShopViewProps {
  user: User | null;
  profile: UserPublicProfile | null;
  language?: AppLanguage;
  onProfileUpdated: (next: UserPublicProfile) => void;
  onSignIn: () => void;
}

export function ShopView({
  user,
  profile,
  language = 'en',
  onProfileUpdated,
  onSignIn,
}: ShopViewProps) {
  const dict = getUiDict(language);
  const isRo = language === 'ro';
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [toast, setToast] = useState<{ text: string; tone: 'ok' | 'err' } | null>(null);

  const flash = (text: string, tone: 'ok' | 'err' = 'ok') => {
    setToast({ text, tone });
    setTimeout(() => setToast(null), 2800);
  };

  if (!user || !profile) {
    return (
      <div className="qvizora-panel rounded-2xl p-10 sm:p-14 text-center max-w-xl mx-auto animate-qv-enter">
        <Coins size={32} className="text-[#F5B731] mx-auto mb-3" />
        <h1 className="font-display font-extrabold text-3xl text-white mb-3">
          {dict.shop.title}
        </h1>
        <p className="text-sm sm:text-base text-[#9AA7C7] mb-7 leading-relaxed">
          {dict.shop.signInToBuy}
        </p>
        <button
          type="button"
          onClick={onSignIn}
          className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl font-display font-bold text-base text-white qvizora-gradient-btn cursor-pointer"
        >
          <LogIn size={18} />
          {dict.title.signInGoogle}
        </button>
      </div>
    );
  }

  const coins = profile.qCoins || 0;
  const ownedFrames = profile.ownedFrames || [];
  const equippedFrame = profile.equippedFrame || 'none';
  const lifelines = profile.lifelines || { fiftyFifty: 0, extraTime: 0 };
  const ownedBadges = profile.badges || [];

  const handleBuyFrame = async (frameId: string, title: string) => {
    setBusyKey(`frame-${frameId}`);
    try {
      const updated = await purchaseAvatarFrame(user.uid, profile, frameId);
      soundFx.playCorrect(2);
      onProfileUpdated(updated);
      flash(`Unlocked and equipped "${title}"!`);
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Purchase failed.', 'err');
    } finally {
      setBusyKey(null);
    }
  };

  const handleEquipFrame = async (frameId: string, label: string) => {
    setBusyKey(`equip-${frameId}`);
    try {
      const updated = await equipAvatarFrame(user.uid, profile, frameId);
      soundFx.playClick();
      onProfileUpdated(updated);
      flash(frameId === 'none' ? 'Removed avatar frame.' : `Equipped "${label}".`);
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Could not update frame.', 'err');
    } finally {
      setBusyKey(null);
    }
  };

  const handleBuyBadge = async (badgeId: string, title: string) => {
    setBusyKey(`badge-${badgeId}`);
    try {
      const updated = await purchaseShopBadge(user.uid, profile, badgeId);
      soundFx.playCorrect(3);
      onProfileUpdated(updated);
      flash(`Unlocked "${title}" badge!`);
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Purchase failed.', 'err');
    } finally {
      setBusyKey(null);
    }
  };

  const handleBuyLifeline = async (id: LifelineId, title: string, isBundle: boolean) => {
    setBusyKey(`life-${id}-${isBundle ? '3' : '1'}`);
    try {
      const updated = await purchaseLifeline(user.uid, profile, id, isBundle);
      soundFx.playCorrect(1);
      onProfileUpdated(updated);
      flash(`Added ${isBundle ? '3×' : '1×'} ${title} to your match loadout!`);
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Purchase failed.', 'err');
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div className="space-y-7 animate-qv-enter">
      {/* Header & Balance */}
      <section className="qvizora-panel rounded-2xl p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <PlayerAvatar
            username={profile.username}
            avatarId={profile.avatarId}
            color={profile.avatarColor}
            frameId={equippedFrame}
            size="lg"
          />
          <div>
            <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-white">
              {dict.shop.title}
            </h1>
            <p className="text-sm text-[#9AA7C7] mt-0.5">
              {dict.shop.subtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 px-5 py-3 rounded-2xl bg-[#070C1B] border border-[#F5B731]/40 shrink-0 self-start sm:self-center">
          <Coins size={22} className="text-[#F5B731]" />
          <div>
            <div className="text-[11px] uppercase tracking-[0.12em] text-[#9AA7C7]">
              {dict.shop.balance}
            </div>
            <div className="font-mono-nums font-bold text-xl text-[#F5B731]">
              {coins.toLocaleString()} Q-Coins
            </div>
          </div>
        </div>
      </section>

      {toast && (
        <div
          className={`rounded-xl px-4 py-2.5 text-sm border ${
            toast.tone === 'err'
              ? 'bg-rose-500/12 border-rose-500/40 text-rose-200'
              : 'bg-emerald-500/12 border-emerald-500/40 text-emerald-200'
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* Match Lifelines */}
      <section className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display font-bold text-xl text-white flex items-center gap-2">
            <ShieldCheck size={20} className="text-[#22D3EE]" />
            {dict.shop.lifelinesTab}
          </h2>
          <span className="text-xs text-[#647499]">
            {dict.shop.cosmeticsNote}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {LIFELINE_ITEMS.map((item) => {
            const stock = lifelines[item.id] || 0;
            const canBuyOne = coins >= item.unitCost;
            const canBuyBundle = coins >= item.bundleCost;
            return (
              <div
                key={item.id}
                className="qvizora-panel rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    <div
                      className="h-11 w-11 rounded-xl flex items-center justify-center shrink-0 border border-white/10"
                      style={{ backgroundColor: `${item.accent}20`, color: item.accent }}
                    >
                      {item.id === 'fiftyFifty' ? <Scissors size={20} /> : <Clock size={20} />}
                    </div>
                    <div>
                      <h3 className="font-display font-bold text-base text-white">{item.title}</h3>
                      <p className="text-xs text-[#9AA7C7] leading-relaxed mt-1">
                        {item.description}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[10px] uppercase tracking-[0.12em] text-[#647499]">
                      {dict.shop.owned}
                    </div>
                    <div className="font-mono-nums font-bold text-lg text-white">{stock}×</div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-[#182341]">
                  <button
                    type="button"
                    disabled={!canBuyOne || busyKey !== null}
                    onClick={() => void handleBuyLifeline(item.id, item.title, false)}
                    className="py-2.5 px-3 rounded-xl text-xs font-bold bg-[#101933] border border-[#2F4273] hover:border-[#3B82F6] text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    {dict.shop.buy} 1× · <span className="font-mono-nums text-[#F5B731]">{item.unitCost}</span>
                  </button>
                  <button
                    type="button"
                    disabled={!canBuyBundle || busyKey !== null}
                    onClick={() => void handleBuyLifeline(item.id, item.title, true)}
                    className="py-2.5 px-3 rounded-xl text-xs font-bold text-white qvizora-gradient-btn disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {dict.shop.buy} 3× · <span className="font-mono-nums">{item.bundleCost}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Avatar Frames */}
      <section className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display font-bold text-xl text-white flex items-center gap-2">
            <Sparkles size={20} className="text-[#A855F7]" />
            {dict.shop.framesTab}
          </h2>
          {equippedFrame !== 'none' && (
            <button
              type="button"
              disabled={busyKey !== null}
              onClick={() => void handleEquipFrame('none', 'Default')}
              className="text-xs font-semibold text-[#9AA7C7] hover:text-white cursor-pointer"
            >
              {isRo ? 'Revino la rama implicită' : 'Reset to Default Rim'}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {AVATAR_FRAMES.map((frame) => {
            const owned = ownedFrames.includes(frame.id);
            const equipped = equippedFrame === frame.id;
            const affordable = coins >= frame.cost;

            return (
              <div
                key={frame.id}
                className={`qvizora-panel qv-mode-card relative overflow-hidden rounded-2xl p-5 flex items-center justify-between gap-4 border transition-[border-color,box-shadow,transform] duration-200 ${
                  equipped ? 'border-[#F5B731]/70 shadow-[0_0_24px_-10px_rgba(245,183,49,0.5)]' : 'border-[#1F2B4D] hover:border-white/25'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-25"
                  style={{
                    background: `radial-gradient(circle at 12% 50%, ${frame.glowColor}, ${frame.secondaryGlow} 36%, transparent 72%)`,
                  }}
                />
                <div className="relative z-10 flex items-center gap-3.5 min-w-0">
                  <PlayerAvatar
                    username={profile.username}
                    avatarId={profile.avatarId}
                    color={profile.avatarColor}
                    frameId={frame.id}
                    size="md"
                  />
                  <div className="min-w-0">
                    <div className="font-display font-bold text-sm text-white truncate">
                      {frame.title}
                    </div>
                    <div className="text-xs text-[#9AA7C7]">{frame.description}</div>
                  </div>
                </div>

                <div className="relative z-10 shrink-0">
                  {equipped ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#F5B731]">
                      <Check size={14} />
                      {dict.shop.equipped}
                    </span>
                  ) : owned ? (
                    <button
                      type="button"
                      disabled={busyKey !== null}
                      onClick={() => void handleEquipFrame(frame.id, frame.title)}
                      className="px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-[#101933] border border-[#2F4273] hover:border-[#22D3EE] cursor-pointer"
                    >
                      {dict.shop.equip}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!affordable || busyKey !== null}
                      onClick={() => void handleBuyFrame(frame.id, frame.title)}
                      className="px-3.5 py-2 rounded-xl text-xs font-bold text-[#050814] bg-[#F5B731] hover:bg-[#fbbf24] disabled:opacity-40 disabled:cursor-not-allowed font-mono-nums cursor-pointer"
                    >
                      {frame.cost}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Prestige Badges */}
      <section className="space-y-3.5">
        <h2 className="font-display font-bold text-xl text-white flex items-center gap-2">
          <Award size={20} className="text-[#F5B731]" />
          {dict.shop.badgesTab}
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {SHOP_BADGES.map((badge) => {
            const owned = ownedBadges.includes(badge.id);
            const affordable = coins >= badge.cost;
            return (
              <div
                key={badge.id}
                className={`qvizora-panel rounded-2xl p-4 flex flex-col justify-between gap-3 border ${
                  owned ? 'border-[#F5B731]/50' : 'border-[#1F2B4D]'
                }`}
              >
                <div>
                  <div
                    className="font-display font-bold text-sm"
                    style={{ color: owned ? '#F5B731' : badge.accent }}
                  >
                    {badge.title}
                  </div>
                  <p className="text-xs text-[#9AA7C7] mt-1">{badge.description}</p>
                </div>

                {owned ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400">
                    <Check size={14} />
                    {dict.shop.owned}
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={!affordable || busyKey !== null}
                    onClick={() => void handleBuyBadge(badge.id, badge.title)}
                    className="w-full py-2 rounded-xl text-xs font-bold text-[#050814] bg-[#F5B731] hover:bg-[#fbbf24] disabled:opacity-40 disabled:cursor-not-allowed font-mono-nums cursor-pointer"
                  >
                    {dict.shop.buy} · {badge.cost} Q-Coins
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
