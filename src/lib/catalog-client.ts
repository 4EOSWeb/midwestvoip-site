import type { FinderProduct } from './finder';
import type { LookupItem } from './lookup';
import { lookupKey } from './lookup-key';

const cache = new Map<string, Promise<unknown>>();

function load<T>(url: string): Promise<T> {
  let p = cache.get(url) as Promise<T> | undefined;
  if (!p) {
    p = fetch(url).then((r) => {
      if (!r.ok) throw new Error(`${url}: ${r.status}`);
      return r.json() as Promise<T>;
    });
    p.catch(() => cache.delete(url));
    cache.set(url, p);
  }
  return p;
}

export const loadCatalog = () => load<Record<string, LookupItem>>('/data/catalog.json');
export const loadCompareData = () => load<Record<string, LookupItem>>('/data/compare.json');
export const loadFinderProducts = () => load<FinderProduct[]>('/data/finder.json');
export { lookupKey };
