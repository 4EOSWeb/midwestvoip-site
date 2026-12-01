export type FacetMode = 'or' | 'and';

export interface FacetOption {
  value: string;
  label: string;
}

export interface Facet {
  key: string;
  label: string;
  mode: FacetMode;
  options: FacetOption[];
}

export interface CatalogItem {
  id: string;
  /** Position in the recommended order. */
  order: number;
  attrs: Record<string, string[]>;
  sort: { screen: number; lines: number; price?: number | undefined };
}

export type Selection = Record<string, string[]>;

export type SortKey = 'recommended' | 'screen' | 'lines' | 'price';

function matchesFacet(item: CatalogItem, facet: Facet, chosen: string[]): boolean {
  if (chosen.length === 0) return true;
  const have = item.attrs[facet.key] ?? [];
  return facet.mode === 'and'
    ? chosen.every((v) => have.includes(v))
    : chosen.some((v) => have.includes(v));
}

export function filterItems(
  items: CatalogItem[],
  facets: Facet[],
  selection: Selection,
): CatalogItem[] {
  return items.filter((item) => facets.every((f) => matchesFacet(item, f, selection[f.key] ?? [])));
}

/** How many phones would match if this option were chosen, with every other group unchanged. */
export function countFor(
  items: CatalogItem[],
  facets: Facet[],
  selection: Selection,
  facet: Facet,
  option: string,
): number {
  const current = selection[facet.key] ?? [];
  const next: Selection = {
    ...selection,
    [facet.key]: facet.mode === 'and' ? [...new Set([...current, option])] : [option],
  };
  return filterItems(items, facets, next).length;
}

export function sortItems(items: CatalogItem[], key: SortKey): CatalogItem[] {
  const copy = [...items];
  const byOrder = (a: CatalogItem, b: CatalogItem) => a.order - b.order;
  switch (key) {
    case 'screen':
      return copy.sort((a, b) => b.sort.screen - a.sort.screen || byOrder(a, b));
    case 'lines':
      return copy.sort((a, b) => b.sort.lines - a.sort.lines || byOrder(a, b));
    case 'price':
      return copy.sort(
        (a, b) => (a.sort.price ?? Infinity) - (b.sort.price ?? Infinity) || byOrder(a, b),
      );
    default:
      return copy.sort(byOrder);
  }
}

/** Price sorting is only offered when every phone shows an exact price. */
export function canSortByPrice(items: CatalogItem[]): boolean {
  return items.length > 0 && items.every((i) => i.sort.price !== undefined);
}

export function parseSelection(
  search: string,
  facets: Facet[],
): { selection: Selection; sort: SortKey } {
  const params = new URLSearchParams(search);
  const selection: Selection = {};
  for (const f of facets) {
    const raw = params.get(f.key);
    if (!raw) continue;
    const valid = raw.split(',').filter((v) => f.options.some((o) => o.value === v));
    if (valid.length) selection[f.key] = valid;
  }
  const s = params.get('sort');
  const sort: SortKey = s === 'screen' || s === 'lines' || s === 'price' ? s : 'recommended';
  return { selection, sort };
}

export function serializeSelection(selection: Selection, sort: SortKey): string {
  const params = new URLSearchParams();
  for (const [key, values] of Object.entries(selection)) {
    if (values.length) params.set(key, values.join(','));
  }
  if (sort !== 'recommended') params.set('sort', sort);
  const out = params.toString().replace(/%2C/g, ',');
  return out ? `?${out}` : '';
}

export const LINE_BUCKETS: FacetOption[] = [
  { value: 'few', label: 'Up to 6' },
  { value: 'some', label: '7 to 12' },
  { value: 'many', label: '13 or more' },
];

export function lineBucket(lineKeys: number | undefined): string | undefined {
  if (lineKeys === undefined) return undefined;
  return lineKeys <= 6 ? 'few' : lineKeys <= 12 ? 'some' : 'many';
}

/** Hide groups that cannot narrow anything: fewer than two options present in the data. */
export function usableFacets(facets: Facet[], items: CatalogItem[]): Facet[] {
  return facets
    .map((f) => ({
      ...f,
      options: f.options.filter((o) => items.some((i) => (i.attrs[f.key] ?? []).includes(o.value))),
    }))
    .filter((f) => f.options.length >= 2);
}
