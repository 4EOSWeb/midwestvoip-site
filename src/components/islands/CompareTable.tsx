import { useStore } from '@nanostores/preact';
import { useEffect, useMemo, useState } from 'preact/hooks';
import AddToQuote from '~/components/islands/AddToQuote';
import { Thumb, priceText } from '~/components/islands/shared';
import { loadCompareData } from '~/lib/catalog-client';
import type { LookupItem } from '~/lib/lookup';
import { announcement, compareIds, hydrateStores, toggleCompare } from '~/lib/stores';

interface Row {
  group: string;
  label: string;
  values: (string | undefined)[];
  differs: boolean;
}

const norm = (v: string | undefined) => (v ?? '').trim().toLowerCase();

export function buildRows(items: LookupItem[]): Row[] {
  const order: string[] = [];
  const cells = new Map<string, { group: string; label: string; values: (string | undefined)[] }>();
  items.forEach((item, col) => {
    for (const s of item.specs ?? []) {
      const key = `${s.group}\u0000${s.label}`;
      if (!cells.has(key)) {
        order.push(key);
        cells.set(key, { group: s.group, label: s.label, values: items.map(() => undefined) });
      }
      const cell = cells.get(key);
      if (cell) cell.values[col] = s.value;
    }
  });
  return order.map((key) => {
    const c = cells.get(key) as NonNullable<ReturnType<typeof cells.get>>;
    const first = norm(c.values[0]);
    return { ...c, differs: c.values.some((v) => norm(v) !== first) };
  });
}

export default function CompareTable() {
  const ids = useStore(compareIds);
  const [data, setData] = useState<Record<string, LookupItem>>();
  const [failed, setFailed] = useState(false);
  const [diffOnly, setDiffOnly] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    hydrateStores();
    setReady(true);
    loadCompareData().then(setData, () => setFailed(true));
  }, []);

  useEffect(() => {
    if (!ready) return;
    const qs = ids.length ? `?ids=${ids.join(',')}` : '';
    history.replaceState(null, '', `${location.pathname}${qs}`);
  }, [ids, ready]);

  const items = useMemo(
    () => (data ? ids.map((id) => data[id]).filter((x): x is LookupItem => Boolean(x)) : []),
    [data, ids],
  );
  const rows = useMemo(() => buildRows(items), [items]);
  const visible = diffOnly ? rows.filter((r) => r.differs) : rows;
  const groups = [...new Set(visible.map((r) => r.group))];

  if (failed) {
    return (
      <p class="compare-empty">
        We couldn't load the comparison. Reload the page, or{' '}
        <a href="/products/ip-phones">browse the phones</a>.
      </p>
    );
  }

  if (!ready || (ids.length > 0 && !data)) {
    return <div class="compare-skeleton" aria-busy="true" />;
  }

  if (items.length < 2) {
    return (
      <div class="compare-empty">
        <p class="compare-empty__title">Pick two or three phones to compare.</p>
        <p>
          {items.length === 1
            ? `${items[0]?.name} is selected. Choose one or two more.`
            : 'Use the Compare button on any phone.'}
        </p>
        <a class="btn btn-primary" href="/products/ip-phones">
          Browse IP phones
        </a>
      </div>
    );
  }

  const differCount = rows.filter((r) => r.differs).length;

  return (
    <div class="compare">
      <div class="compare-bar">
        <label class="switch">
          <input
            type="checkbox"
            checked={diffOnly}
            onChange={(e) => {
              const on = (e.currentTarget as HTMLInputElement).checked;
              setDiffOnly(on);
              announcement.set(
                on
                  ? `Showing only the ${differCount} rows that differ.`
                  : `Showing all ${rows.length} rows.`,
              );
            }}
          />
          <span>Show only differences</span>
        </label>
        {ids.length < 3 && (
          <a class="btn btn-text btn-small" href="/products/ip-phones">
            Add another phone
          </a>
        )}
      </div>
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- keyboard users must be able to scroll the table */}
      <div class="compare-scroll" role="region" aria-label="Phone comparison table" tabIndex={0}>
        <table class="compare-table" data-cols={items.length}>
          <thead>
            <tr>
              <th scope="col" class="compare-corner">
                <span class="visually-hidden">Specification</span>
              </th>
              {items.map((item) => (
                <th key={item.id} scope="col" class="compare-head">
                  <Thumb item={item} size={112} />
                  <a class="compare-head__name" href={item.href}>
                    {item.name}
                  </a>
                  <span class="compare-head__price">{priceText(item)}</span>
                  <span class="compare-head__actions">
                    <AddToQuote id={item.id} name={item.name} small />
                    <button
                      type="button"
                      class="btn btn-text btn-small"
                      onClick={() => toggleCompare(item.id, item.name)}
                    >
                      Remove<span class="visually-hidden"> {item.name} from compare</span>
                    </button>
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          {groups.map((g) => (
            <tbody key={g}>
              <tr class="compare-group">
                <th scope="colgroup" colSpan={items.length + 1}>
                  {g}
                </th>
              </tr>
              {visible
                .filter((r) => r.group === g)
                .map((r) => (
                  <tr key={r.label} data-differs={r.differs ? 'true' : undefined}>
                    <th scope="row">{r.label}</th>
                    {r.values.map((v, i) => (
                      <td key={items[i]?.id}>
                        {v ?? (
                          <>
                            <span aria-hidden="true">&ndash;</span>
                            <span class="visually-hidden">Not listed</span>
                          </>
                        )}
                        {r.differs && <span class="visually-hidden"> (differs)</span>}
                      </td>
                    ))}
                  </tr>
                ))}
            </tbody>
          ))}
        </table>
      </div>
      {diffOnly && visible.length === 0 && (
        <p class="compare-empty">These phones list the same specs.</p>
      )}
    </div>
  );
}
