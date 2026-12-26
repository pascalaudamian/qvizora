import { useState } from 'react';
import { ArrowRight, LogIn, Play, Trophy, Users } from 'lucide-react';
import { QvizoraLogo } from './QvizoraLogo';
import { getUiDict } from '../shared/i18n';
import type { AppLanguage } from '../shared/types';

interface TitleScreenProps {
  onQuickSolo: () => void;
  onCreateRoom: () => void;
  onJoinCode: (code: string) => void;
  onOpenHub: () => void;
  onSignIn: () => void;
  isSignedIn: boolean;
  displayName?: string;
  language?: AppLanguage;
  onLanguageChange?: (lang: AppLanguage) => void;
}

export function TitleScreen({
  onQuickSolo,
  onCreateRoom,
  onJoinCode,
  onOpenHub,
  onSignIn,
  isSignedIn,
  displayName,
  language = 'en',
  onLanguageChange,
}: TitleScreenProps) {
  const [code, setCode] = useState('');
  const dict = getUiDict(language);

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = code.trim().toUpperCase();
    if (clean.length >= 4) {
      onJoinCode(clean);
    }
  };

  return (
    <div className="min-h-screen w-full arena-backdrop relative overflow-hidden flex flex-col">
      {/* Subtle atmospheric light ring */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[780px] h-[780px] rounded-full border border-blue-500/10" />
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[560px] h-[560px] rounded-full border border-purple-500/15 animate-qv-orbit" />
      </div>

      {/* Minimal top utility line */}
      <div className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 py-5 flex items-center justify-between gap-3">
        <QvizoraLogo size="sm" showWordmark />
        <div className="flex items-center gap-2.5 sm:gap-3.5">
          {onLanguageChange && (
            <div className="flex items-center rounded-lg bg-[#0B1124] border border-[#1F2B4D] p-0.5">
              {(['en', 'ro'] as AppLanguage[]).map((lng) => (
                <button
                  key={lng}
                  type="button"
                  onClick={() => onLanguageChange(lng)}
                  className={`px-2.5 py-1.5 min-h-[32px] min-w-[34px] rounded-md text-[11px] font-bold uppercase cursor-pointer transition ${
                    language === lng ? 'bg-blue-500 text-white' : 'text-[#9AA7C7] hover:text-white'
                  }`}
                >
                  {lng}
                </button>
              ))}
            </div>
          )}
          <button
            type="button"
            onClick={onOpenHub}
            className="hidden sm:inline text-sm font-medium text-[#9AA7C7] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {dict.title.enterLobby}
          </button>
          {isSignedIn ? (
            <button
              type="button"
              onClick={onOpenHub}
              className="px-3.5 py-2 rounded-xl text-sm font-semibold text-white bg-[#101933] border border-[#263761] hover:border-[#3B82F6] transition-colors whitespace-nowrap shrink-0 cursor-pointer max-w-[130px] truncate"
            >
              {displayName || dict.nav.profile}
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl text-sm font-semibold text-white bg-[#101933] border border-[#263761] hover:border-[#3B82F6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogIn size={15} />
              {dict.nav.signIn}
            </button>
          )}
        </div>
      </div>

      {/* Main full-viewport hero centerpiece */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-5 sm:px-6 py-8 text-center max-w-4xl mx-auto">
        <div className="animate-qv-float mb-4 relative flex items-center justify-center">
          <div className="absolute inset-0 blur-3xl opacity-40 rounded-full bg-gradient-to-tr from-[#22D3EE] via-[#6366F1] to-[#D946EF]" />
          <QvizoraLogo size="hero" />
        </div>

        <h1 className="font-display font-extrabold text-5xl sm:text-6xl md:text-7xl tracking-[0.14em] text-white mb-3 text-balance">
          QVIZ<span className="qvizora-text-gradient">ORA</span>
        </h1>

        <p className="font-display font-semibold tracking-[0.16em] text-xs sm:text-sm text-[#F5B731] uppercase mb-5">
          {dict.title.headlineA} {dict.title.headlineB}
        </p>

        <p className="max-w-xl text-base sm:text-lg text-[#9AA7C7] leading-relaxed mb-8">
          {dict.title.subtitle}
        </p>

        {/* Primary CTA Cluster */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 w-full max-w-xl mb-6">
          <button
            type="button"
            onClick={onQuickSolo}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-xl font-display font-bold text-base text-white qvizora-gradient-btn transition-transform active:scale-[0.98] whitespace-nowrap cursor-pointer"
          >
            <Play size={18} fill="currentColor" />
            {dict.common.play}
          </button>
          <button
            type="button"
            onClick={onCreateRoom}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-display font-semibold text-base text-white bg-[#101933] border border-[#2F4273] hover:border-[#3B82F6] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Users size={18} />
            {dict.lobby.createRoom}
          </button>
          <button
            type="button"
            onClick={onOpenHub}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl font-display font-semibold text-base text-[#F5B731] bg-[#0B1124] border border-[#F5B731]/30 hover:border-[#F5B731]/70 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Trophy size={18} />
            {dict.nav.leaderboard}
          </button>
        </div>

        {/* Direct Invite Code Join */}
        <form
          onSubmit={handleJoinSubmit}
          className="flex items-center gap-2 w-full max-w-sm bg-[#0B1124]/90 border border-[#1F2B4D] focus-within:border-[#3B82F6] rounded-xl p-1.5 mb-8 transition-colors"
        >
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))}
            placeholder={dict.lobby.roomCodePlaceholder}
            aria-label={dict.waiting.roomCode}
            className="flex-1 bg-transparent px-3 py-2 text-sm font-mono-nums tracking-[0.2em] text-white placeholder:text-[#647499] focus:outline-none uppercase"
          />
          <button
            type="submit"
            disabled={code.trim().length < 4}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#3B82F6] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap cursor-pointer"
          >
            {dict.common.join}
            <ArrowRight size={15} />
          </button>
        </form>

        {/* Quiet single-line unboxed facts & control hint */}
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-[#647499]">
          <span>{language === 'ro' ? '12 Categorii' : '12 Categories'}</span>
          <span aria-hidden="true">·</span>
          <span>{language === 'ro' ? '5 / 10 / 15 Întrebări' : '5 / 10 / 15 Rounds'}</span>
          <span aria-hidden="true">·</span>
          <span>{language === 'ro' ? '2–8 Jucători Live' : '2–8 Players Live'}</span>
          <span aria-hidden="true">·</span>
          <span>{language === 'ro' ? 'Tastele 1–4 · M Sunet' : 'Keys 1–4 · M Mute'}</span>
        </div>
      </main>
    </div>
  );
}
