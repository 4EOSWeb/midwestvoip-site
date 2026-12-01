import { getImage } from 'astro:assets';
import { getCollection } from 'astro:content';
import type { FinderProduct } from './finder';
import { priceFor, productHref } from './products';

export interface Thumb {
  src: string;
  width: number;
  height: number;
  alt: string;
}

export interface LookupItem {
  id: string;
  kind: 'product' | 'accessory';
  name: string;
  href: string;
  thumb?: Thumb;
  price?: number;
  priceDisplay: 'exact' | 'from' | 'included' | 'quote';
  tier?: string;
  bestFor?: string;
  summary?: string;
  specs?: { group: string; label: string; value: string }[];
}

async function thumbFor(
  image: ImageMetadata | undefined,
  alt: string,
  width: number,
): Promise<Thumb | undefined> {
  if (!image) return undefined;
  const w = Math.min(width, image.width);
  const out = await getImage({ src: image, width: w, format: 'webp' });
  return {
    src: out.src,
    width: w,
    height: Math.round((w * image.height) / image.width),
    alt,
  };
}

/** Every active product and accessory, in the lightweight shape the quote, compare and finder islands need. */
export async function buildLookup(withSpecs = false): Promise<Record<string, LookupItem>> {
  const out: Record<string, LookupItem> = {};
  const products = (await getCollection('products')).filter((p) => p.data.status === 'active');
  for (const p of products) {
    const { mode, price } = priceFor(p);
    const img = p.data.images[0];
    const thumb = await thumbFor(img?.src, img?.alt ?? '', 160);
    out[p.id] = {
      id: p.id,
      kind: 'product',
      name: p.data.name,
      href: productHref(p),
      ...(thumb ? { thumb } : {}),
      ...(price !== undefined ? { price } : {}),
      priceDisplay: mode,
      ...(p.data.tier ? { tier: p.data.tier } : {}),
      bestFor: p.data.bestFor,
      ...(withSpecs ? { summary: p.data.summary, specs: p.data.specs } : {}),
    };
  }
  const accessories = await getCollection('accessories');
  for (const a of accessories) {
    const thumb = await thumbFor(a.data.image, a.data.name, 160);
    out[`accessory:${a.id}`] = {
      id: a.id,
      kind: 'accessory',
      name: a.data.name,
      href: `/products/accessories#acc-${a.id}`,
      ...(thumb ? { thumb } : {}),
      ...(a.data.price !== undefined ? { price: a.data.price } : {}),
      priceDisplay: a.data.priceDisplay,
      bestFor: a.data.reason,
    };
  }
  return out;
}

export async function buildFinderProducts(): Promise<FinderProduct[]> {
  const products = (await getCollection('products')).filter((p) => p.data.status === 'active');
  return products.map((p) => ({
    id: p.id,
    name: p.data.name,
    category: p.data.category,
    tier: p.data.tier,
    mostChosen: p.data.mostChosen,
    bestFor: p.data.bestFor,
    roles: p.data.roles,
    platforms: p.data.platforms,
    needsPowerSupplyWithoutPoe: p.data.needsPowerSupplyWithoutPoe,
    powerSupplyId: p.data.powerSupplyId,
    expansionModuleId: p.data.expansionModuleId,
    accessoryIds: p.data.accessoryIds,
    attributes: p.data.attributes,
  }));
}
