import { describe, expect, it } from 'vitest';
import {
  canSortByPrice,
  countFor,
  filterItems,
  lineBucket,
  parseSelection,
  serializeSelection,
  sortItems,
  usableFacets,
  type CatalogItem,
  type Facet,
} from '~/lib/catalog-filters';

const facets: Facet[] = [
  {
    key: 'role',
    label: 'Who',
    mode: 'or',
    options: [
      { value: 'office', label: 'Office' },
      { value: 'manager', label: 'Manager' },
    ],
  },
  {
    key: 'features',
    label: 'Features',
    mode: 'and',
    options: [
      { value: 'wifi', label: 'Wi-Fi' },
      { value: 'bt', label: 'Bluetooth' },
    ],
  },
];

const item = (
  id: string,
  order: number,
  role: string[],
  features: string[],
  screen = 0,
  lines = 0,
): CatalogItem => ({
  id,
  order,
  attrs: { role, features },
  sort: { screen, lines },
});

const items = [
  item('a', 0, ['office'], [], 2.3, 3),
  item('b', 1, ['office', 'manager'], ['wifi'], 4.3, 10),
  item('c', 2, ['manager'], ['wifi', 'bt'], 7, 29),
];

describe('filterItems', () => {
  it('ORs within a group and ANDs across groups', () => {
    expect(filterItems(items, facets, { role: ['office', 'manager'] }).map((i) => i.id)).toEqual([
      'a',
      'b',
      'c',
    ]);
    expect(
      filterItems(items, facets, { role: ['manager'], features: ['wifi'] }).map((i) => i.id),
    ).toEqual(['b', 'c']);
  });

  it('ANDs within a feature group', () => {
    expect(filterItems(items, facets, { features: ['wifi', 'bt'] }).map((i) => i.id)).toEqual([
      'c',
    ]);
  });

  it('returns everything with no selection', () => {
    expect(filterItems(items, facets, {})).toHaveLength(3);
  });
});

describe('countFor', () => {
  it('counts what an option would leave, so zero options can be disabled', () => {
    expect(countFor(items, facets, { role: ['office'] }, facets[1]!, 'bt')).toBe(0);
    expect(countFor(items, facets, {}, facets[1]!, 'wifi')).toBe(2);
    expect(countFor(items, facets, { features: ['wifi'] }, facets[1]!, 'bt')).toBe(1);
    expect(countFor(items, facets, { role: ['office'] }, facets[0]!, 'manager')).toBe(2);
  });
});

describe('sortItems', () => {
  it('sorts by screen, lines and recommended order', () => {
    expect(sortItems(items, 'screen').map((i) => i.id)).toEqual(['c', 'b', 'a']);
    expect(sortItems(items, 'lines').map((i) => i.id)).toEqual(['c', 'b', 'a']);
    expect(sortItems([...items].reverse(), 'recommended').map((i) => i.id)).toEqual([
      'a',
      'b',
      'c',
    ]);
  });

  it('only allows price sorting when every phone has an exact price', () => {
    expect(canSortByPrice(items)).toBe(false);
    expect(canSortByPrice(items.map((i) => ({ ...i, sort: { ...i.sort, price: 100 } })))).toBe(
      true,
    );
  });
});

describe('url state', () => {
  it('round-trips and ignores unknown values', () => {
    const qs = serializeSelection({ role: ['office', 'manager'], features: ['wifi'] }, 'lines');
    expect(qs).toBe('?role=office,manager&features=wifi&sort=lines');
    const parsed = parseSelection(qs, facets);
    expect(parsed.selection).toEqual({ role: ['office', 'manager'], features: ['wifi'] });
    expect(parsed.sort).toBe('lines');
    expect(parseSelection('?role=bogus&sort=nope', facets)).toEqual({
      selection: {},
      sort: 'recommended',
    });
    expect(serializeSelection({}, 'recommended')).toBe('');
  });
});

describe('helpers', () => {
  it('buckets line keys', () => {
    expect([2, 3, 6, 8, 10, 29].map(lineBucket)).toEqual([
      'few',
      'few',
      'few',
      'some',
      'some',
      'many',
    ]);
    expect(lineBucket(undefined)).toBeUndefined();
  });

  it('drops groups with fewer than two present options', () => {
    const f = usableFacets(facets, [
      item('a', 0, ['office'], ['wifi']),
      item('b', 1, ['office'], ['wifi']),
    ]);
    expect(f).toEqual([]);
    expect(usableFacets(facets, items).map((x) => x.key)).toEqual(['role', 'features']);
  });
});
