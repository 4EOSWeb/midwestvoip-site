import type { CollectionEntry } from 'astro:content';
import { LINE_BUCKETS, lineBucket, type CatalogItem, type Facet } from './catalog-filters';
import { roles as roleList } from '~/config/nav';

export type Product = CollectionEntry<'products'>;
export type Category = Product['data']['category'];

interface CategoryMeta {
  path: string;
  label: string;
  title: string;
  description: string;
  h1: string;
  lead: string;
}

export const categoryMeta: Record<Category, CategoryMeta> = {
  desk: {
    path: 'ip-phones',
    label: 'IP phones',
    title: 'IP phones for business | Midwest VoIP, Fort Wayne',
    description:
      'Browse business IP desk phones, set up with your extensions and installed by our Fort Wayne team. Filter by who is using it, or use the phone finder.',
    h1: 'IP phones for every desk in your office',
    lead: 'Desk phones set up with your extensions and installed by our team. Not sure which one? Answer four questions.',
  },
  cordless: {
    path: 'cordless-phones',
    label: 'Cordless phones',
    title: 'Cordless and DECT phones for business | Midwest VoIP',
    description:
      'Cordless business phones for shop floors, warehouses and anyone who walks while they talk, installed and supported by Midwest VoIP.',
    h1: 'Cordless phones for people who move',
    lead: 'Handsets that connect to your phone system through a base station.',
  },
  conference: {
    path: 'conference-phones',
    label: 'Conference phones',
    title: 'Conference phones for business | Midwest VoIP, Fort Wayne',
    description:
      'Conference phones that pick up the whole table, set up and installed by Midwest VoIP in Fort Wayne. Compare the models we offer.',
    h1: 'Conference phones that hear the whole table',
    lead: 'Speakerphones for meeting rooms, set up with your phone system and tested before we leave.',
  },
  headset: {
    path: 'headsets',
    label: 'Headsets',
    title: 'Headsets for business phones | Midwest VoIP',
    description:
      'Headsets that work with your business phones, chosen and supported by Midwest VoIP.',
    h1: 'Headsets for your desk phones',
    lead: 'Corded, USB and Bluetooth headsets that work with the phones we install.',
  },
  paging: {
    path: 'paging-and-intercom',
    label: 'Paging and intercom',
    title: 'Paging, intercom and door phones | Midwest VoIP',
    description: 'Paging, intercom and door phones that connect to your business phone system.',
    h1: 'Paging, intercom and door phones',
    lead: 'Announce to a zone, talk to a door, or call the shop floor from any desk.',
  },
  network: {
    path: 'network-equipment',
    label: 'Network equipment',
    title: 'PoE switches and routers for business phones | Midwest VoIP',
    description: 'PoE switches and routers sized for business phone systems.',
    h1: 'Why your switch matters for phones',
    lead: 'A PoE switch powers phones through the network cable and keeps voice on its own lane.',
  },
};

export const categoryByPath = Object.fromEntries(
  (Object.keys(categoryMeta) as Category[]).map((c) => [categoryMeta[c].path, c]),
) as Record<string, Category>;

export const productHref = (p: Product): string =>
  `/products/${categoryMeta[p.data.category].path}/${p.id}`;

export const roleName = (id: string): string => roleList.find((r) => r.id === id)?.label ?? id;

const SCREEN_LABEL = {
  none: 'No screen',
  mono: 'Basic screen',
  color: 'Color screen',
  touch: 'Touchscreen',
} as const;

export function screenLabel(p: Product): string {
  const { display, displaySizeIn } = p.data.attributes;
  if (!display) return 'See specifications';
  const size = displaySizeIn ? ` (${displaySizeIn}")` : '';
  return `${SCREEN_LABEL[display]}${size}`;
}

export function lineKeysLabel(p: Product): string {
  const keys = p.data.attributes.lineKeys;
  return keys === undefined ? 'See specifications' : String(keys);
}

export function wirelessLabel(p: Product): string {
  const { wifi, bluetooth } = p.data.attributes;
  if (wifi && bluetooth) return 'Wi-Fi and Bluetooth';
  if (wifi) return 'Wi-Fi';
  if (bluetooth) return 'Bluetooth';
  const dongle = p.data.accessoryIds.some((id) => /bt40|wf40/.test(id));
  return dongle ? 'With USB dongle' : 'Wired only';
}

export const tierRank = { good: 0, better: 1, best: 2 } as const;

export function recommendedSort(a: Product, b: Product): number {
  const ta = a.data.tier ? tierRank[a.data.tier] : 9;
  const tb = b.data.tier ? tierRank[b.data.tier] : 9;
  if (ta !== tb) return ta - tb;
  if (a.data.mostChosen !== b.data.mostChosen) return a.data.mostChosen ? -1 : 1;
  return a.data.name.localeCompare(b.data.name, 'en', { numeric: true });
}

export function formatKb(kb: number | undefined): string {
  if (kb === undefined) return '';
  return kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${Math.round(kb)} KB`;
}

export function priceFor(p: Product): { mode: Product['data']['priceDisplay']; price?: number } {
  const { price, priceDisplay } = p.data;
  return price === undefined || priceDisplay === 'quote' || priceDisplay === 'included'
    ? { mode: price === undefined ? 'quote' : priceDisplay }
    : { mode: priceDisplay, price };
}

export const SCREEN_FACET_LABEL = { mono: 'Basic', color: 'Color', touch: 'Touchscreen' } as const;

export function toCatalogItems(products: Product[]): CatalogItem[] {
  return products.map((p, order) => {
    const a = p.data.attributes;
    const features = [
      a.wifi && 'wifi',
      a.bluetooth && 'bluetooth',
      a.usbHeadset && 'usb',
      a.gigabit && 'gigabit',
      a.video && 'video',
    ].filter((v): v is string => typeof v === 'string');
    const bucket = lineBucket(a.lineKeys);
    return {
      id: p.id,
      order,
      attrs: {
        role: [...p.data.roles],
        screen: a.display && a.display !== 'none' ? [a.display] : [],
        lines: bucket ? [bucket] : [],
        features,
        brand: [p.data.brand],
      },
      sort: {
        screen: a.displaySizeIn ?? 0,
        lines: a.lineKeys ?? 0,
        price: p.data.priceDisplay === 'exact' ? p.data.price : undefined,
      },
    };
  });
}

export function deskFacets(products: Product[]): Facet[] {
  const roleOptions = roleList
    .filter((r) => products.some((p) => p.data.roles.includes(r.id as never)))
    .map((r) => ({ value: r.id, label: r.label }));
  const brands = [...new Set(products.map((p) => p.data.brand))].map((b) => ({
    value: b,
    label: b,
  }));
  return [
    { key: 'role', label: 'Who is it for?', mode: 'or', options: roleOptions },
    {
      key: 'screen',
      label: 'Screen',
      mode: 'or',
      options: [
        { value: 'mono', label: 'Basic' },
        { value: 'color', label: 'Color' },
        { value: 'touch', label: 'Touchscreen' },
      ],
    },
    { key: 'lines', label: 'Line keys', mode: 'or', options: LINE_BUCKETS },
    {
      key: 'features',
      label: 'Features',
      mode: 'and',
      options: [
        { value: 'wifi', label: 'Wi-Fi built in' },
        { value: 'bluetooth', label: 'Bluetooth built in' },
        { value: 'usb', label: 'USB headset port' },
        { value: 'gigabit', label: 'Gigabit ports' },
        { value: 'video', label: 'Video calls' },
      ],
    },
    { key: 'brand', label: 'Brand', mode: 'or', options: brands },
  ];
}
