import { useState } from 'react';

interface QvizoraLogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'hero';
  showWordmark?: boolean;
  className?: string;
}

const SIZE_MAP = {
  xs: 'h-7 w-7',
  sm: 'h-9 w-9',
  md: 'h-12 w-12',
  lg: 'h-20 w-20',
  hero: 'h-40 w-40 sm:h-48 sm:w-48 md:h-56 md:w-56',
};

const WORDMARK_MAP = {
  xs: 'text-base tracking-[0.14em]',
  sm: 'text-lg tracking-[0.16em]',
  md: 'text-xl tracking-[0.18em]',
  lg: 'text-3xl tracking-[0.2em]',
  hero: 'text-4xl sm:text-5xl md:text-6xl tracking-[0.22em]',
};

export function QvizoraLogo({ size = 'sm', showWordmark = false, className = '' }: QvizoraLogoProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className={`inline-flex items-center gap-2.5 shrink-0 select-none ${className}`}>
      <div className={`relative ${SIZE_MAP[size]} aspect-square overflow-hidden rounded-full shrink-0`}>
        {!imgFailed ? (
          <img
            src="/assets/aistudio/Screenshot_20261222_143428_ChatGPT_2df38a0c.jpg"
            alt="QVIZORA emblem"
            referrerPolicy="no-referrer"
            draggable={false}
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-[50%_49%] scale-[1.09] mix-blend-screen pointer-events-none"
          />
        ) : (
          <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
            <defs>
              <linearGradient id="qvGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#22D3EE" />
                <stop offset="50%" stopColor="#6366F1" />
                <stop offset="100%" stopColor="#D946EF" />
              </linearGradient>
            </defs>
            <circle cx="50" cy="48" r="28" fill="none" stroke="url(#qvGrad)" strokeWidth="12" />
            <path d="M52 56 L76 80" stroke="url(#qvGrad)" strokeWidth="11" strokeLinecap="round" />
            <ellipse
              cx="50"
              cy="52"
              rx="42"
              ry="13"
              fill="none"
              stroke="url(#qvGrad)"
              strokeWidth="4"
              transform="rotate(-18 50 52)"
            />
          </svg>
        )}
      </div>

      {showWordmark && (
        <span
          className={`font-display font-extrabold uppercase whitespace-nowrap text-white ${WORDMARK_MAP[size]}`}
        >
          QVIZ<span className="qvizora-text-gradient">ORA</span>
        </span>
      )}
    </div>
  );
}
