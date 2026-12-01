import { defineMiddleware } from 'astro:middleware';
import redirectsJson from '~/config/redirects.generated.json';

type RedirectEntry = { status: number; destination: string };
const redirects = redirectsJson as Record<string, RedirectEntry>;

const SECURITY_HEADERS: Record<string, string> = {
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
};

const CSP_REPORT_ONLY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

function withHeaders(response: Response): Response {
  const headers = new Headers(response.headers);
  if (process.env.SITE_ENV === 'staging') headers.set('X-Robots-Tag', 'noindex, nofollow');
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) if (!headers.has(k)) headers.set(k, v);
  if (
    !headers.has('Content-Security-Policy') &&
    !headers.has('Content-Security-Policy-Report-Only')
  ) {
    headers.set('Content-Security-Policy-Report-Only', CSP_REPORT_ONLY);
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname, search } = context.url;

  const key = pathname.length > 1 ? pathname.replace(/\/$/, '') : pathname;
  const hit = redirects[key];
  if (hit) {
    if (hit.status === 410) return withHeaders(new Response('Gone', { status: 410 }));
    const dest =
      hit.destination.includes('?') || !search ? hit.destination : `${hit.destination}${search}`;
    return withHeaders(new Response(null, { status: hit.status, headers: { Location: dest } }));
  }

  return withHeaders(await next());
});
