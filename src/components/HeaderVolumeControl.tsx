import { useEffect, useState } from 'react';
import { Volume1, Volume2, VolumeX } from 'lucide-react';
import { soundFx } from '../lib/audio';
import { getUiDict } from '../shared/i18n';
import type { AppLanguage } from '../shared/types';

interface HeaderVolumeControlProps {
  muted: boolean;
  language: AppLanguage;
  onToggleMute: () => void;
  /** 'inline' renders the compact header pill; 'menu' renders a full-width dropdown row. */
  variant?: 'inline' | 'menu';
  className?: string;
}

export function HeaderVolumeControl({
  muted,
  language,
  onToggleMute,
  variant = 'inline',
  className = '',
}: HeaderVolumeControlProps) {
  const dict = getUiDict(language);
  const [volume, setVolume] = useState<number>(() => soundFx.getSettings().volume);

  useEffect(() => {
    setVolume(soundFx.getSettings().volume);
    return soundFx.subscribe(() => {
      setVolume(soundFx.getSettings().volume);
    });
  }, []);

  const volumePct = Math.round(volume * 100);
  const isSilent = muted || volumePct === 0;
  const Icon = isSilent ? VolumeX : volumePct < 50 ? Volume1 : Volume2;

  const handleSliderChange = (nextPct: number) => {
    const nextVolume = Math.max(0, Math.min(1, nextPct / 100));
    soundFx.updateSettings({ volume: nextVolume });
    setVolume(nextVolume);
    if (nextVolume > 0 && muted) {
      soundFx.setMuted(false);
    } else if (nextVolume === 0 && !muted) {
      soundFx.setMuted(true);
    }
  };

  if (variant === 'menu') {
    return (
      <div className={`space-y-1.5 ${className}`}>
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={isSilent ? dict.nav.unmute : dict.nav.mute}
            className="inline-flex items-center gap-1.5 text-xs text-[#9AA7C7] hover:text-white transition-colors cursor-pointer"
          >
            <Icon size={14} className={isSilent ? 'text-rose-400' : 'text-[#22D3EE]'} />
            <span>{dict.audio.masterVolume}</span>
          </button>
          <span className="font-mono-nums text-[11px] font-bold text-white">
            {isSilent ? '0%' : `${volumePct}%`}
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          step={2}
          value={isSilent ? 0 : volumePct}
          onChange={(e) => handleSliderChange(Number(e.target.value))}
          aria-label={dict.audio.masterVolume}
          className="w-full h-2 rounded-lg appearance-none bg-[#172344] accent-[#22D3EE] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE]/60"
        />
      </div>
    );
  }

  return (
    <div
      className={`h-9 items-center gap-2 px-2.5 rounded-xl bg-[#0B1124] border border-[#1F2B4D] hover:border-[#2F4273] transition-colors shrink-0 ${className}`}
      title={`${dict.audio.masterVolume}: ${isSilent ? '0%' : `${volumePct}%`}`}
    >
      <button
        type="button"
        onClick={onToggleMute}
        aria-label={isSilent ? dict.nav.unmute : dict.nav.mute}
        title={isSilent ? dict.nav.unmute : dict.nav.mute}
        className={`flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
          isSilent ? 'text-rose-400 hover:text-rose-300' : 'text-[#9AA7C7] hover:text-white'
        }`}
      >
        <Icon size={15} />
      </button>
      <input
        type="range"
        min={0}
        max={100}
        step={2}
        value={isSilent ? 0 : volumePct}
        onChange={(e) => handleSliderChange(Number(e.target.value))}
        aria-label={dict.audio.masterVolume}
        className="w-16 lg:w-20 h-1.5 rounded-lg appearance-none bg-[#172344] accent-[#22D3EE] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE]/60"
      />
      <span className="hidden xl:inline-block w-8 text-right font-mono-nums text-[10px] font-bold text-[#9AA7C7] select-none">
        {isSilent ? '0%' : `${volumePct}%`}
      </span>
    </div>
  );
}
