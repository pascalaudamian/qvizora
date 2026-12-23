import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, Download, Image as ImageIcon, Share2, X } from 'lucide-react';
import {
  buildFormattedScoreBadge,
  getShareAppUrl,
  renderMatchSummaryCanvas,
  type ShareCardPayload,
} from '../lib/shareCard';
import { SocialShareButtons } from './SocialShareButtons';
import { soundFx } from '../lib/audio';
import { getUiDict } from '../shared/i18n';
import type { AppLanguage } from '../shared/types';

interface ShareSummaryModalProps {
  payload: ShareCardPayload;
  language?: AppLanguage;
  onClose: () => void;
}

export function ShareSummaryModal({ payload, language = 'en', onClose }: ShareSummaryModalProps) {
  const dict = getUiDict(language);
  const isRo = language === 'ro';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [copiedText, setCopiedText] = useState(false);
  const [copiedImage, setCopiedImage] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const badgeText = useMemo(() => buildFormattedScoreBadge(payload), [payload]);
  const shareTitle = useMemo(
    () =>
      `QVIZORA ${payload.didWin ? 'Victory' : `Rank #${payload.player.rank}`} — ${payload.player.score.toLocaleString()} pts (${payload.room.category})`,
    [payload]
  );
  const supportsNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const showNotice = (msg: string, ms = 2600) => {
    setNotice(msg);
    window.setTimeout(() => {
      setNotice((curr) => (curr === msg ? null : curr));
    }, ms);
  };

  useEffect(() => {
    if (canvasRef.current) {
      renderMatchSummaryCanvas(canvasRef.current, payload);
    }
  }, [payload]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleCopyBadge = async () => {
    try {
      await navigator.clipboard.writeText(badgeText);
      soundFx.playClick();
      setCopiedText(true);
      setNotice(
        isRo
          ? 'Rezumatul scorului a fost copiat în clipboard.'
          : 'Formatted score badge copied to clipboard.'
      );
      setTimeout(() => {
        setCopiedText(false);
        setNotice(null);
      }, 2200);
    } catch {
      setNotice(
        isRo
          ? 'Clipboard blocat — selectează și copiază textul de mai jos.'
          : 'Clipboard blocked — select and copy the text box below.'
      );
    }
  };

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `qvizora-match-${payload.room.roomCode.toLowerCase()}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      soundFx.playCorrect(1);
      setDownloaded(true);
      setNotice(isRo ? 'Cardul PNG a fost descărcat.' : 'Match summary PNG downloaded.');
      setTimeout(() => {
        setDownloaded(false);
        setNotice(null);
      }, 2400);
    } catch {
      setNotice(
        isRo
          ? 'Nu s-a putut exporta imaginea în acest browser.'
          : 'Could not export image in this browser.'
      );
    }
  };

  const handleCopyImage = async () => {
    const canvas = canvasRef.current;
    if (!canvas || typeof ClipboardItem === 'undefined' || !navigator.clipboard?.write) {
      setNotice(
        isRo
          ? 'Copierea imaginii nu este disponibilă — folosește Descarcă Imaginea.'
          : 'Image copy unavailable here — use Download PNG Card instead.'
      );
      return;
    }
    try {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/png')
      );
      if (!blob) throw new Error('no blob');
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      soundFx.playCorrect(1);
      setCopiedImage(true);
      setNotice(isRo ? 'Imagine copiată în clipboard.' : 'Graphic copied to clipboard.');
      setTimeout(() => {
        setCopiedImage(false);
        setNotice(null);
      }, 2400);
    } catch {
      setNotice(
        isRo
          ? 'Browserul a blocat copierea imaginii — folosește Descarcă Imaginea.'
          : 'Image copy blocked by browser — use Download PNG Card instead.'
      );
    }
  };

  const handleNativeShare = async () => {
    if (!supportsNativeShare) return;
    soundFx.playClick('primary');
    const url = getShareAppUrl();
    const canvas = canvasRef.current;

    try {
      if (canvas && typeof File !== 'undefined' && typeof navigator.canShare === 'function') {
        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob((b) => resolve(b), 'image/png')
        );
        if (blob) {
          const file = new File(
            [blob],
            `qvizora-match-${payload.room.roomCode.toLowerCase()}.png`,
            { type: 'image/png' }
          );
          if (navigator.canShare({ files: [file] })) {
            await navigator.share({ title: shareTitle, text: badgeText, files: [file] });
            showNotice('Shared match summary card!');
            return;
          }
        }
      }
      await navigator.share({ title: shareTitle, text: badgeText, url });
      showNotice('Shared match summary!');
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      showNotice('Native share unavailable — pick a social network below.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#050814]/85 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={dict.share.title}
    >
      <div
        className="qvizora-panel-elevated rounded-2xl w-full max-w-3xl max-h-[92vh] overflow-y-auto p-5 sm:p-6 space-y-5 border-[#3B82F6]/45 animate-qv-enter"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Share2 size={19} className="text-[#22D3EE]" />
            <h2 className="font-display font-bold text-lg sm:text-xl text-white">
              {dict.share.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={dict.share.close}
            className="h-8 w-8 rounded-lg bg-[#080E20] border border-[#1F2B4D] hover:border-[#3B82F6] text-[#9AA7C7] hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Live 16:9 Canvas Preview */}
        <div className="rounded-xl overflow-hidden border border-[#1F2B4D] bg-[#040713]">
          <canvas
            ref={canvasRef}
            className="w-full h-auto block"
            aria-label={isRo ? 'Grafic rezumat meci' : 'Match summary victory podium graphic'}
          />
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleDownloadPng}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-display font-bold text-xs sm:text-sm text-white qvizora-gradient-btn cursor-pointer"
          >
            {downloaded ? <Check size={16} /> : <Download size={16} />}
            {downloaded ? (isRo ? 'Descărcat!' : 'Downloaded!') : dict.share.downloadImage}
          </button>

          <button
            type="button"
            onClick={() => void handleCopyBadge()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-display font-semibold text-xs sm:text-sm text-[#050814] bg-[#F5B731] hover:bg-[#fbbf24] transition-colors cursor-pointer"
          >
            {copiedText ? <Check size={16} /> : <Copy size={16} />}
            {copiedText ? dict.share.copied : dict.share.copyText}
          </button>

          <button
            type="button"
            onClick={() => void handleCopyImage()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-display font-semibold text-xs sm:text-sm text-white bg-[#101933] border border-[#2F4273] hover:border-[#22D3EE] transition-colors cursor-pointer"
          >
            {copiedImage ? <Check size={15} className="text-emerald-400" /> : <ImageIcon size={15} />}
            {copiedImage ? (isRo ? 'Imagine copiată' : 'Image Copied') : (isRo ? 'Copiază imaginea' : 'Copy Image')}
          </button>
          {supportsNativeShare && (
            <button
              type="button"
              onClick={() => void handleNativeShare()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-display font-semibold text-xs sm:text-sm text-[#22D3EE] bg-[#0B1530] border border-[#22D3EE]/45 hover:border-[#22D3EE] transition-colors cursor-pointer"
            >
              <Share2 size={15} />
              {isRo ? 'Distribuie din dispozitiv' : 'Share App Sheet'}
            </button>
          )}
        </div>

        {/* Social Network Share Buttons */}
        <div className="space-y-2 pt-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#647499]">
              {isRo ? 'Distribuie pe rețele sociale' : 'Share to Social Networks'}
            </span>
            <span className="text-[11px] text-[#647499]">
              {isRo
                ? 'Facebook, LinkedIn și Reddit copiază automat textul'
                : 'Facebook, LinkedIn & Reddit auto-copy your score badge'}
            </span>
          </div>
          <SocialShareButtons
            text={badgeText}
            title={shareTitle}
            onNotice={(msg) => showNotice(msg, 3200)}
          />
        </div>

        {notice && (
          <div className="rounded-xl bg-emerald-500/12 border border-emerald-500/35 px-3.5 py-2 text-xs text-emerald-200">
            {notice}
          </div>
        )}

        {/* Formatted Text Badge Preview */}
        <div className="space-y-1.5">
          <label
            htmlFor="qv-share-badge-text"
            className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#647499]"
          >
            {isRo ? 'Previzualizare text' : 'Formatted Score Badge Preview'}
          </label>
          <textarea
            id="qv-share-badge-text"
            readOnly
            value={badgeText}
            rows={5}
            onFocus={(e) => e.currentTarget.select()}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#070C1B] border border-[#1F2B4D] font-mono-nums text-xs text-[#CBD5E1] leading-relaxed focus:outline-none focus:border-[#3B82F6] resize-none"
          />
        </div>
      </div>
    </div>
  );
}
