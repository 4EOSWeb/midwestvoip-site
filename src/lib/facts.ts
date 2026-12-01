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
