import { useMemo } from 'react';
import {
  buildSocialShareLinks,
  type SocialNetworkId,
} from '../lib/shareCard';
import { soundFx } from '../lib/audio';

interface SocialShareButtonsProps {
  text: string;
  title?: string;
  compact?: boolean;
  onNotice?: (message: string) => void;
}

function SocialIcon({ id }: { id: SocialNetworkId }) {
  switch (id) {
    case 'x':
      return (
        <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      );
    case 'whatsapp':
      return (
        <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
          <path d="M12.04 2a9.94 9.94 0 0 0-8.49 15.13L2 22l5.02-1.48A9.95 9.95 0 1 0 12.04 2Zm5.82 14.07c-.24.67-1.4 1.28-1.93 1.36-.5.08-1.12.11-1.81-.11-.42-.13-.95-.31-1.64-.6-2.88-1.24-4.76-4.14-4.9-4.33-.14-.19-1.17-1.56-1.17-2.98 0-1.42.74-2.12 1-2.41.26-.29.57-.36.76-.36h.55c.18 0 .42-.07.65.49.24.57.82 2 .89 2.15.07.14.12.31.02.5-.1.19-.14.31-.29.48-.14.17-.3.38-.43.51-.14.14-.29.3-.12.58.17.29.74 1.22 1.59 1.98 1.09.97 2.01 1.27 2.3 1.42.29.14.45.12.62-.07.17-.19.72-.84.91-1.12.19-.29.38-.24.64-.14.26.1 1.67.79 1.96.93.29.14.48.21.55.33.07.12.07.69-.17 1.36Z" />
        </svg>
      );
    case 'telegram':
      return (
        <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
          <path d="M21.94 4.61a1.5 1.5 0 0 0-2.06-1.08L2.9 10.1a1.2 1.2 0 0 0 .06 2.26l4.4 1.46 1.7 5.26a1.1 1.1 0 0 0 1.88.4l2.48-2.47 4.72 3.47a1.3 1.3 0 0 0 2.05-.8l2.75-14.43a1.5 1.5 0 0 0-1-.64ZM9.36 16.57l-.95-2.96 8.3-5.22-6.56 6.27-.79 1.91Z" />
        </svg>
      );
    case 'facebook':
      return (
        <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
          <path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.87.24-1.46 1.5-1.46h1.6V4.95C16.32 4.9 15.37 4.82 14.26 4.82c-2.31 0-3.9 1.41-3.9 4v2.18H7.7v3h2.66v8h3.14Z" />
        </svg>
      );
    case 'linkedin':
      return (
        <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
          <path d="M6.94 8.5H3.56V19h3.38V8.5ZM5.25 3.5a1.96 1.96 0 1 0 0 3.92 1.96 1.96 0 0 0 0-3.92ZM20.44 13.02c0-3.22-1.72-4.72-4.01-4.72-1.85 0-2.68 1.02-3.14 1.73V8.5H9.92c.04.96 0 10.5 0 10.5h3.37v-5.86c0-.31.02-.63.12-.85.25-.63.82-1.28 1.78-1.28 1.26 0 1.76.96 1.76 2.37V19h3.37l.12-5.98Z" />
        </svg>
      );
    case 'reddit':
      return (
        <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
          <path d="M14.5 15.4a3.2 3.2 0 0 1-5 0 .6.6 0 1 0-.9.8 4.4 4.4 0 0 0 6.8 0 .6.6 0 1 0-.9-.8ZM9 12.2a1.2 1.2 0 1 0 0-2.4 1.2 1.2 0 0 0 0 2.4Zm6 0a1.2 1.2 0 1 0 0-2.4 1.2 1.2 0 0 0 0 2.4ZM21.5 11.4a2.2 2.2 0 0 0-3.7-1.6 10.2 10.2 0 0 0-5.1-1.6l.9-4.1 2.9.6a1.5 1.5 0 1 0 .2-1.1l-3.4-.7a.6.6 0 0 0-.7.5l-1 4.8a10.4 10.4 0 0 0-5.2 1.6 2.2 2.2 0 1 0-2.4 3.6c-.04.26-.06.52-.06.8 0 3.7 4 6.7 8.9 6.7s8.9-3 8.9-6.7c0-.27-.02-.53-.06-.78a2.2 2.2 0 0 0 1.82-2.02Z" />
        </svg>
      );
  }
}

export function SocialShareButtons({
  text,
  title,
  compact = false,
  onNotice,
}: SocialShareButtonsProps) {
  const links = useMemo(
    () => buildSocialShareLinks({ text, title }),
    [text, title]
  );

  const handleLinkClick = (label: string, copiesTextFirst?: boolean) => {
    soundFx.playClick('select');
    if (copiesTextFirst && navigator.clipboard?.writeText) {
      void navigator.clipboard
        .writeText(text)
        .then(() => {
          onNotice?.(`Score badge copied — paste it into your ${label} post!`);
        })
        .catch(() => {
          // link still opens cleanly even if clipboard is blocked
        });
    }
  };

  if (compact) {
    return (
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Share to social networks">
        {links.map((link) => (
          <a
            key={link.id}
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => handleLinkClick(link.label, link.copiesTextFirst)}
            title={`Share on ${link.label}`}
            aria-label={`Share on ${link.label}`}
            className="h-9 w-9 rounded-xl bg-[#0B1124] border border-[#1F2B4D] hover:border-[#3B82F6] flex items-center justify-center transition-colors"
            style={{ color: link.accent }}
          >
            <SocialIcon id={link.id} />
          </a>
        ))}
      </div>
    );
  }

  return (
    <div
      className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2"
      role="group"
      aria-label="Share to social networks"
    >
      {links.map((link) => (
        <a
          key={link.id}
          href={link.href}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => handleLinkClick(link.label, link.copiesTextFirst)}
          aria-label={`Share on ${link.label}`}
          className="inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-[#080E20] border border-[#1F2B4D] hover:border-[#3B82F6] hover:bg-[#101933] text-xs font-semibold text-white transition-colors"
        >
          <span style={{ color: link.accent }}>
            <SocialIcon id={link.id} />
          </span>
          <span>{link.label}</span>
        </a>
      ))}
    </div>
  );
}
