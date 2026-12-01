import { useStore } from '@nanostores/preact';
import { useEffect, useState } from 'preact/hooks';
import { Thumb } from '~/components/islands/shared';
import { loadCatalog } from '~/lib/catalog-client';
import type { LookupItem } from '~/lib/lookup';
import { clearCompare, compareIds, hydrateStores, toggleCompare } from '~/lib/stores';

export default function CompareTray() {
  const ids = useStore(compareIds);
  const [catalog, setCatalog] = useState<Record<string, LookupItem>>();
  const [open, setOpen] = useState(true);
  const [path, setPath] = useState('');

  useEffect(() => {
    hydrateStores();
    setPath(location.pathname);
  }, []);

  useEffect(() => {
    if (ids.length > 0 && !catalog) loadCatalog().then(setCatalog, () => undefined);
    if (ids.length === 0) setOpen(true);
  }, [ids.length]);

  useEffect(() => {
    if (!open || ids.length === 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, ids.length]);

  if (ids.length === 0 || path.startsWith('/compare')) return null;

  const href = `/compare?ids=${ids.join(',')}`;
  const ready = ids.length >= 2;

  if (!open) {
    return (
      <section class="compare-tray" data-collapsed="true" aria-label="Compare tray">
        <button type="button" class="btn btn-secondary btn-small" onClick={() => setOpen(true)}>
          {`Show compare tray (${ids.length})`}
        </button>
      </section>
    );
  }

  return (
    <section class="compare-tray" aria-label="Compare tray">
      <ul class="compare-tray__items">
        {ids.map((id) => {
          const item = catalog?.[id];
          const name = item?.name ?? id;
          return (
            <li key={id} class="compare-tray__item">
              <Thumb item={item} size={48} />
              <span class="compare-tray__name">{name}</span>
              <button
                type="button"
                class="compare-tray__remove"
                onClick={() => toggleCompare(id, name)}
                aria-label={`Remove ${name} from compare`}
              >
                <span aria-hidden="true">&times;</span>
              </button>
            </li>
          );
        })}
      </ul>
      <p class="compare-tray__count">{`${ids.length} of 3 chosen`}</p>
      <div class="compare-tray__actions">
        {ready ? (
          <a class="btn btn-primary btn-small" href={href}>
            {`Compare ${ids.length} phones`}
          </a>
        ) : (
          <button type="button" class="btn btn-primary btn-small" disabled>
            Compare 2 phones
          </button>
        )}
        <button type="button" class="btn btn-text btn-small" onClick={() => clearCompare()}>
          Clear
        </button>
        <button type="button" class="btn btn-text btn-small" onClick={() => setOpen(false)}>
          Hide tray
        </button>
      </div>
    </section>
  );
}
