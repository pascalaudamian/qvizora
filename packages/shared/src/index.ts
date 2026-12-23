/**
 * @qvizora/shared — Single source of truth for QVIZORA business logic
 * shared across:
 *   - Native Mobile App (apps/mobile — Expo + React Native + Expo Router)
 *   - Responsive Web App (root src/ — React + Vite + Express/WebSocket)
 *   - Firebase Cloud Functions (functions/ — scoring, Elo, push notifications)
 *
 * Pure TypeScript only — zero DOM, Node, or React Native runtime imports.
 */
export * from '../../../src/shared/types.ts';
export * from '../../../src/shared/constants.ts';
export * from '../../../src/shared/competitive.ts';
export * from '../../../src/shared/i18n.ts';
export * from '../../../src/shared/questionsSeed.ts';

/** Canonical deep-link scheme & universal link helpers shared across platforms */
export const DEEP_LINK_SCHEME = 'qvizora';
export const DEFAULT_WEB_ORIGIN =
  'https://ais-pre-nnljnue5y2z7ebdw7uix4k-961915503679.europe-west2.run.app';

/**
 * Normalize and validate a room invite code (4–12 uppercase alphanumeric chars).
 */
export function sanitizeRoomCode(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const clean = raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
  return clean.length >= 4 ? clean : null;
}

/**
 * Extract a room code from any supported deep link:
 *   - qvizora://room/AB12CD
 *   - qvizora:///room/AB12CD
 *   - https://host/room/AB12CD
 *   - https://host/?room=AB12CD
 */
export function parseRoomCodeFromUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    // Handle custom scheme cleanly even if URL parser varies across runtimes
    const pathMatch = url.match(/\/room\/([A-Za-z0-9]{4,12})(?:[/?#]|$)/i);
    if (pathMatch?.[1]) return sanitizeRoomCode(pathMatch[1]);
    const queryMatch = url.match(/[?&]room=([A-Za-z0-9]{4,12})(?:[&#]|$)/i);
    if (queryMatch?.[1]) return sanitizeRoomCode(queryMatch[1]);
  } catch {
    return null;
  }
  return null;
}

export function buildNativeRoomDeepLink(roomCode: string): string {
  const clean = sanitizeRoomCode(roomCode) || '';
  return `${DEEP_LINK_SCHEME}://room/${clean}`;
}

export function buildUniversalRoomLink(roomCode: string, webOrigin: string = DEFAULT_WEB_ORIGIN): string {
  const clean = sanitizeRoomCode(roomCode) || '';
  return `${webOrigin.replace(/\/$/, '')}/room/${clean}`;
}

/**
 * Authoritative scoring calculation matching server.ts verbatim
 * (basePoints + up to 50% speed bonus based on remaining time).
 */
export function computeAnswerPoints(
  basePoints: number,
  isCorrect: boolean,
  responseMs: number,
  timeLimitMs: number
): { base: number; speedBonus: number; total: number } {
  if (!isCorrect) return { base: 0, speedBonus: 0, total: 0 };
  const clampedLimit = Math.max(1000, timeLimitMs);
  const clampedMs = Math.max(0, Math.min(clampedLimit, responseMs));
  const remainingMs = Math.max(0, clampedLimit - clampedMs);
  const speedBonus = Math.round(basePoints * 0.5 * (remainingMs / clampedLimit));
  return {
    base: basePoints,
    speedBonus,
    total: basePoints + speedBonus,
  };
}
