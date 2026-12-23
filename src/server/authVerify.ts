import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type { NextFunction, Request, Response } from 'express';

export interface VerifiedFirebaseToken {
  uid: string;
  email: string | null;
  emailVerified: boolean;
  isAdmin: boolean;
  issuedAt: number;
  expiresAt: number;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      authUser?: VerifiedFirebaseToken;
    }
  }
}

const DEFAULT_BOOTSTRAP_ADMIN = 'pascalau.stefan@gmail.com';
const GOOGLE_JWKS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

interface CertCache {
  certs: Record<string, string>;
  expiresAt: number;
}

let certCache: CertCache = { certs: {}, expiresAt: 0 };
let cachedProjectId: string | null = null;

function getFirebaseProjectId(): string {
  if (cachedProjectId) return cachedProjectId;
  const envProj = process.env.FIREBASE_PROJECT_ID?.trim() || process.env.GCLOUD_PROJECT?.trim();
  if (envProj) {
    cachedProjectId = envProj;
    return envProj;
  }
  try {
    const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as { projectId?: string };
    if (parsed.projectId) {
      cachedProjectId = parsed.projectId;
      return parsed.projectId;
    }
  } catch {
    // Fallback below
  }
  return '';
}

export function getAdminEmailAllowlist(): Set<string> {
  const allow = new Set<string>([DEFAULT_BOOTSTRAP_ADMIN]);
  const extra = process.env.ADMIN_EMAILS?.trim();
  if (extra) {
    for (const raw of extra.split(',')) {
      const email = raw.trim().toLowerCase();
      if (email && email.includes('@')) allow.add(email);
    }
  }
  return allow;
}

async function fetchGooglePublicCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (now < certCache.expiresAt && Object.keys(certCache.certs).length > 0) {
    return certCache.certs;
  }
  const res = await fetch(GOOGLE_JWKS_URL);
  if (!res.ok) {
    throw new Error(`Failed to fetch Firebase public certificates (${res.status})`);
  }
  const json = (await res.json()) as Record<string, string>;
  const cc = res.headers.get('cache-control') || '';
  const match = cc.match(/max-age=(\d+)/i);
  const maxAgeSec = match ? Math.min(21600, Math.max(60, Number(match[1]))) : 3600;
  certCache = { certs: json, expiresAt: now + maxAgeSec * 1000 };
  return json;
}

function base64UrlDecode(segment: string): Buffer {
  const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (normalized.length % 4)) % 4;
  return Buffer.from(normalized + '='.repeat(padLen), 'base64');
}

export async function verifyFirebaseIdToken(
  idToken: string
): Promise<VerifiedFirebaseToken | null> {
  if (!idToken || typeof idToken !== 'string') return null;
  const parts = idToken.split('.');
  if (parts.length !== 3) return null;

  let header: { alg?: string; kid?: string };
  let payload: {
    iss?: string;
    aud?: string;
    sub?: string;
    user_id?: string;
    email?: string;
    email_verified?: boolean;
    exp?: number;
    iat?: number;
    auth_time?: number;
  };
  try {
    header = JSON.parse(base64UrlDecode(parts[0]).toString('utf8')) as typeof header;
    payload = JSON.parse(base64UrlDecode(parts[1]).toString('utf8')) as typeof payload;
  } catch {
    return null;
  }

  if (header.alg !== 'RS256' || !header.kid) return null;

  const projectId = getFirebaseProjectId();
  if (!projectId) return null;

  const nowSec = Math.floor(Date.now() / 1000);
  if (!payload.exp || payload.exp <= nowSec - 30) return null;
  if (!payload.iat || payload.iat > nowSec + 300) return null;
  if (payload.aud !== projectId) return null;
  if (payload.iss !== `https://securetoken.google.com/${projectId}`) return null;

  const uid = typeof payload.sub === 'string' ? payload.sub : '';
  if (!uid || uid.length > 128) return null;

  let certs: Record<string, string>;
  try {
    certs = await fetchGooglePublicCerts();
  } catch {
    return null;
  }
  const certPem = certs[header.kid];
  if (!certPem) return null;

  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(`${parts[0]}.${parts[1]}`);
  verifier.end();
  const signature = base64UrlDecode(parts[2]);
  const valid = verifier.verify(certPem, signature);
  if (!valid) return null;

  const email = typeof payload.email === 'string' ? payload.email.toLowerCase() : null;
  const emailVerified = payload.email_verified === true;
  const isAdmin = Boolean(email && emailVerified && getAdminEmailAllowlist().has(email));

  return {
    uid,
    email,
    emailVerified,
    isAdmin,
    issuedAt: payload.iat * 1000,
    expiresAt: payload.exp * 1000,
  };
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token.length > 20 ? token : null;
}

export async function requireAuthHttp(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const verified = await verifyFirebaseIdToken(token);
  if (!verified) {
    res.status(401).json({ error: 'Invalid or expired authentication token.' });
    return;
  }
  req.authUser = verified;
  next();
}

export async function requireAdminHttp(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Administrator authentication required.' });
    return;
  }
  const verified = await verifyFirebaseIdToken(token);
  if (!verified) {
    res.status(401).json({ error: 'Invalid or expired authentication token.' });
    return;
  }
  if (!verified.isAdmin) {
    res.status(403).json({ error: 'Administrator privileges required.' });
    return;
  }
  req.authUser = verified;
  next();
}
