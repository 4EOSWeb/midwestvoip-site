import { useStore } from '@nanostores/preact';
import { useEffect, useState } from 'preact/hooks';
import { COMPARE_MAX, compareIds, hydrateStores, toggleCompare } from '~/lib/stores';

interface Props {
  id: string;
  name: string;
}

export default function CompareToggle({ id, name }: Props) {
  const ids = useStore(compareIds);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    hydrateStores();
    setReady(true);
  }, []);

  const on = ids.includes(id);
  const full = !on && ids.length >= COMPARE_MAX;
  const hintId = `compare-hint-${id}`;

  if (!ready) {
    return (
      <button
        type="button"
        class="btn btn-text btn-small compare-toggle"
        disabled
        aria-label={`Compare ${name}`}
      >
        Compare
      </button>
    );
  }

  return (
    <span class="compare-wrap">
      <button
        type="button"
        class="btn btn-text btn-small compare-toggle"
        aria-pressed={on}
        aria-describedby={full ? hintId : undefined}
        aria-disabled={full ? 'true' : undefined}
        data-full={full ? 'true' : undefined}
        onClick={() => {
          if (!full) toggleCompare(id, name);
        }}
      >
        <span class="compare-box" aria-hidden="true" data-on={on ? 'true' : undefined} />
        {on ? 'Comparing' : 'Compare'}
        <span class="visually-hidden"> {name}</span>
      </button>
      {full && (
        <span id={hintId} class="compare-hint">
          You can compare up to 3 phones.
        </span>
      )}
    </span>
  );
}
