import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  Check,
  Crown,
  Lock,
  Palette,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  PREMIUM_ACHIEVEMENTS,
  PREMIUM_PERKS,
  PREMIUM_THEMES,
} from '../shared/competitive';
import type { AppLanguage, PremiumThemeId, UserPublicProfile } from '../shared/types';
import { getUiDict } from '../shared/i18n';
import { soundFx } from '../lib/audio';
import { auth } from '../lib/firebase';

interface StripeStatusResponse {
  configured: boolean;
  webhookConfigured: boolean;
  priceConfigured: boolean;
  note?: string;
}

interface PremiumViewProps {
  profile: UserPublicProfile | null;
  activeTheme: PremiumThemeId;
  language?: AppLanguage;
  onSelectTheme: (themeId: PremiumThemeId) => Promise<void>;
  onOpenProfile: () => void;
}

export const PremiumView: React.FC<PremiumViewProps> = ({
  profile,
  activeTheme,
  language = 'en',
  onSelectTheme,
  onOpenProfile,
}) => {
  const dict = getUiDict(language);
  const isRo = language === 'ro';
  const isPremium = profile?.premiumTier === 'premium';
  const [savingTheme, setSavingTheme] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [stripeStatus, setStripeStatus] = useState<StripeStatusResponse | null>(null);
  const [startingCheckout, setStartingCheckout] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/stripe/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data) setStripeStatus(data as StripeStatusResponse);
      })
      .catch(() => {
        if (active) setStripeStatus(null);
      });
    return () => {
      active = false;
    };
  }, []);

  const billingReady = Boolean(
    stripeStatus?.configured && stripeStatus?.webhookConfigured && stripeStatus?.priceConfigured
  );

  const handleCheckout = async () => {
    if (!billingReady || isPremium) return;
    soundFx.playClick('select');
    setStartingCheckout(true);
    setMessage(null);
    try {
      const user = auth.currentUser;
      if (!user) {
        setMessage('Please sign in with Google before starting a subscription.');
        return;
      }
      const token = await user.getIdToken();
      const res = await fetch('/api/stripe/create-checkout-session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({}),
      });
      const payload = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !payload.url || !payload.url.startsWith('https://checkout.stripe.com/')) {
        setMessage(payload.error || 'Checkout is currently unavailable.');
        return;
      }
      window.location.assign(payload.url);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Unable to start checkout.');
    } finally {
      setStartingCheckout(false);
    }
  };

  const handleEquip = async (themeId: PremiumThemeId, requiresPremium: boolean) => {
    if (requiresPremium && !isPremium) {
      soundFx.playClick('subtle');
      setMessage('This theme requires QVIZORA Premium (or an admin preview grant).');
      return;
    }
    soundFx.playClick('select');
    setSavingTheme(themeId);
    setMessage(null);
    try {
      await onSelectTheme(themeId);
      setMessage('Arena theme applied!');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Could not update theme.');
    } finally {
      setSavingTheme(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-16">
      {/* Hero */}
      <section className="glass-panel-strong relative overflow-hidden rounded-3xl p-6 sm:p-8 border border-amber-400/25">
        <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-amber-500/20 blur-3xl" />
        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 border border-amber-400/40 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-amber-300">
              <Crown size={12} /> {dict.premium.title}
            </span>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
              {isRo ? 'Cosmetice de Prestigiu și Statistici' : 'Prestige Cosmetics & Deep Analytics'}
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              {dict.premium.subtitle}
            </p>
            <div className="inline-flex items-center gap-2 rounded-xl bg-emerald-500/10 border border-emerald-400/30 px-3.5 py-2 text-xs text-emerald-200 font-semibold">
              <ShieldCheck size={14} /> {dict.premium.fairPlayNote}
            </div>
          </div>

          <div className="rounded-2xl bg-[#070B19]/85 border border-white/10 p-5 min-w-[280px] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                {isRo ? 'Status Abonament' : 'Membership Status'}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                  isPremium
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-400/40'
                    : 'bg-white/10 text-slate-300'
                }`}
              >
                {isPremium ? dict.premium.activeBadge : dict.premium.freeBadge}
              </span>
            </div>
            <div className="font-display text-2xl font-black text-white">
              $4.99 <span className="text-xs font-normal text-slate-400">/ {isRo ? 'lună' : 'month'} {billingReady ? '' : isRo ? '(planificat)' : '(planned)'}</span>
            </div>
            <div className="flex flex-wrap gap-1.5 text-[10px] font-bold uppercase tracking-wider">
              <span className={`rounded-md px-2 py-0.5 border ${stripeStatus?.configured ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30' : 'bg-white/5 text-slate-400 border-white/10'}`}>
                API: {stripeStatus?.configured ? 'Ready' : isRo ? 'Necesar' : 'Setup Req'}
              </span>
              <span className={`rounded-md px-2 py-0.5 border ${stripeStatus?.webhookConfigured ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30' : 'bg-white/5 text-slate-400 border-white/10'}`}>
                Webhook: {stripeStatus?.webhookConfigured ? 'Ready' : isRo ? 'Necesar' : 'Setup Req'}
              </span>
              <span className={`rounded-md px-2 py-0.5 border ${stripeStatus?.priceConfigured ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30' : 'bg-white/5 text-slate-400 border-white/10'}`}>
                {isRo ? 'Preț' : 'Price'}: {stripeStatus?.priceConfigured ? 'Ready' : isRo ? 'Necesar' : 'Setup Req'}
              </span>
            </div>
            {!isPremium && (
              <button
                type="button"
                disabled={!billingReady || startingCheckout}
                onClick={handleCheckout}
                className={`w-full rounded-xl py-2.5 text-xs font-bold transition ${
                  billingReady
                    ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer'
                    : 'bg-white/5 text-slate-400 border border-white/10 cursor-not-allowed'
                }`}
              >
                {startingCheckout
                  ? isRo ? 'Se deschide plata...' : 'Opening checkout...'
                  : billingReady
                  ? isRo ? 'Abonează-te cu Stripe' : 'Subscribe with Stripe'
                  : dict.premium.setupPending}
              </button>
            )}
            <div className="rounded-xl bg-amber-500/10 border border-amber-400/30 p-3 text-[11px] text-amber-200 leading-snug">
              {billingReady
                ? isRo
                  ? 'Plata Stripe este conectată. Actualizările se aplică automat prin webhook verificat.'
                  : 'Stripe checkout is connected. Subscription updates apply via verified webhook events.'
                : isRo
                ? 'Plata Stripe live necesită configurarea STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET și STRIPE_PRICE_ID_MONTHLY pe server.'
                : 'Live Stripe checkout requires configuring STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, and STRIPE_PRICE_ID_MONTHLY on the server. Administrators can grant Preview Premium from the Admin Panel.'}
            </div>
          </div>
        </div>
      </section>

      {/* Perks Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {PREMIUM_PERKS.map((perk) => (
          <div
            key={perk.title}
            className="glass-panel rounded-2xl p-5 border border-white/10 space-y-2"
          >
            <div className="h-9 w-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-amber-300">
              {perk.title.includes('Theme') ? (
                <Palette size={17} />
              ) : perk.title.includes('Analytics') ? (
                <BarChart3 size={17} />
              ) : perk.title.includes('Fair-Play') ? (
                <ShieldCheck size={17} className="text-emerald-300" />
              ) : (
                <Sparkles size={17} className="text-fuchsia-300" />
              )}
            </div>
            <h3 className="font-display text-sm font-bold text-white">{perk.title}</h3>
            <p className="text-xs text-slate-400 leading-relaxed">{perk.detail}</p>
          </div>
        ))}
      </div>

      {/* Exclusive Themes Switcher */}
      <section className="glass-panel rounded-3xl p-6 space-y-4 border border-white/10">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h2 className="font-display text-xl font-bold text-white flex items-center gap-2">
              <Palette size={18} className="text-cyan-400" /> {dict.premium.themesTitle}
            </h2>
            <p className="text-xs text-slate-400">
              {isRo
                ? 'Personalizează culorile interfeței în lobby, coada clasată și profil.'
                : 'Personalize your QVIZORA interface colors across lobby, ranked queue, and profile.'}
            </p>
          </div>
          {message && (
            <span className="text-xs font-semibold text-amber-300">{message}</span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {PREMIUM_THEMES.map((theme) => {
            const locked = theme.isPremium && !isPremium;
            const equipped = activeTheme === theme.id;
            return (
              <div
                key={theme.id}
                className={`rounded-2xl overflow-hidden border transition flex flex-col ${
                  equipped
                    ? 'border-cyan-400 shadow-lg shadow-cyan-500/15'
                    : 'border-white/10 bg-white/[0.03]'
                }`}
              >
                <div
                  className="h-20 relative"
                  style={{ background: theme.previewGradient }}
                >
                  {theme.isPremium && (
                    <span className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-full bg-black/60 backdrop-blur px-2 py-0.5 text-[10px] font-bold text-amber-300 border border-amber-400/40">
                      <Crown size={10} /> PRO
                    </span>
                  )}
                </div>
                <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="font-display text-sm font-bold text-white">
                      {theme.name}
                    </div>
                    <p className="text-[11px] text-slate-400 leading-snug mt-0.5">
                      {theme.description}
                    </p>
                  </div>
                  <button
                    disabled={savingTheme === theme.id}
                    onClick={() => handleEquip(theme.id, theme.isPremium)}
                    className={`mt-2 w-full rounded-xl py-2 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition ${
                      equipped
                        ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40'
                        : locked
                        ? 'bg-white/5 text-slate-400 border border-white/10'
                        : 'bg-white/10 hover:bg-white/15 text-white border border-white/15'
                    }`}
                  >
                    {equipped ? (
                      <>
                        <Check size={13} /> {dict.premium.selectedTheme}
                      </>
                    ) : locked ? (
                      <>
                        <Lock size={12} /> {isRo ? 'Doar Premium' : 'Premium Only'}
                      </>
                    ) : savingTheme === theme.id ? (
                      isRo ? 'Se aplică...' : 'Applying...'
                    ) : (
                      dict.premium.useTheme
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Premium Achievements */}
      <section className="glass-panel rounded-3xl p-6 space-y-4 border border-white/10">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              {isRo ? 'Realizări de Prestigiu Premium' : 'Premium Prestige Achievements'}
            </h2>
            <p className="text-xs text-slate-400">
              {isRo
                ? 'Etape cosmetice care reflectă stilul și personalizarea profilului tău.'
                : 'Cosmetic milestones showcasing your mastery and customization style.'}
            </p>
          </div>
          <button
            onClick={() => {
              soundFx.playClick('subtle');
              onOpenProfile();
            }}
            className="inline-flex items-center min-h-[34px] px-2 py-1.5 text-xs font-semibold text-cyan-300 hover:text-cyan-200 underline underline-offset-4 cursor-pointer shrink-0"
          >
            {isRo ? 'Statisticile mele →' : 'Open My Stats →'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {PREMIUM_ACHIEVEMENTS.map((ach) => {
            const unlocked =
              (ach.id === 'prem-patron' && isPremium) ||
              (ach.id === 'prem-analyst' && (profile?.gamesPlayed || 0) >= 25) ||
              (ach.id === 'prem-customizer' &&
                activeTheme !== 'default' &&
                Boolean(profile?.equippedFrame && profile.equippedFrame !== 'none')) ||
              (ach.id === 'prem-polyglot' && profile?.preferredLanguage === 'ro');
            return (
              <div
                key={ach.id}
                className={`rounded-2xl p-4 border space-y-1.5 ${
                  unlocked
                    ? 'bg-white/10 border-amber-400/40'
                    : 'bg-white/[0.02] border-white/10 opacity-75'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className="font-display text-sm font-bold"
                    style={{ color: unlocked ? ach.accent : '#94A3B8' }}
                  >
                    {ach.title}
                  </span>
                  {unlocked ? (
                    <Check size={14} className="text-emerald-300" />
                  ) : (
                    <Lock size={12} className="text-slate-500" />
                  )}
                </div>
                <p className="text-[11px] text-slate-400 leading-snug">
                  {ach.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
