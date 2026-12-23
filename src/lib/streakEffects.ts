import confetti from 'canvas-confetti';

export type StreakTierId = 'hot' | 'unstoppable' | 'legendary';

export interface StreakTierMeta {
  id: StreakTierId;
  label: string;
  accent: string;
  ringColor: string;
  colors: string[];
}

export interface BurstOrigin {
  x: number;
  y: number;
}

const HOT_COLORS = ['#F5B731', '#22D3EE', '#34D399', '#FDE68A'];
const UNSTOPPABLE_COLORS = ['#F5B731', '#22D3EE', '#A855F7', '#F472B6', '#34D399'];
const LEGENDARY_COLORS = ['#F5B731', '#FDE68A', '#22D3EE', '#D946EF', '#FB7185', '#FFFFFF'];

export function getStreakTier(streak: number): StreakTierMeta | null {
  if (streak >= 7) {
    return {
      id: 'legendary',
      label: 'On Fire',
      accent: '#FB7185',
      ringColor: 'rgba(245, 183, 49, 0.72)',
      colors: LEGENDARY_COLORS,
    };
  }
  if (streak >= 5) {
    return {
      id: 'unstoppable',
      label: 'Unstoppable',
      accent: '#22D3EE',
      ringColor: 'rgba(34, 211, 238, 0.65)',
      colors: UNSTOPPABLE_COLORS,
    };
  }
  if (streak >= 3) {
    return {
      id: 'hot',
      label: 'Hot Streak',
      accent: '#F5B731',
      ringColor: 'rgba(245, 183, 49, 0.62)',
      colors: HOT_COLORS,
    };
  }
  return null;
}

function safeConfetti(options: confetti.Options): void {
  try {
    void confetti({
      disableForReducedMotion: true,
      zIndex: 60,
      ...options,
    });
  } catch {
    // Visual bursts are optional enhancement only
  }
}

/**
 * Triggers escalating confetti and spark particle bursts when a player hits
 * a streak of 3 or more correct answers. Returns a cancel callback to clear
 * any staggered follow-up bursts on unmount or question advance.
 */
export function fireStreakCelebration(
  streak: number,
  origin: BurstOrigin = { x: 0.5, y: 0.55 }
): () => void {
  const tier = getStreakTier(streak);
  if (!tier || typeof window === 'undefined') {
    return () => {};
  }

  const clampedOrigin: BurstOrigin = {
    x: Math.max(0.1, Math.min(0.9, origin.x)),
    y: Math.max(0.15, Math.min(0.85, origin.y)),
  };

  const timers: number[] = [];
  const schedule = (ms: number, fn: () => void) => {
    const id = window.setTimeout(fn, ms);
    timers.push(id);
  };

  if (tier.id === 'hot') {
    // 3–4 streak: crisp winning-card burst + tight golden star sparkle ring
    safeConfetti({
      particleCount: 54,
      spread: 70,
      startVelocity: 36,
      gravity: 0.95,
      scalar: 0.95,
      origin: clampedOrigin,
      colors: tier.colors,
      shapes: ['circle', 'square'],
    });
    schedule(90, () => {
      safeConfetti({
        particleCount: 18,
        spread: 110,
        startVelocity: 24,
        ticks: 110,
        gravity: 0.65,
        scalar: 1.05,
        origin: clampedOrigin,
        colors: ['#FDE68A', '#F5B731', '#FFFFFF'],
        shapes: ['star'],
      });
    });
  } else if (tier.id === 'unstoppable') {
    // 5–6 streak: radiant center pop + twin angled edge cannons
    safeConfetti({
      particleCount: 68,
      spread: 86,
      startVelocity: 40,
      gravity: 0.92,
      scalar: 1,
      origin: clampedOrigin,
      colors: tier.colors,
      shapes: ['circle', 'square'],
    });
    schedule(140, () => {
      safeConfetti({
        particleCount: 34,
        angle: 60,
        spread: 58,
        startVelocity: 44,
        origin: { x: 0.08, y: 0.68 },
        colors: tier.colors,
        shapes: ['star', 'circle'],
      });
      safeConfetti({
        particleCount: 34,
        angle: 120,
        spread: 58,
        startVelocity: 44,
        origin: { x: 0.92, y: 0.68 },
        colors: tier.colors,
        shapes: ['star', 'circle'],
      });
    });
  } else {
    // 7+ streak: supernova star burst + twin cannons + high ribbon shower
    safeConfetti({
      particleCount: 82,
      spread: 105,
      startVelocity: 46,
      gravity: 0.88,
      scalar: 1.05,
      origin: clampedOrigin,
      colors: tier.colors,
      shapes: ['star', 'circle', 'square'],
    });
    schedule(130, () => {
      safeConfetti({
        particleCount: 44,
        angle: 58,
        spread: 62,
        startVelocity: 50,
        origin: { x: 0.06, y: 0.7 },
        colors: tier.colors,
        shapes: ['star', 'square'],
      });
      safeConfetti({
        particleCount: 44,
        angle: 122,
        spread: 62,
        startVelocity: 50,
        origin: { x: 0.94, y: 0.7 },
        colors: tier.colors,
        shapes: ['star', 'square'],
      });
    });
    schedule(270, () => {
      safeConfetti({
        particleCount: 36,
        spread: 130,
        startVelocity: 26,
        decay: 0.92,
        gravity: 0.72,
        scalar: 1.15,
        origin: { x: 0.5, y: 0.16 },
        colors: ['#FDE68A', '#F5B731', '#22D3EE', '#F472B6'],
        shapes: ['star'],
      });
    });
  }

  return () => {
    for (const id of timers) {
      window.clearTimeout(id);
    }
  };
}
