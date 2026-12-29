import { useState } from 'react';
import confetti from 'canvas-confetti';
import { Check, ChevronDown, ChevronUp, Play, Sparkles } from 'lucide-react';
import { PlayerAvatar } from './PlayerAvatar';
import {
  AVATAR_GLOW_OPTIONS,
  VICTORY_EMOTE_OPTIONS,
  getAvatarGlowDef,
  getVictoryEmoteDef,
} from '../shared/constants';
import { soundFx } from '../lib/audio';
import type { AppLanguage, AvatarGlowId, VictoryEmoteId } from '../shared/types';

interface WaitingRoomLoadoutPanelProps {
  username: string;
  avatarId: string;
  avatarColor: string;
  equippedFrame?: string;
  avatarGlow: AvatarGlowId;
  victoryEmote: VictoryEmoteId;
  language?: AppLanguage;
  onChangeGlow: (glowId: AvatarGlowId) => void;
  onChangeVictoryEmote: (emoteId: VictoryEmoteId) => void;
}

export function WaitingRoomLoadoutPanel({
  username,
  avatarId,
  avatarColor,
  equippedFrame,
  avatarGlow,
  victoryEmote,
  language = 'en',
  onChangeGlow,
  onChangeVictoryEmote,
}: WaitingRoomLoadoutPanelProps) {
  const isRo = language === 'ro';
  const [expanded, setExpanded] = useState(true);
  const [previewKey, setPreviewKey] = useState(0);
  const [savedLabel, setSavedLabel] = useState<string | null>(null);

  const activeGlow = getAvatarGlowDef(avatarGlow);
  const activeEmote = getVictoryEmoteDef(victoryEmote);

  const flashSaved = (text: string) => {
    setSavedLabel(text);
    window.setTimeout(() => {
      setSavedLabel((cur) => (cur === text ? null : cur));
    }, 1500);
  };

  const triggerEmotePreview = (emoteId: VictoryEmoteId) => {
    const def = getVictoryEmoteDef(emoteId);
    setPreviewKey((k) => k + 1);
    try {
      void confetti({
        particleCount: 22,
        spread: 52,
        startVelocity: 20,
        scalar: 0.72,
        origin: { x: 0.35, y: 0.62 },
        colors: def.confettiColors,
        disableForReducedMotion: true,
      });
    } catch {
      // confetti optional
    }
  };

  const handleSelectGlow = (glowId: AvatarGlowId) => {
    soundFx.playLobbyClick('select');
    onChangeGlow(glowId);
    flashSaved(isRo ? 'Sincronizat în cameră' : 'Synced to room');
  };

  const handleSelectEmote = (emoteId: VictoryEmoteId) => {
    soundFx.playLobbyClick('select');
    onChangeVictoryEmote(emoteId);
    triggerEmotePreview(emoteId);
    flashSaved(isRo ? 'Emot salvat' : 'Emote saved');
  };

  return (
    <section
      aria-label={isRo ? 'Personalizare pre-meci' : 'Pre-Match Style'}
      className="qvizora-panel rounded-2xl p-5 sm:p-6"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-display font-bold text-base sm:text-lg text-white flex items-center gap-2">
            <Sparkles size={17} className="text-[#22D3EE] shrink-0" />
            <span className="truncate">
              {isRo ? 'Stil Avatar & Emot Victorie' : 'Avatar Glow & Victory Emote'}
            </span>
          </h2>
          <p className="text-xs text-[#9AA7C7] mt-0.5">
            {savedLabel ? (
              <span className="text-emerald-300 font-semibold">{savedLabel}</span>
            ) : isRo ? (
              'Personalizează aspectul înainte de start · vizibil live pentru adversari'
            ) : (
              'Customize before kickoff · visible live to everyone in the room'
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            soundFx.playClick('subtle');
            setExpanded((prev) => !prev);
          }}
          aria-expanded={expanded}
          className="inline-flex items-center gap-1.5 px-3 min-h-[38px] rounded-xl text-xs font-semibold text-[#9AA7C7] hover:text-white bg-[#080E20] border border-[#1F2B4D] hover:border-[#3B82F6] transition-colors shrink-0 whitespace-nowrap cursor-pointer"
        >
          <span>{expanded ? (isRo ? 'Ascunde' : 'Hide') : (isRo ? 'Editează' : 'Customize')}</span>
          {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>
      </div>

      {expanded && (
        <div className="mt-4 pt-4 border-t border-[#1F2B4D] flex flex-col gap-5">
          {/* Live Preview Stage */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 rounded-xl bg-[#070C1B] border border-[#1F2B4D] px-4 py-4">
            <div className="flex items-center gap-4 min-w-0">
              <div className="relative pt-3 pb-1 px-2 shrink-0">
                {previewKey > 0 && (
                  <span
                    key={`preview-emote-${previewKey}`}
                    aria-hidden="true"
                    className="pointer-events-none absolute left-1/2 top-0 text-2xl z-30 animate-qv-emote-burst"
                  >
                    {activeEmote.emoji}
                  </span>
                )}
                <PlayerAvatar
                  username={username}
                  avatarId={avatarId}
                  color={avatarColor}
                  frameId={equippedFrame}
                  glowId={avatarGlow}
                  size="lg"
                />
              </div>
              <div className="min-w-0 text-left">
                <div className="font-display font-bold text-white text-base truncate">
                  {username}
                </div>
                <div className="text-xs text-[#9AA7C7] mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span style={{ color: activeGlow.accentHex }} className="font-semibold">
                    {isRo ? activeGlow.labelRo : activeGlow.labelEn}
                  </span>
                  <span aria-hidden="true" className="text-[#475569]">·</span>
                  <span className="inline-flex items-center gap-1 text-[#E2E8F0]">
                    <span aria-hidden="true">{activeEmote.emoji}</span>
                    <span>{isRo ? activeEmote.labelRo : activeEmote.labelEn}</span>
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                soundFx.playLobbyClick('select');
                triggerEmotePreview(victoryEmote);
              }}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 min-h-[42px] rounded-xl text-xs font-semibold text-white bg-[#101933] border border-[#2F4273] hover:border-[#22D3EE] transition-colors shrink-0 whitespace-nowrap cursor-pointer"
            >
              <Play size={13} fill="currentColor" className="text-[#22D3EE]" />
              <span>{isRo ? 'Testează emot' : 'Preview emote'}</span>
            </button>
          </div>

          {/* Border Glow & Victory Emote Pickers */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Dynamic Border Glows */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#CBD5E1]">
                  {isRo ? 'Strălucire contur avatar' : 'Dynamic border glow'}
                </span>
                <span className="text-xs text-[#647499]">
                  {isRo ? activeGlow.labelRo : activeGlow.labelEn}
                </span>
              </div>
              <div
                role="radiogroup"
                aria-label={isRo ? 'Strălucire contur avatar' : 'Dynamic border glow'}
                className="grid grid-cols-2 gap-2"
              >
                {AVATAR_GLOW_OPTIONS.map((glow) => {
                  const selected = avatarGlow === glow.id;
                  const label = isRo ? glow.labelRo : glow.labelEn;
                  return (
                    <button
                      key={glow.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => handleSelectGlow(glow.id)}
                      className={`group flex items-center justify-between gap-2 px-3 min-h-[44px] rounded-xl border text-left transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE]/70 ${
                        selected
                          ? 'bg-[#101933] border-[#22D3EE]/80 text-white'
                          : 'bg-[#080E20] border-[#1F2B4D] text-[#9AA7C7] hover:border-[#2F4273] hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span
                          aria-hidden="true"
                          className="h-5 w-5 rounded-md shrink-0 border border-white/20"
                          style={{
                            background: glow.swatch,
                            boxShadow:
                              glow.isAnimated && selected
                                ? `0 0 12px ${glow.shadowColor}`
                                : 'none',
                          }}
                        />
                        <span className="text-xs font-semibold truncate">{label}</span>
                      </span>
                      {selected && (
                        <Check size={14} className="text-[#22D3EE] shrink-0" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Victory Emotes */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#CBD5E1]">
                  {isRo ? 'Emot de victorie' : 'Victory emote'}
                </span>
                <span className="text-xs text-[#647499]">
                  {isRo ? 'Redat pe podium' : 'Played on podium'}
                </span>
              </div>
              <div
                role="radiogroup"
                aria-label={isRo ? 'Emot de victorie' : 'Victory emote'}
                className="grid grid-cols-2 gap-2"
              >
                {VICTORY_EMOTE_OPTIONS.map((emote) => {
                  const selected = victoryEmote === emote.id;
                  const label = isRo ? emote.labelRo : emote.labelEn;
                  return (
                    <button
                      key={emote.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => handleSelectEmote(emote.id)}
                      className={`flex items-center justify-between gap-2 px-3 min-h-[44px] rounded-xl border text-left transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B731]/70 ${
                        selected
                          ? 'bg-[#101933] border-[#F5B731]/80 text-white'
                          : 'bg-[#080E20] border-[#1F2B4D] text-[#9AA7C7] hover:border-[#2F4273] hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span className="text-base leading-none shrink-0" aria-hidden="true">
                          {emote.emoji}
                        </span>
                        <span className="text-xs font-semibold truncate">{label}</span>
                      </span>
                      {selected && (
                        <Check size={14} className="text-[#F5B731] shrink-0" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
