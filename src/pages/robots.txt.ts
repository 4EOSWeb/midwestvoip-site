import type { APIRoute } from 'astro';
import { env } from '~/lib/env';
import { site } from '~/config/site';

export const prerender = false;

export const GET: APIRoute = () => {
  const staging = env('SITE_ENV') === 'staging';
  const origin = site.url.replace(/\/$/, '');
  const body = staging
    ? 'User-agent: *\nDisallow: /\n'
    : `User-agent: *\nAllow: /\nDisallow: /dev/\nDisallow: /api/\n\nSitemap: ${origin}/sitemap-index.xml\n`;
  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
