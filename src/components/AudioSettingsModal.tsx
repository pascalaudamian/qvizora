import { useEffect, useId, useState } from 'react';
import {
  Bell,
  Clock,
  MousePointerClick,
  RotateCcw,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { soundFx, type AudioSettings } from '../lib/audio';
import { getUiDict } from '../shared/i18n';
import type { AppLanguage } from '../shared/types';

interface AudioSettingsModalProps {
  open: boolean;
  muted: boolean;
  language?: AppLanguage;
  onToggleMute: () => void;
  onClose: () => void;
}

interface ChannelRowProps {
  icon: typeof MousePointerClick;
  label: string;
  description: string;
  checked: boolean;
  muted: boolean;
  onToggle: () => void;
}

function ChannelRow({
  icon: Icon,
  label,
  description,
  checked,
  muted,
  onToggle,
}: ChannelRowProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onToggle}
      className={`w-full min-h-[52px] flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
        checked && !muted
          ? 'bg-[#0E1833] border-[#2B3E70] hover:border-[#22D3EE]/60'
          : 'bg-[#070C1C] border-[#1A2542] hover:border-[#2B3E70]'
      }`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <span
          className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
            checked && !muted
              ? 'bg-[#162752] text-[#22D3EE]'
              : 'bg-[#0E162B] text-[#647499]'
          }`}
        >
          <Icon size={15} />
        </span>
        <div className="min-w-0">
          <div
            className={`text-xs sm:text-sm font-semibold truncate ${
              checked && !muted ? 'text-white' : 'text-[#9AA7C7]'
            }`}
          >
            {label}
          </div>
          <div className="text-[11px] text-[#647499] truncate">{description}</div>
        </div>
      </div>

      <span
        aria-hidden="true"
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors ${
          checked
            ? muted
              ? 'bg-emerald-500/35 border-emerald-400/35'
              : 'bg-emerald-500 border-emerald-400'
            : 'bg-[#131D38] border-[#26355F]'
        }`}
      >
        <span
          className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-5.5' : 'translate-x-1'
          }`}
        />
      </span>
    </button>
  );
}

export function AudioSettingsModal({
  open,
  muted,
  language = 'en',
  onToggleMute,
  onClose,
}: AudioSettingsModalProps) {
  const dict = getUiDict(language);
  const titleId = useId();
  const [settings, setSettings] = useState<AudioSettings>(() => soundFx.getSettings());

  useEffect(() => {
    if (!open) return;
    setSettings(soundFx.getSettings());
    const unsubscribe = soundFx.subscribe(() => {
      setSettings(soundFx.getSettings());
    });
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      unsubscribe();
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [open, onClose]);

  if (!open) return null;

  const volumePct = Math.round(settings.volume * 100);
  const isSilent = muted || volumePct === 0;

  const handleVolumeChange = (nextPct: number) => {
    const nextVolume = Math.max(0, Math.min(1, nextPct / 100));
    setSettings(soundFx.updateSettings({ volume: nextVolume }));
  };

  const handleToggleChannel = (
    key: 'uiClicks' | 'timerTicks' | 'matchFeedback',
  ) => {
    const nextVal = !settings[key];
    setSettings(soundFx.updateSettings({ [key]: nextVal }));
    if (nextVal && !muted && settings.volume > 0) {
      if (key === 'timerTicks') {
        soundFx.previewTick();
      } else {
        soundFx.playClick('select');
      }
    }
  };

  const handleReset = () => {
    const defaults = soundFx.resetSettings();
    setSettings(defaults);
    if (muted) {
      onToggleMute();
    } else {
      soundFx.previewChime();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#030612]/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl border border-[#24345E] bg-[#0A1124] shadow-[0_24px_64px_-12px_rgba(0,0,0,0.85)] animate-qv-pop overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-4 border-b border-[#1A2542]">
          <div className="flex items-center gap-3 min-w-0">
            <span className="h-9 w-9 rounded-xl bg-[#122044] border border-[#263C73] text-[#22D3EE] flex items-center justify-center shrink-0">
              <SlidersHorizontal size={17} />
            </span>
            <div className="min-w-0">
              <h2
                id={titleId}
                className="font-display font-bold text-base text-white truncate"
              >
                {dict.audio.title}
              </h2>
              <p className="text-[11px] text-[#9AA7C7] leading-snug">
                {dict.audio.subtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              soundFx.playClick('subtle');
              onClose();
            }}
            aria-label={dict.common.close}
            className="h-8 w-8 rounded-lg bg-[#0D1630] border border-[#1F2B4D] hover:border-[#3B82F6] text-[#9AA7C7] hover:text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>

        <div className="px-5 py-4 space-y-4">
          {/* Master Sound Toggle + Volume */}
          <div className="rounded-xl bg-[#070C1C] border border-[#1A2542] p-3.5 space-y-3.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                {muted ? (
                  <VolumeX size={17} className="text-rose-400 shrink-0" />
                ) : (
                  <Volume2 size={17} className="text-emerald-400 shrink-0" />
                )}
                <span className="text-sm font-semibold text-white truncate">
                  {dict.audio.masterSound}
                </span>
              </div>
              <button
                type="button"
                onClick={onToggleMute}
                aria-pressed={!muted}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer shrink-0 ${
                  muted
                    ? 'bg-rose-500/15 border-rose-400/40 text-rose-200 hover:bg-rose-500/25'
                    : 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200 hover:bg-emerald-500/25'
                }`}
              >
                {muted ? dict.audio.soundMuted : dict.audio.soundOn}
              </button>
            </div>

            <div className={muted ? 'opacity-50 transition-opacity' : 'transition-opacity'}>
              <div className="flex items-center justify-between text-xs mb-2">
                <label
                  htmlFor="qv-audio-master-volume"
                  className="font-medium text-[#9AA7C7]"
                >
                  {dict.audio.masterVolume}
                </label>
                <span className="font-mono-nums font-bold text-white">
                  {volumePct}%
                </span>
              </div>
              <input
                id="qv-audio-master-volume"
                type="range"
                min={0}
                max={100}
                step={2}
                value={volumePct}
                onChange={(e) => handleVolumeChange(Number(e.target.value))}
                aria-label={dict.audio.masterVolume}
                className="w-full h-2 rounded-lg appearance-none bg-[#172344] accent-[#22D3EE] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE]/60"
              />
            </div>
          </div>

          {/* Individual Channels */}
          <div className="space-y-2">
            <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#647499] px-0.5">
              {dict.audio.channelsLabel}
            </div>
            <ChannelRow
              icon={MousePointerClick}
              label={dict.audio.uiClicks}
              description={dict.audio.uiClicksDesc}
              checked={settings.uiClicks}
              muted={isSilent}
              onToggle={() => handleToggleChannel('uiClicks')}
            />
            <ChannelRow
              icon={Clock}
              label={dict.audio.timerTicks}
              description={dict.audio.timerTicksDesc}
              checked={settings.timerTicks}
              muted={isSilent}
              onToggle={() => handleToggleChannel('timerTicks')}
            />
            <ChannelRow
              icon={Bell}
              label={dict.audio.matchFeedback}
              description={dict.audio.matchFeedbackDesc}
              checked={settings.matchFeedback}
              muted={isSilent}
              onToggle={() => handleToggleChannel('matchFeedback')}
            />
          </div>

          {/* Live Preview Controls */}
          <div className="space-y-2">
            <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#647499] px-0.5">
              {dict.audio.previewLabel}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={isSilent}
                onClick={() => soundFx.previewChime()}
                className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#233259] bg-[#0D1630] hover:border-[#22D3EE]/70 text-xs font-semibold text-white transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Bell size={13} className="text-[#22D3EE]" />
                {dict.audio.testChime}
              </button>
              <button
                type="button"
                disabled={isSilent}
                onClick={() => soundFx.previewTick()}
                className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#233259] bg-[#0D1630] hover:border-[#22D3EE]/70 text-xs font-semibold text-white transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Clock size={13} className="text-[#F5B731]" />
                {dict.audio.testTick}
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-t border-[#1A2542] bg-[#070C1C]/75">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9AA7C7] hover:text-white transition-colors cursor-pointer"
          >
            <RotateCcw size={13} />
            {dict.audio.resetDefaults}
          </button>
          <div className="flex items-center gap-3">
            <span className="hidden sm:inline text-[10px] text-[#647499]">
              {dict.audio.savedLocally}
            </span>
            <button
              type="button"
              onClick={() => {
                soundFx.playClick('default');
                onClose();
              }}
              className="px-4 py-2 rounded-xl text-xs font-display font-semibold text-white qvizora-gradient-btn cursor-pointer"
            >
              {dict.audio.close}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
