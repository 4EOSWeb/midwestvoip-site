import { createHash, randomBytes } from 'node:crypto';
import { env } from './env';

export const TIME_TRAP_MS = 3000;

/** True when the submission looks automated: honeypot filled, or sent less than three seconds after render. */
export function looksLikeSpam(
  input: { website?: string | undefined; startedAt?: string | undefined },
  now = Date.now(),
): boolean {
  if (input.website && input.website.length > 0) return true;
  const started = Number(input.startedAt);
  if (!Number.isFinite(started) || started <= 0) return true;
  return now - started < TIME_TRAP_MS;
}

const hits = new Map<string, number[]>();
const HOUR = 3_600_000;

const salt = randomBytes(16).toString('hex');
export const hashIp = (ip: string): string =>
  createHash('sha256').update(`${salt}:${ip}`).digest('hex').slice(0, 24);

export function rateLimitPerHour(): number {
  const n = Number(env('RATE_LIMIT_PER_HOUR'));
  return Number.isFinite(n) && n > 0 ? n : 10;
}

/** In-memory limiter, enough for one Node instance. Returns true when the request is allowed. */
export function allowRequest(ip: string, now = Date.now(), limit = rateLimitPerHour()): boolean {
  const key = hashIp(ip);
  const recent = (hits.get(key) ?? []).filter((t) => now - t < HOUR);
  if (recent.length >= limit) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) {
    for (const [k, v] of hits) if (v.every((t) => now - t >= HOUR)) hits.delete(k);
  }
  return true;
}

export function resetRateLimit(): void {
  hits.clear();
}

/** The client IP. Forwarded headers are trusted only when TRUST_PROXY=true (behind the known proxy). */
export function clientIp(request: Request, fallback: string | undefined): string {
  if (env('TRUST_PROXY') === 'true') {
    const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
    if (forwarded) return forwarded;
  }
  return fallback ?? 'unknown';
}

export async function verifyTurnstile(token: string | undefined, ip: string): Promise<boolean> {
  const secret = env('TURNSTILE_SECRET_KEY');
  if (!secret) return true;
  if (!token) return false;
  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret, response: token, remoteip: ip }),
      signal: AbortSignal.timeout(5000),
    });
    const json = (await res.json()) as { success?: boolean };
    return json.success === true;
  } catch {
    return false;
  }
}

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
/** A short reference such as MV-7K2QXD. */
export function makeRef(): string {
  const bytes = randomBytes(6);
  let out = '';
  for (const b of bytes) out += ALPHABET[b % ALPHABET.length];
  return `MV-${out}`;
}

export const REF_PATTERN = /^MV-[A-Z2-9]{6}$/;
