import type { APIRoute } from 'astro';
import { buildFinderProducts } from '~/lib/lookup';

export const prerender = true;

export const GET: APIRoute = async () =>
  new Response(JSON.stringify(await buildFinderProducts()), {
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
