import { formatResponseTime } from '../shared/constants';
import type { PublicRoomSnapshot, RoomStanding } from '../shared/types';

export interface ShareCardPayload {
  room: PublicRoomSnapshot;
  player: RoomStanding;
  didWin: boolean;
  rewardSummary?: { xp: number; qCoins: number } | null;
}

export function buildFormattedScoreBadge({
  room,
  player,
  didWin,
  rewardSummary,
}: ShareCardPayload): string {
  const headline = didWin
    ? `🏆 QVIZORA — ${room.mode === 'solo' ? 'SOLO VICTORY' : `VICTORY (#${player.rank}/${room.standings.length})`}`
    : `🎮 QVIZORA — RANK #${player.rank}/${room.standings.length}`;

  const modeLabel = room.packTitle
    ? `Custom Pack: ${room.packTitle}`
    : room.mode === 'solo'
    ? 'Solo Challenge'
    : room.mode === 'multiplayer_turn'
    ? 'Turn-Based Spotlight'
    : 'Classic Live Race';

  const lines = [
    headline,
    `📂 ${room.category} · ${modeLabel} (${room.roomCode})`,
    `⚡ ${player.score.toLocaleString()} pts · ${player.correctCount}/${player.totalQuestions} (${player.accuracyPct}%) · ${formatResponseTime(player.avgResponseMs)} avg`,
  ];

  if (rewardSummary && (rewardSummary.xp > 0 || rewardSummary.qCoins > 0)) {
    lines.push(`💰 +${rewardSummary.qCoins} Q-Coins · +${rewardSummary.xp} XP`);
  }

  if (room.standings.length >= 2) {
    const podium = room.standings
      .slice(0, 3)
      .map((s) => `${s.rank === 1 ? '🥇' : s.rank === 2 ? '🥈' : '🥉'} ${s.username} (${s.score.toLocaleString()})`)
      .join(' · ');
    lines.push(podium);
  }

  lines.push('THINK FAST. PLAY SMART. WIN BIG.');
  return lines.join('\n');
}

export type SocialNetworkId =
  | 'x'
  | 'whatsapp'
  | 'telegram'
  | 'facebook'
  | 'linkedin'
  | 'reddit';

export interface SocialShareLink {
  id: SocialNetworkId;
  label: string;
  href: string;
  accent: string;
  copiesTextFirst?: boolean;
}

export function getShareAppUrl(): string {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }
  return 'https://qvizora.app';
}

export function buildSocialShareLinks(params: {
  text: string;
  title?: string;
  url?: string;
}): SocialShareLink[] {
  const url = params.url || getShareAppUrl();
  const title = params.title || 'My QVIZORA Match Result';
  const encodedUrl = encodeURIComponent(url);
  const encodedText = encodeURIComponent(params.text);
  const encodedTitle = encodeURIComponent(title);
  const encodedTextWithUrl = encodeURIComponent(`${params.text}\n${url}`);

  return [
    {
      id: 'x',
      label: 'X',
      href: `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`,
      accent: '#E2E8F0',
    },
    {
      id: 'whatsapp',
      label: 'WhatsApp',
      href: `https://wa.me/?text=${encodedTextWithUrl}`,
      accent: '#25D366',
    },
    {
      id: 'telegram',
      label: 'Telegram',
      href: `https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`,
      accent: '#26A5E4',
    },
    {
      id: 'facebook',
      label: 'Facebook',
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}&quote=${encodedText}`,
      accent: '#1877F2',
      copiesTextFirst: true,
    },
    {
      id: 'linkedin',
      label: 'LinkedIn',
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
      accent: '#0A66C2',
      copiesTextFirst: true,
    },
    {
      id: 'reddit',
      label: 'Reddit',
      href: `https://www.reddit.com/submit?url=${encodedUrl}&title=${encodedTitle}`,
      accent: '#FF4500',
      copiesTextFirst: true,
    },
  ];
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function truncateText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let out = text;
  while (out.length > 1 && ctx.measureText(`${out}…`).width > maxWidth) {
    out = out.slice(0, -1);
  }
  return `${out}…`;
}

export function renderMatchSummaryCanvas(
  canvas: HTMLCanvasElement,
  { room, player, didWin, rewardSummary }: ShareCardPayload
): void {
  const W = 1200;
  const H = 675;
  canvas.width = W;
  canvas.height = H;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Background deep navy canvas
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#040713');
  bg.addColorStop(0.5, '#09102A');
  bg.addColorStop(1, '#050814');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Electric blue & purple atmospheric glows
  const glowBlue = ctx.createRadialGradient(220, 140, 20, 220, 140, 460);
  glowBlue.addColorStop(0, 'rgba(34, 211, 238, 0.22)');
  glowBlue.addColorStop(1, 'rgba(34, 211, 238, 0)');
  ctx.fillStyle = glowBlue;
  ctx.fillRect(0, 0, W, H);

  const glowPurple = ctx.createRadialGradient(980, 180, 20, 980, 180, 460);
  glowPurple.addColorStop(0, 'rgba(168, 85, 247, 0.22)');
  glowPurple.addColorStop(1, 'rgba(168, 85, 247, 0)');
  ctx.fillStyle = glowPurple;
  ctx.fillRect(0, 0, W, H);

  const glowGold = ctx.createRadialGradient(W * 0.65, H * 0.72, 20, W * 0.65, H * 0.72, 340);
  glowGold.addColorStop(0, didWin ? 'rgba(245, 183, 49, 0.20)' : 'rgba(59, 130, 246, 0.14)');
  glowGold.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glowGold;
  ctx.fillRect(0, 0, W, H);

  // Subtle architectural grid lines
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.06)';
  ctx.lineWidth = 1;
  for (let gx = 60; gx < W; gx += 60) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, H);
    ctx.stroke();
  }
  for (let gy = 60; gy < H; gy += 60) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(W, gy);
    ctx.stroke();
  }

  // Outer card frame
  drawRoundedRect(ctx, 28, 28, W - 56, H - 56, 28);
  ctx.strokeStyle = didWin ? 'rgba(245, 183, 49, 0.45)' : 'rgba(59, 130, 246, 0.4)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Top gradient accent bar
  const topBar = ctx.createLinearGradient(56, 0, W - 56, 0);
  topBar.addColorStop(0, '#22D3EE');
  topBar.addColorStop(0.5, '#3B82F6');
  topBar.addColorStop(1, '#A855F7');
  drawRoundedRect(ctx, 56, 28, W - 112, 5, 3);
  ctx.fillStyle = topBar;
  ctx.fill();

  // Brand logo mark (stylized orbital Q)
  const logoGrad = ctx.createLinearGradient(64, 62, 114, 112);
  logoGrad.addColorStop(0, '#22D3EE');
  logoGrad.addColorStop(0.5, '#3B82F6');
  logoGrad.addColorStop(1, '#D946EF');
  ctx.strokeStyle = logoGrad;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(88, 86, 21, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(96, 94);
  ctx.lineTo(111, 108);
  ctx.stroke();

  // Brand wordmark
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 32px "Space Grotesk", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('QVIZORA', 124, 82);

  ctx.fillStyle = '#647499';
  ctx.font = '600 12px Inter, system-ui, sans-serif';
  ctx.fillText('THINK FAST. PLAY SMART. WIN BIG.', 124, 106);

  // Right top match metadata pill
  const metaLabel = `${room.category.toUpperCase()}  ·  ROOM ${room.roomCode}`;
  ctx.font = '700 13px "JetBrains Mono", ui-monospace, monospace';
  const metaW = Math.min(440, ctx.measureText(metaLabel).width + 36);
  drawRoundedRect(ctx, W - 64 - metaW, 66, metaW, 38, 12);
  ctx.fillStyle = 'rgba(11, 17, 36, 0.9)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(59, 130, 246, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#22D3EE';
  ctx.textAlign = 'center';
  ctx.fillText(truncateText(ctx, metaLabel, metaW - 24), W - 64 - metaW / 2, 85);

  // Left Column: Headline & Player KPIs
  const hasPodium = room.standings.length >= 2;
  const leftW = hasPodium ? 560 : W - 128;

  ctx.textAlign = 'left';
  ctx.fillStyle = didWin ? '#F5B731' : '#60A5FA';
  ctx.font = '700 15px "Space Grotesk", system-ui, sans-serif';
  ctx.fillText(
    didWin
      ? room.mode === 'solo'
        ? 'SOLO CHALLENGE VICTORY'
        : `MATCH CHAMPION  ·  RANK #${player.rank} OF ${room.standings.length}`
      : `MATCH COMPLETE  ·  RANK #${player.rank} OF ${room.standings.length}`,
    64,
    182
  );

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 58px "Space Grotesk", system-ui, sans-serif';
  ctx.fillText(truncateText(ctx, player.username, leftW), 64, 240);

  // Big Score Highlight
  const scoreGrad = ctx.createLinearGradient(64, 280, 380, 360);
  scoreGrad.addColorStop(0, '#FDE047');
  scoreGrad.addColorStop(1, '#F5B731');
  ctx.fillStyle = scoreGrad;
  ctx.font = '800 78px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(player.score.toLocaleString(), 64, 336);

  ctx.fillStyle = '#9AA7C7';
  ctx.font = '600 18px "Space Grotesk", system-ui, sans-serif';
  ctx.fillText('TOTAL POINTS', 68, 392);

  // 3 KPI tiles
  const kpis = [
    { label: 'CORRECT', value: `${player.correctCount}/${player.totalQuestions}`, color: '#FFFFFF' },
    { label: 'ACCURACY', value: `${player.accuracyPct}%`, color: '#22D3EE' },
    { label: 'AVG SPEED', value: formatResponseTime(player.avgResponseMs), color: '#A855F7' },
  ];
  const tileW = hasPodium ? 168 : 220;
  const tileGap = 16;
  kpis.forEach((kpi, idx) => {
    const tx = 64 + idx * (tileW + tileGap);
    const ty = 434;
    drawRoundedRect(ctx, tx, ty, tileW, 96, 16);
    ctx.fillStyle = 'rgba(11, 17, 36, 0.92)';
    ctx.fill();
    ctx.strokeStyle = '#1F2B4D';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#647499';
    ctx.font = '700 12px Inter, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(kpi.label, tx + 20, ty + 28);

    ctx.fillStyle = kpi.color;
    ctx.font = '800 32px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(kpi.value, tx + 20, ty + 64);
  });

  // Right Column: Victory Podium (Multiplayer) OR Solo Mastery Badge
  if (hasPodium) {
    drawRoundedRect(ctx, 660, 152, 476, 378, 22);
    ctx.fillStyle = 'rgba(8, 14, 32, 0.85)';
    ctx.fill();
    ctx.strokeStyle = '#1F2B4D';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#9AA7C7';
    ctx.font = '700 13px "Space Grotesk", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('VICTORY PODIUM', 692, 186);

    const slots = [
      { entry: room.standings[1], rank: 2, x: 690, barH: 120, color: '#94A3B8', fill: 'rgba(148,163,184,0.12)' },
      { entry: room.standings[0], rank: 1, x: 836, barH: 174, color: '#F5B731', fill: 'rgba(245,183,49,0.16)' },
      { entry: room.standings[2], rank: 3, x: 982, barH: 88, color: '#D97706', fill: 'rgba(217,119,6,0.12)' },
    ];
    const barW = 124;
    const baseY = 496;

    for (const slot of slots) {
      if (!slot.entry) continue;
      const barY = baseY - slot.barH;

      // Bar
      drawRoundedRect(ctx, slot.x, barY, barW, slot.barH, 14);
      ctx.fillStyle = slot.fill;
      ctx.fill();
      ctx.strokeStyle = slot.color;
      ctx.lineWidth = slot.rank === 1 ? 2.5 : 1.5;
      ctx.stroke();

      // Rank numeral inside bar
      ctx.fillStyle = slot.color;
      ctx.font = '800 32px "Space Grotesk", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`#${slot.rank}`, slot.x + barW / 2, barY + 42);

      // Score inside bar
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 15px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText(slot.entry.score.toLocaleString(), slot.x + barW / 2, barY + 72);

      // Avatar circle above bar
      const avY = barY - 48;
      ctx.beginPath();
      ctx.arc(slot.x + barW / 2, avY, 22, 0, Math.PI * 2);
      ctx.fillStyle = slot.entry.avatarColor || '#3B82F6';
      ctx.fill();
      ctx.strokeStyle = slot.color;
      ctx.lineWidth = slot.rank === 1 ? 3 : 2;
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 18px "Space Grotesk", system-ui, sans-serif';
      ctx.fillText(slot.entry.username.slice(0, 1).toUpperCase(), slot.x + barW / 2, avY + 1);

      // Username above bar
      ctx.fillStyle = '#E2E8F0';
      ctx.font = '700 14px "Space Grotesk", system-ui, sans-serif';
      ctx.fillText(truncateText(ctx, slot.entry.username, barW), slot.x + barW / 2, barY - 14);
    }
  } else {
    // Solo Showcase Panel
    drawRoundedRect(ctx, 796, 152, 340, 240, 22);
    ctx.fillStyle = 'rgba(8, 14, 32, 0.88)';
    ctx.fill();
    ctx.strokeStyle = didWin ? 'rgba(245, 183, 49, 0.5)' : '#1F2B4D';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = didWin ? '#F5B731' : '#22D3EE';
    ctx.font = '800 68px "Space Grotesk", system-ui, sans-serif';
    ctx.fillText(`${player.accuracyPct}%`, 966, 250);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 20px "Space Grotesk", system-ui, sans-serif';
    ctx.fillText(didWin ? 'Mastery Achieved' : 'Solo Run Complete', 966, 306);

    ctx.fillStyle = '#9AA7C7';
    ctx.font = '500 14px Inter, system-ui, sans-serif';
    ctx.fillText(
      `Best Streak: ${player.bestStreak} in a row`,
      966,
      344
    );
  }

  // Footer strip
  ctx.textAlign = 'left';
  const rewardLine =
    rewardSummary && (rewardSummary.xp > 0 || rewardSummary.qCoins > 0)
      ? `EARNED:  +${rewardSummary.qCoins} Q-Coins   ·   +${rewardSummary.xp} XP`
      : `STREAK:  ${player.bestStreak} BEST   ·   ${room.totalQuestions} QUESTIONS`;
  ctx.fillStyle = rewardSummary && rewardSummary.qCoins > 0 ? '#F5B731' : '#9AA7C7';
  ctx.font = '700 15px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(rewardLine, 64, 594);

  const dateStr = new Date().toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  ctx.textAlign = 'right';
  ctx.fillStyle = '#647499';
  ctx.font = '600 14px Inter, system-ui, sans-serif';
  ctx.fillText(
    `${room.packTitle ? `${room.packTitle}  ·  ` : ''}${dateStr}`,
    W - 64,
    594
  );
}
