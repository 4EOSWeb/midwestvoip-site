import { track } from '~/lib/analytics';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import {
  canSortByPrice,
  countFor,
  filterItems,
  parseSelection,
  serializeSelection,
  sortItems,
  type CatalogItem,
  type Facet,
  type Selection,
  type SortKey,
} from '~/lib/catalog-filters';
import { announcement } from '~/lib/stores';

interface Props {
  facets: Facet[];
  items: CatalogItem[];
  noun: string;
  nounSingular: string;
  /** Facet shown as chips above the grid; the others live in the filter panel. */
  chipFacet: string;
  gridId: string;
}

const SORT_LABELS: Record<SortKey, string> = {
  recommended: 'Recommended',
  screen: 'Screen size',
  lines: 'Line keys',
  price: 'Price, low to high',
};

export default function CatalogFilters({
  facets,
  items,
  noun,
  nounSingular,
  chipFacet,
  gridId,
}: Props) {
  const [selection, setSelection] = useState<Selection>({});
  const [sort, setSort] = useState<SortKey>('recommended');
  const [mounted, setMounted] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const announceTimer = useRef<number>(0);

  const priceSort = useMemo(() => canSortByPrice(items), [items]);
  const chips = facets.find((f) => f.key === chipFacet);
  const panelFacets = facets.filter((f) => f.key !== chipFacet);

  const visible = useMemo(
    () => sortItems(filterItems(items, facets, selection), sort),
    [items, facets, selection, sort],
  );
  const activeCount = Object.values(selection).reduce((n, v) => n + v.length, 0);
  const panelActive = panelFacets.reduce((n, f) => n + (selection[f.key]?.length ?? 0), 0);

  useEffect(() => {
    const parsed = parseSelection(window.location.search, facets);
    setSelection(parsed.selection);
    setSort(parsed.sort);
    setMounted(true);
  }, [facets]);

  useEffect(() => {
    if (!mounted) return;
    const grid = document.getElementById(gridId);
    if (!grid) return;
    const shown = new Set(visible.map((v) => v.id));
    const nodes = new Map<string, HTMLElement>();
    grid
      .querySelectorAll<HTMLElement>('[data-product-id]')
      .forEach((el) => nodes.set(el.dataset.productId ?? '', el));
    const inset = grid.querySelector<HTMLElement>('[data-finder-inset]');
    const wanted: HTMLElement[] = [];
    for (const item of visible) {
      const el = nodes.get(item.id);
      if (!el) continue;
      el.hidden = false;
      wanted.push(el);
    }
    if (inset) {
      inset.hidden = visible.length === 0;
      wanted.splice(Math.min(4, wanted.length), 0, inset);
    }
    for (const [id, el] of nodes) if (!shown.has(id)) el.hidden = true;
    // Moving an element reconnects the islands inside it. An island that has not hydrated yet would
    // then hydrate twice in some browsers, so wait for hydration and only move when the order changes.
    let cancelled = false;
    const reorder = () => {
      if (cancelled) return;
      const inOrder = wanted.every((el, i) => grid.children[i] === el);
      if (inOrder) return;
      const rest = Array.from(grid.children).filter((el) => !wanted.includes(el as HTMLElement));
      for (const el of [...wanted, ...rest]) grid.appendChild(el);
    };
    const pending = Array.from(grid.querySelectorAll<HTMLElement>('astro-island[ssr]'));
    if (pending.length === 0) reorder();
    else {
      const needsMove = !wanted.every((el, i) => grid.children[i] === el);
      if (needsMove)
        void Promise.all(
          pending.map(
            (el) =>
              new Promise<void>((resolve) => {
                if (!el.hasAttribute('ssr')) resolve();
                else el.addEventListener('astro:hydrate', () => resolve(), { once: true });
              }),
          ),
        ).then(reorder);
    }

    const qs = serializeSelection(selection, sort);
    window.history.replaceState(
      null,
      '',
      `${window.location.pathname}${qs}${window.location.hash}`,
    );

    window.clearTimeout(announceTimer.current);
    announceTimer.current = window.setTimeout(() => {
      announcement.set(`Showing ${visible.length} of ${items.length} ${noun}`);
    }, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(announceTimer.current);
    };
  }, [visible, mounted, gridId, selection, sort, items.length, noun]);

  const toggle = (facet: Facet, value: string) => {
    track('filter_applied', { facet: facet.key });
    setSelection((cur) => {
      const have = cur[facet.key] ?? [];
      const next = have.includes(value) ? have.filter((v) => v !== value) : [...have, value];
      return { ...cur, [facet.key]: next };
    });
  };

  const clearAll = () => {
    setSelection({});
    setSort('recommended');
    queueMicrotask(() => {
      const first = root.current?.querySelector<HTMLElement>('.chip input:not(:disabled)');
      (first ?? root.current?.querySelector<HTMLElement>('button, select'))?.focus();
    });
  };

  const isDisabled = (facet: Facet, value: string) =>
    !(selection[facet.key] ?? []).includes(value) &&
    countFor(items, facets, selection, facet, value) === 0;

  const chip = (facet: Facet, value: string, label: string, type: 'checkbox') => {
    const checked = (selection[facet.key] ?? []).includes(value);
    const disabled = isDisabled(facet, value);
    return (
      <label
        class="chip"
        data-disabled={disabled ? 'true' : undefined}
        aria-disabled={disabled ? 'true' : undefined}
      >
        <input
          type={type}
          name={facet.key}
          value={value}
          checked={checked}
          disabled={disabled}
          onChange={() => toggle(facet, value)}
        />
        <span class="chip__mark">
          <span class="led" data-state="ok" data-size="md" aria-hidden="true" />
        </span>
        <span>{label}</span>
      </label>
    );
  };

  const sortKeys: SortKey[] = priceSort
    ? ['recommended', 'screen', 'lines', 'price']
    : ['recommended', 'screen', 'lines'];

  return (
    <div class="catalog-controls" ref={root} data-ready={mounted ? 'true' : undefined}>
      <div class="catalog-bar">
        {chips && (
          <fieldset class="chip-fieldset">
            <legend class="catalog-bar__legend">{chips.label}</legend>
            <div class="chip-group">
              {chips.options.map((o) => chip(chips, o.value, o.label, 'checkbox'))}
            </div>
          </fieldset>
        )}
        <div class="catalog-bar__tools">
          {panelFacets.length > 0 && (
            <button
              type="button"
              class="btn btn-secondary btn-small filter-open"
              onClick={() => dialog.current?.showModal()}
            >
              Filters{panelActive ? ` (${panelActive})` : ''}
            </button>
          )}
          <label class="sort-field">
            <span>Sort by</span>
            <select
              value={sort}
              onChange={(e) => setSort((e.currentTarget.value as SortKey) || 'recommended')}
            >
              {sortKeys.map((k) => (
                <option value={k}>{SORT_LABELS[k]}</option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <p class="catalog-count" data-testid="catalog-count">
        Showing <strong class="num">{visible.length}</strong> of{' '}
        <strong class="num">{items.length}</strong> {noun}
        {activeCount > 0 && (
          <>
            {' '}
            <button type="button" class="btn btn-text btn-small" onClick={clearAll}>
              Clear all
            </button>
          </>
        )}
      </p>

      {visible.length === 0 && (
        <div class="catalog-empty" role="note">
          <p>
            <strong>No {noun} match all of those.</strong> Remove a filter, or let us pick for you.
          </p>
          <div class="cluster">
            <button type="button" class="btn btn-secondary" onClick={clearAll}>
              Clear all filters
            </button>
            <a class="btn btn-primary" href="/phone-finder">
              Use the phone finder
            </a>
          </div>
        </div>
      )}

      {panelFacets.length > 0 && (
        <dialog class="filter-sheet" ref={dialog} aria-labelledby="filter-sheet-title">
          <div class="filter-sheet__head">
            <h2 id="filter-sheet-title" class="filter-sheet__title">
              Filters
            </h2>
            <button
              type="button"
              class="btn btn-text btn-small filter-close"
              onClick={() => dialog.current?.close()}
            >
              Close
            </button>
          </div>
          <div class="filter-sheet__body">
            {panelFacets.map((f) => (
              <fieldset class="filter-group">
                <legend>{f.label}</legend>
                <div class="chip-group">
                  {f.options.map((o) => chip(f, o.value, o.label, 'checkbox'))}
                </div>
              </fieldset>
            ))}
          </div>
          <div class="filter-sheet__foot">
            <button
              type="button"
              class="btn btn-text"
              onClick={clearAll}
              disabled={activeCount === 0}
            >
              Clear all
            </button>
            <button
              type="button"
              class="btn btn-primary filter-show"
              onClick={() => dialog.current?.close()}
            >
              Show {visible.length} {visible.length === 1 ? nounSingular : noun}
            </button>
          </div>
        </dialog>
      )}
    </div>
  );
}
