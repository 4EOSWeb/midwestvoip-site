import { isToken } from '~/config/site';

/** "{{VERIFY: sales email}}" becomes "sales email"; ordinary strings pass through unchanged. */
export function tokenNote(value: string): string {
  const m = /\{\{VERIFY:?\s*([^}]*)\}\}/.exec(value);
  return m ? (m[1]?.trim() ?? 'value') : value;
}

export { isToken };

export function telHref(e164: string): string {
  return `tel:${e164}`;
}

export function mapsHref(address: {
  street: string;
  city: string;
  region: string;
  postalCode: string;
}): string {
  const q = encodeURIComponent(
    `${address.street}, ${address.city}, ${address.region} ${address.postalCode}`,
  );
  return `https://www.google.com/maps/search/?api=1&query=${q}`;
}

export type TextPart = { text: string; note?: undefined } | { text: string; note: string };

/** Splits copy around {{VERIFY: ...}} tokens so each one can render as a flagged placeholder. */
export function splitTokens(value: string): TextPart[] {
  const parts: TextPart[] = [];
  const re = /\{\{VERIFY:?\s*([^}]*)\}\}/g;
  let last = 0;
  for (const m of value.matchAll(re)) {
    if (m.index > last) parts.push({ text: value.slice(last, m.index) });
    const note = (m[1] ?? '').trim() || 'value';
    parts.push({ text: note, note });
    last = m.index + m[0].length;
  }
  if (last < value.length) parts.push({ text: value.slice(last) });
  return parts;
}

export function stripTokens(value: string): string {
  return value.replace(/\s*\{\{VERIFY:?[^}]*\}\}/g, '').trim();
}
