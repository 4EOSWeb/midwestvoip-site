import { getCollection } from 'astro:content';
import { phoneTypes, roles, type PhoneType, type Role } from '~/config/nav';

export type Category = NonNullable<PhoneType['category']>;

export async function getActiveProducts() {
  return (await getCollection('products')).filter((p) => p.data.status === 'active');
}

export async function getCategoryCounts(): Promise<Record<Category, number>> {
  const counts: Record<Category, number> = {
    desk: 0,
    cordless: 0,
    conference: 0,
    headset: 0,
    paging: 0,
    network: 0,
  };
  for (const p of await getActiveProducts()) counts[p.data.category] += 1;
  return counts;
}

export async function getNavPhoneTypes(): Promise<(PhoneType & { count?: number })[]> {
  const counts = await getCategoryCounts();
  return phoneTypes
    .filter((t) => !t.category || counts[t.category] > 0)
    .map((t) => (t.category ? { ...t, count: counts[t.category] } : t));
}

/** Roles whose own catalog has no products send visitors to the phone finder instead of a missing page. */
export async function getNavRoles(): Promise<Role[]> {
  const counts = await getCategoryCounts();
  return roles.map((r) => {
    if (r.catalog === 'cordless' && counts.cordless === 0)
      return { ...r, href: `/phone-finder?r=${r.id}` };
    if (r.catalog === 'conference' && counts.conference === 0)
      return { ...r, href: `/phone-finder?r=${r.id}` };
    return r;
  });
}
