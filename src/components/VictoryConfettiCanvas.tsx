import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';

type ParticleShape = 'ribbon' | 'rect' | 'diamond' | 'star' | 'spark' | 'streamer';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  aspect: number;
  color: string;
  secondaryColor: string;
  shape: ParticleShape;
  rotation: number;
  vRot: number;
  tilt: number;
  vTilt: number;
  wobblePhase: number;
  wobbleSpeed: number;
  gravity: number;
  drag: number;
  alpha: number;
  age: number;
  life: number;
  fadeStart: number;
  trail: Array<{ x: number; y: number }>;
}

interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  age: number;
  life: number;
  color: string;
  lineWidth: number;
}

interface FlashGlow {
  x: number;
  y: number;
  radius: number;
  age: number;
  life: number;
  color: string;
}

export interface VictoryConfettiCanvasProps {
  /** Whether the explosion sequence should play. */
  active: boolean;
  /** Increment to replay the explosion animation. */
  burstKey?: number;
  /** Optional anchor element (e.g., #1 podium trophy) for the main radial burst origin. */
  originRef?: RefObject<HTMLElement | null>;
}

const CHAMPION_COLORS: Array<[string, string]> = [
  ['#F5B731', '#FDE68A'], // Champion gold
  ['#FDE68A', '#FFFBEB'], // Warm gold shimmer
  ['#FBBF24', '#D97706'], // Deep metallic gold
  ['#22D3EE', '#A5F3FC'], // Arena cyan
  ['#3B82F6', '#93C5FD'], // Electric blue
  ['#A855F7', '#E9D5FF'], // Violet
  ['#D946EF', '#F5D0FE'], // Magenta
  ['#34D399', '#A7F3D0'], // Emerald accent
];

const STAR_COLORS: Array<[string, string]> = [
  ['#FFFBEB', '#FDE68A'],
  ['#FDE68A', '#F5B731'],
  ['#A5F3FC', '#22D3EE'],
  ['#FFFFFF', '#F5B731'],
];

function rand(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function drawFourPointStar(ctx: CanvasRenderingContext2D, outerR: number, innerR: number): void {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / 4;
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

export function VictoryConfettiCanvas({
  active,
  burstKey = 0,
  originRef,
}: VictoryConfettiCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!active || typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const getAnchorOrigin = (): { x: number; y: number } => {
      const el = originRef?.current;
      if (el) {
        const rect = el.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          return {
            x: Math.max(width * 0.15, Math.min(width * 0.85, rect.left + rect.width / 2)),
            y: Math.max(height * 0.1, Math.min(height * 0.72, rect.top + rect.height / 2)),
          };
        }
      }
      return { x: width * 0.5, y: height * 0.34 };
    };

    const particles: Particle[] = [];
    const shockwaves: Shockwave[] = [];
    const flashes: FlashGlow[] = [];
    const timers: number[] = [];
    let rafId: number | null = null;
    let lastTime = performance.now();
    let cancelled = false;
    let pendingScheduled = 0;

    const isCompact = width < 640;
    const countScale = isCompact ? 0.72 : 1;

    const spawnBurst = (
      x: number,
      y: number,
      baseCount: number,
      opts: {
        angleCenter?: number;
        spread: number;
        speedMin: number;
        speedMax: number;
        gravity?: number;
        drag?: number;
        lifeMin?: number;
        lifeMax?: number;
        shapes?: ParticleShape[];
        goldBias?: number;
        sizeScale?: number;
      }
    ) => {
      const count = Math.max(8, Math.round(baseCount * countScale));
      const angleCenter = opts.angleCenter ?? -Math.PI / 2;
      const halfSpread = opts.spread / 2;
      const shapes = opts.shapes ?? ['ribbon', 'rect', 'diamond', 'star', 'streamer'];
      const sizeScale = opts.sizeScale ?? 1;

      for (let i = 0; i < count; i++) {
        const angle = angleCenter + rand(-halfSpread, halfSpread);
        const speed = rand(opts.speedMin, opts.speedMax) * (isCompact ? 0.86 : 1);
        const shape = pick(shapes);
        const useGold = Math.random() < (opts.goldBias ?? 0.42);
        const palette =
          shape === 'star' || shape === 'spark'
            ? pick(STAR_COLORS)
            : useGold
            ? CHAMPION_COLORS[Math.floor(Math.random() * 3)]
            : pick(CHAMPION_COLORS);

        const life = rand(opts.lifeMin ?? 2.3, opts.lifeMax ?? 3.8);
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size:
            shape === 'spark'
              ? rand(2.5, 4.5) * sizeScale
              : shape === 'star'
              ? rand(5.5, 10.5) * sizeScale
              : shape === 'streamer'
              ? rand(11, 18) * sizeScale
              : rand(6, 11.5) * sizeScale,
          aspect: shape === 'ribbon' ? rand(0.32, 0.5) : rand(0.52, 0.78),
          color: palette[0],
          secondaryColor: palette[1],
          shape,
          rotation: rand(0, Math.PI * 2),
          vRot: rand(-8.5, 8.5),
          tilt: rand(0, Math.PI * 2),
          vTilt: rand(4.5, 11.5) * (Math.random() < 0.5 ? -1 : 1),
          wobblePhase: rand(0, Math.PI * 2),
          wobbleSpeed: rand(4, 9),
          gravity:
            opts.gravity ??
            (shape === 'spark' ? 240 : shape === 'streamer' ? 280 : rand(310, 440)),
          drag: opts.drag ?? (shape === 'spark' ? 0.945 : shape === 'streamer' ? 0.96 : 0.968),
          alpha: 1,
          age: 0,
          life,
          fadeStart: life * rand(0.58, 0.74),
          trail: [],
        });
      }
    };

    const spawnShockwave = (x: number, y: number, maxRadius: number, color: string, life: number, lineWidth = 3.5) => {
      shockwaves.push({ x, y, radius: 12, maxRadius, age: 0, life, color, lineWidth });
    };

    const spawnFlash = (x: number, y: number, radius: number, color: string, life = 0.42) => {
      flashes.push({ x, y, radius, age: 0, life, color });
    };

    const renderFrame = (now: number) => {
      if (cancelled) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const frameScale = dt * 60;

      ctx.clearRect(0, 0, width, height);

      // Additive bloom flash behind primary burst
      for (let i = flashes.length - 1; i >= 0; i--) {
        const f = flashes[i];
        f.age += dt;
        if (f.age >= f.life) {
          flashes.splice(i, 1);
          continue;
        }
        const t = f.age / f.life;
        const alpha = (1 - t) * (1 - t) * 0.52;
        const r = f.radius * (0.45 + 0.75 * (1 - (1 - t) * (1 - t)));
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, r);
        grad.addColorStop(0, `rgba(255, 248, 220, ${alpha})`);
        grad.addColorStop(0.35, `rgba(245, 183, 49, ${alpha * 0.65})`);
        grad.addColorStop(1, 'rgba(245, 183, 49, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(f.x, f.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Expanding radial shockwave rings
      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const sw = shockwaves[i];
        sw.age += dt;
        if (sw.age >= sw.life) {
          shockwaves.splice(i, 1);
          continue;
        }
        const t = sw.age / sw.life;
        const eased = 1 - Math.pow(1 - t, 3);
        const r = 12 + (sw.maxRadius - 12) * eased;
        const alpha = (1 - t) * 0.72;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = sw.color;
        ctx.globalAlpha = alpha;
        ctx.lineWidth = Math.max(0.75, sw.lineWidth * (1 - t));
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Dynamic confetti & spark particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.age += dt;
        if (p.age >= p.life || p.y > height + 80 || p.x < -80 || p.x > width + 80) {
          particles.splice(i, 1);
          continue;
        }

        const dragFactor = Math.pow(p.drag, frameScale);
        p.vx *= dragFactor;
        p.vy = p.vy * dragFactor + p.gravity * dt;
        p.wobblePhase += p.wobbleSpeed * dt;
        const flutter = p.shape === 'spark' ? 0 : Math.sin(p.wobblePhase) * 28 * dt;

        if (p.shape === 'spark' || (p.shape === 'streamer' && p.age < 0.75)) {
          p.trail.push({ x: p.x, y: p.y });
          if (p.trail.length > (p.shape === 'spark' ? 5 : 4)) {
            p.trail.shift();
          }
        } else if (p.trail.length > 0) {
          p.trail.shift();
        }

        p.x += p.vx * dt + flutter;
        p.y += p.vy * dt;
        p.rotation += p.vRot * dt;
        p.tilt += p.vTilt * dt;

        if (p.age > p.fadeStart) {
          p.alpha = Math.max(0, 1 - (p.age - p.fadeStart) / (p.life - p.fadeStart));
        } else {
          p.alpha = 1;
        }

        // Trailing glow stroke for high-velocity sparks
        if (p.trail.length > 1 && p.shape === 'spark') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = p.color;
          ctx.lineWidth = Math.max(1, p.size * 0.55);
          ctx.lineCap = 'round';
          ctx.globalAlpha = p.alpha * 0.55;
          ctx.beginPath();
          ctx.moveTo(p.trail[0].x, p.trail[0].y);
          for (let j = 1; j < p.trail.length; j++) {
            ctx.lineTo(p.trail[j].x, p.trail[j].y);
          }
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
          ctx.restore();
        }

        const tiltScale = Math.cos(p.tilt);
        const showBack = tiltScale < 0;
        const sheen = Math.pow(Math.abs(Math.sin(p.tilt)), 6);

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.globalAlpha = p.alpha;

        if (p.shape === 'spark') {
          ctx.globalCompositeOperation = 'lighter';
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.72, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.shape === 'star') {
          ctx.globalCompositeOperation = 'lighter';
          const twinkle = 0.78 + 0.34 * Math.sin(p.tilt * 1.4);
          ctx.fillStyle = showBack ? p.secondaryColor : p.color;
          drawFourPointStar(ctx, p.size * twinkle, p.size * 0.3 * twinkle);
        } else if (p.shape === 'streamer') {
          ctx.strokeStyle = showBack ? p.secondaryColor : p.color;
          ctx.lineWidth = Math.max(2, p.size * 0.22);
          ctx.lineCap = 'round';
          ctx.beginPath();
          const len = p.size;
          const wave = Math.sin(p.wobblePhase * 1.6) * (len * 0.26);
          ctx.moveTo(-len * 0.5, 0);
          ctx.quadraticCurveTo(-len * 0.15, wave, 0, 0);
          ctx.quadraticCurveTo(len * 0.15, -wave, len * 0.5, 0);
          ctx.stroke();
        } else if (p.shape === 'diamond') {
          const s = p.size;
          ctx.scale(1, Math.max(0.18, Math.abs(tiltScale)));
          ctx.fillStyle = showBack ? p.secondaryColor : p.color;
          ctx.beginPath();
          ctx.moveTo(0, -s * 0.68);
          ctx.lineTo(s * 0.52, 0);
          ctx.lineTo(0, s * 0.68);
          ctx.lineTo(-s * 0.52, 0);
          ctx.closePath();
          ctx.fill();
        } else {
          // Metallic ribbon or confetti rect with 3D-illusion flip & specular glint
          const w = p.size;
          const h = p.size * p.aspect;
          ctx.scale(1, Math.max(0.14, Math.abs(tiltScale)));
          ctx.fillStyle = showBack ? p.secondaryColor : p.color;
          ctx.fillRect(-w / 2, -h / 2, w, h);
          if (sheen > 0.35) {
            ctx.fillStyle = `rgba(255, 255, 255, ${(sheen - 0.35) * 0.65})`;
            ctx.fillRect(-w / 2, -h / 2, w, h);
          }
        }

        ctx.restore();
      }

      if (particles.length > 0 || shockwaves.length > 0 || flashes.length > 0 || pendingScheduled > 0) {
        rafId = window.requestAnimationFrame(renderFrame);
      } else {
        rafId = null;
        ctx.clearRect(0, 0, width, height);
      }
    };

    const ensureLoop = () => {
      if (rafId === null && !cancelled) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    const schedule = (ms: number, fn: () => void) => {
      pendingScheduled += 1;
      const id = window.setTimeout(() => {
        pendingScheduled = Math.max(0, pendingScheduled - 1);
        if (cancelled) return;
        fn();
        ensureLoop();
      }, ms);
      timers.push(id);
    };

    // Stage 1: Immediate radial champion explosion centered on the #1 podium trophy
    const origin = getAnchorOrigin();
    spawnFlash(origin.x, origin.y, isCompact ? 150 : 230, '#F5B731', 0.45);
    spawnShockwave(origin.x, origin.y, isCompact ? 165 : 250, '#FDE68A', 0.56, 4);
    spawnShockwave(origin.x, origin.y, isCompact ? 120 : 185, '#22D3EE', 0.48, 2.2);

    // Core high-velocity radial foil & streamer burst
    spawnBurst(origin.x, origin.y, 92, {
      spread: Math.PI * 2,
      speedMin: 210,
      speedMax: 640,
      goldBias: 0.48,
      shapes: ['ribbon', 'rect', 'diamond', 'streamer'],
    });
    // Crisp glowing spark embers radiating outward
    spawnBurst(origin.x, origin.y, 38, {
      spread: Math.PI * 2,
      speedMin: 280,
      speedMax: 720,
      gravity: 190,
      drag: 0.94,
      lifeMin: 0.75,
      lifeMax: 1.45,
      shapes: ['spark', 'star'],
      goldBias: 0.75,
    });
    ensureLoop();

    // Stage 2: Twin upward stadium cannons from bottom-left and bottom-right
    schedule(220, () => {
      const leftX = width * 0.08;
      const rightX = width * 0.92;
      const cannonY = height * 0.76;

      spawnFlash(leftX, cannonY, 100, '#F5B731', 0.28);
      spawnFlash(rightX, cannonY, 100, '#22D3EE', 0.28);

      spawnBurst(leftX, cannonY, 52, {
        angleCenter: -Math.PI * 0.34,
        spread: Math.PI * 0.34,
        speedMin: 460,
        speedMax: 840,
        shapes: ['ribbon', 'rect', 'streamer', 'star'],
        goldBias: 0.4,
      });
      spawnBurst(rightX, cannonY, 52, {
        angleCenter: -Math.PI * 0.66,
        spread: Math.PI * 0.34,
        speedMin: 460,
        speedMax: 840,
        shapes: ['ribbon', 'rect', 'streamer', 'star'],
        goldBias: 0.4,
      });
    });

    // Stage 3: High-altitude celebratory gold & prism cascade burst
    schedule(520, () => {
      const topOrigin = getAnchorOrigin();
      const skyY = Math.max(height * 0.14, topOrigin.y - 70);
      spawnShockwave(topOrigin.x, skyY, isCompact ? 130 : 210, '#F5B731', 0.52, 2.5);
      spawnBurst(topOrigin.x, skyY, 64, {
        angleCenter: -Math.PI / 2,
        spread: Math.PI * 1.45,
        speedMin: 160,
        speedMax: 470,
        gravity: 250,
        drag: 0.962,
        lifeMin: 2.6,
        lifeMax: 4.1,
        shapes: ['ribbon', 'diamond', 'star', 'spark'],
        goldBias: 0.62,
      });
    });

    // Stage 4: Gentle crowning golden shimmer right above #1
    schedule(920, () => {
      const crownOrigin = getAnchorOrigin();
      spawnBurst(crownOrigin.x, Math.max(48, crownOrigin.y - 36), 34, {
        angleCenter: Math.PI / 2,
        spread: Math.PI * 1.25,
        speedMin: 55,
        speedMax: 185,
        gravity: 130,
        drag: 0.975,
        lifeMin: 1.9,
        lifeMax: 3.1,
        shapes: ['star', 'spark', 'diamond'],
        goldBias: 0.85,
        sizeScale: 1.05,
      });
    });

    return () => {
      cancelled = true;
      for (const id of timers) window.clearTimeout(id);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      ctx.clearRect(0, 0, width, height);
    };
  }, [active, burstKey, originRef]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-50 pointer-events-none"
    />
  );
}
