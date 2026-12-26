import { useEffect, useRef, useState } from 'react';

interface RollingNumberProps {
  /** Authoritative target numeric value. */
  value: number;
  /** Animation duration in milliseconds. Defaults to 650ms. */
  duration?: number;
  /** Optional delay in milliseconds before rolling starts. */
  delayMs?: number;
  /** When true, rolls up from 0 on initial mount (ideal for podium reveals). */
  startFromZero?: boolean;
  /** Optional string prepended to the formatted number (e.g. "+"). */
  prefix?: string;
  /** Optional string appended to the formatted number (e.g. " pts"). */
  suffix?: string;
  /** Optional className applied to the numeric wrapper. */
  className?: string;
  /** Subtle scale pulse when the number increases. */
  highlightOnIncrease?: boolean;
  /** Optional formatter override; defaults to locale integer formatting. */
  formatValue?: (val: number) => string;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function RollingNumber({
  value,
  duration = 650,
  delayMs = 0,
  startFromZero = false,
  prefix = '',
  suffix = '',
  className = '',
  highlightOnIncrease = false,
  formatValue,
}: RollingNumberProps) {
  const safeTarget = Number.isFinite(value) ? Math.round(value) : 0;
  const initialVal = startFromZero && safeTarget > 0 && !prefersReducedMotion() ? 0 : safeTarget;

  const [displayValue, setDisplayValue] = useState<number>(initialVal);
  const [bumpKey, setBumpKey] = useState<number>(0);

  const displayedRef = useRef<number>(initialVal);
  const prevTargetRef = useRef<number>(initialVal);
  const rafRef = useRef<number | null>(null);
  const delayTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const cancelPending = () => {
      if (delayTimerRef.current !== null) {
        window.clearTimeout(delayTimerRef.current);
        delayTimerRef.current = null;
      }
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };

    cancelPending();

    const from = displayedRef.current;
    const to = safeTarget;

    // Nothing to animate
    if (from === to) {
      prevTargetRef.current = to;
      return;
    }

    // Honor reduced-motion preference and snap cleanly to 0 on match resets
    if (prefersReducedMotion() || (to === 0 && !startFromZero)) {
      displayedRef.current = to;
      prevTargetRef.current = to;
      setDisplayValue(to);
      return;
    }

    const isIncrease = to > prevTargetRef.current;
    prevTargetRef.current = to;

    const effectiveDuration = Math.max(
      120,
      isIncrease ? duration : Math.round(duration * 0.55)
    );

    const startAnimation = () => {
      if (highlightOnIncrease && isIncrease) {
        setBumpKey((k) => k + 1);
      }

      const startTime = performance.now();
      const delta = to - from;

      const step = (now: number) => {
        const elapsed = now - startTime;
        const progress = Math.min(1, Math.max(0, elapsed / effectiveDuration));
        const eased = easeOutCubic(progress);
        const current = progress >= 1 ? to : Math.round(from + delta * eased);

        displayedRef.current = current;
        setDisplayValue(current);

        if (progress < 1) {
          rafRef.current = requestAnimationFrame(step);
        } else {
          rafRef.current = null;
        }
      };

      rafRef.current = requestAnimationFrame(step);
    };

    if (delayMs > 0 && from === 0 && startFromZero) {
      delayTimerRef.current = window.setTimeout(() => {
        delayTimerRef.current = null;
        startAnimation();
      }, delayMs);
    } else {
      startAnimation();
    }

    return cancelPending;
  }, [safeTarget, duration, delayMs, startFromZero, highlightOnIncrease]);

  const formatted = formatValue
    ? formatValue(displayValue)
    : displayValue.toLocaleString();
  const targetFormatted = formatValue
    ? formatValue(safeTarget)
    : safeTarget.toLocaleString();

  return (
    <span
      className={`inline-block font-mono-nums ${className}`}
      aria-label={`${prefix}${targetFormatted}${suffix}`}
    >
      <span
        key={bumpKey}
        aria-hidden="true"
        className={bumpKey > 0 ? 'inline-block animate-qv-score-bump' : 'inline-block'}
      >
        {prefix}
        {formatted}
        {suffix}
      </span>
    </span>
  );
}
