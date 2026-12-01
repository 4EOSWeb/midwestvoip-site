import { useState } from 'preact/hooks';

export interface GuideDoc {
  title: string;
  href: string;
  kind: string;
  sizeKb?: number;
}

export interface GuideEntry {
  id: string;
  name: string;
  brand: string;
  docs: GuideDoc[];
}

interface Props {
  entries: GuideEntry[];
}

export default function GuideSearch({ entries }: Props) {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const shown = q
    ? entries.filter((e) => `${e.brand} ${e.name}`.toLowerCase().includes(q))
    : entries;

  return (
    <div class="guide-search">
      <div class="field">
        <label class="field__label" htmlFor="guide-q">
          Search by brand or model
        </label>
        <input
          id="guide-q"
          class="field__control"
          type="search"
          autocomplete="off"
          placeholder="For example, T46"
          value={query}
          onInput={(e) => setQuery(e.currentTarget.value)}
        />
      </div>
      <p class="guide-search__count" role="status">
        {q ? `${shown.length} of ${entries.length} phones match.` : `${entries.length} phones.`}
      </p>
      {shown.length === 0 ? (
        <p>
          No match. Call us at the number above and tell us the model on the back of your phone.
        </p>
      ) : (
        <ul class="guide-list">
          {shown.map((e) => (
            <li key={e.id} class="guide-list__row">
              <span class="guide-list__name">{e.name}</span>
              {e.docs.length > 0 ? (
                <span class="guide-list__docs">
                  {e.docs.map((d) => (
                    <a key={d.href} href={d.href}>
                      {d.title}
                      <span class="guide-list__meta">
                        {' '}
                        (PDF{d.sizeKb ? `, ${Math.round(d.sizeKb)} KB` : ''})
                      </span>
                    </a>
                  ))}
                </span>
              ) : (
                <span class="guide-list__none">Guide coming soon. Call us for help.</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
