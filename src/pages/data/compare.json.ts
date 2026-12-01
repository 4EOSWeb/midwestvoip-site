import type { APIRoute } from 'astro';
import { buildLookup } from '~/lib/lookup';

export const prerender = true;

export const GET: APIRoute = async () => {
  const all = await buildLookup(true);
  const products = Object.fromEntries(Object.entries(all).filter(([, v]) => v.kind === 'product'));
  return new Response(JSON.stringify(products), {
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
};
