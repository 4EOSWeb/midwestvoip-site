import type { APIRoute } from 'astro';
import { buildLookup } from '~/lib/lookup';

export const prerender = true;

export const GET: APIRoute = async () =>
  new Response(JSON.stringify(await buildLookup(false)), {
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
