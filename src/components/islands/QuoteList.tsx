import { useStore } from '@nanostores/preact';
import { useEffect, useMemo, useState } from 'preact/hooks';
import { Thumb, priceText } from '~/components/islands/shared';
import { loadCatalog, lookupKey } from '~/lib/catalog-client';
import type { LookupItem } from '~/lib/lookup';
import {
  QTY_MAX,
  announcement,
  hydrateStores,
  quote,
  removeFromQuote,
  setPortingNumbers,
  setQuoteQty,
  toggleService,
  addToQuote,
  type QuoteService,
} from '~/lib/stores';

const SERVICES: { id: QuoteService; label: string; hint: string }[] = [
  {
    id: 'install',
    label: 'Installation and configuration',
    hint: 'We set up and test every phone.',
  },
  { id: 'porting', label: 'Number porting', hint: 'Keep your current phone numbers.' },
  { id: 'network-check', label: 'Network check', hint: 'We review your switches and internet.' },
  { id: 'training', label: 'Staff training', hint: 'A walkthrough for your team.' },
  { id: 'support-plan', label: 'Support plan', hint: 'Ongoing help after you switch.' },
];

const ID_PATTERN = /^[a-z0-9][a-z0-9-]{0,59}$/;

export default function QuoteList() {
  const state = useStore(quote);
  const [catalog, setCatalog] = useState<Record<string, LookupItem>>();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    hydrateStores();
    setReady(true);
    loadCatalog().then(setCatalog, () => setCatalog({}));
  }, []);

  useEffect(() => {
    if (!ready || !catalog) return;
    const params = new URLSearchParams(location.search);
    const add = params.get('add');
    if (!add) return;
    const kind = params.get('kind') === 'accessory' ? 'accessory' : 'product';
    const item = catalog[lookupKey(kind, add)];
    if (ID_PATTERN.test(add) && item) addToQuote(add, kind, item.name, 1, 'link');
    params.delete('add');
    params.delete('kind');
    const qs = params.toString();
    history.replaceState(null, '', `${location.pathname}${qs ? `?${qs}` : ''}`);
  }, [ready, catalog]);

  const phoneTotal = state.lines.filter((l) => l.kind === 'product').reduce((n, l) => n + l.qty, 0);

  useEffect(() => {
    const desks = document.getElementById('f-desks') as HTMLInputElement | null;
    if (!desks) return;
    if (!desks.dataset.bound) {
      desks.dataset.bound = 'true';
      desks.addEventListener('input', () => {
        desks.dataset.touched = 'true';
      });
    }
    if (desks.dataset.touched !== 'true' && phoneTotal > 0) desks.value = String(phoneTotal);
  }, [phoneTotal, ready]);

  const rows = useMemo(
    () =>
      state.lines.map((l) => ({
        line: l,
        item: catalog?.[lookupKey(l.kind, l.id)],
      })),
    [state.lines, catalog],
  );

  const subtotal = useMemo(() => {
    if (rows.length === 0 || !catalog) return undefined;
    let sum = 0;
    for (const { line, item } of rows) {
      if (!item || item.priceDisplay !== 'exact' || item.price === undefined) return undefined;
      sum += item.price * line.qty;
    }
    return sum;
  }, [rows, catalog]);

  if (!ready) return <div class="quote-skeleton" aria-busy="true" />;

  const itemsJson = JSON.stringify(
    state.lines.map((l) => ({ id: l.id, kind: l.kind, qty: l.qty })),
  );

  return (
    <div class="quote-list">
      <input type="hidden" name="items" value={itemsJson} form="quote-form" />
      {state.finder && Object.keys(state.finder).length > 0 && (
        <input
          type="hidden"
          name="finderAnswers"
          value={JSON.stringify(state.finder)}
          form="quote-form"
        />
      )}

      <section aria-labelledby="quote-lines-title">
        <h2 id="quote-lines-title" class="quote-h2">
          Your phones and accessories
        </h2>
        {rows.length === 0 ? (
          <div class="quote-empty">
            <p class="quote-empty__title">Your quote list is empty.</p>
            <p>
              Add phones as you browse, or describe what you need in the notes. You can also choose
              a service below and we will recommend the phones.
            </p>
            <div class="quote-empty__actions">
              <a class="btn btn-primary" href="/products/ip-phones">
                Browse IP phones
              </a>
              <a class="btn btn-secondary" href="/phone-finder">
                Let the phone finder pick
              </a>
            </div>
          </div>
        ) : (
          <>
            <ul class="quote-lines">
              {rows.map(({ line, item }) => {
                const name = item?.name ?? line.id;
                return (
                  <li key={`${line.kind}:${line.id}`} class="quote-line">
                    <Thumb item={item} size={72} />
                    <div class="quote-line__info">
                      <a class="quote-line__name" href={item?.href ?? '/products/ip-phones'}>
                        {name}
                      </a>
                      {line.kind === 'accessory' && <span class="quote-line__tag">Accessory</span>}
                      <span class="quote-line__price">{priceText(item)}</span>
                    </div>
                    <div class="quote-line__qty">
                      <div class="stepper" role="group" aria-label={`Quantity of ${name}`}>
                        <button
                          type="button"
                          class="stepper-btn"
                          disabled={line.qty <= 1}
                          aria-label={`Decrease quantity of ${name}`}
                          onClick={() => {
                            setQuoteQty(line.id, line.kind, line.qty - 1);
                            announcement.set(`${name}, quantity ${line.qty - 1}.`);
                          }}
                        >
                          <span aria-hidden="true">&minus;</span>
                        </button>
                        <input
                          class="stepper-input"
                          type="number"
                          inputMode="numeric"
                          min={1}
                          max={QTY_MAX}
                          value={line.qty}
                          aria-label={`Quantity of ${name}, type a number`}
                          onInput={(e) => {
                            const n = Math.floor(
                              Number((e.currentTarget as HTMLInputElement).value),
                            );
                            if (Number.isFinite(n) && n >= 1) setQuoteQty(line.id, line.kind, n);
                          }}
                          onBlur={(e) => {
                            (e.currentTarget as HTMLInputElement).value = String(
                              quote
                                .get()
                                .lines.find((x) => x.id === line.id && x.kind === line.kind)?.qty ??
                                1,
                            );
                          }}
                        />
                        <button
                          type="button"
                          class="stepper-btn"
                          disabled={line.qty >= QTY_MAX}
                          aria-label={`Increase quantity of ${name}`}
                          onClick={() => {
                            setQuoteQty(line.id, line.kind, line.qty + 1);
                            announcement.set(`${name}, quantity ${line.qty + 1}.`);
                          }}
                        >
                          <span aria-hidden="true">+</span>
                        </button>
                      </div>
                      <button
                        type="button"
                        class="btn btn-text btn-small"
                        onClick={() => removeFromQuote(line.id, line.kind, name)}
                      >
                        Remove<span class="visually-hidden"> {name}</span>
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
            {subtotal !== undefined && (
              <p class="quote-subtotal">
                {`Estimated subtotal: $${subtotal.toLocaleString('en-US')}. Your itemized quote has the final price.`}
              </p>
            )}
            <p>
              <a href="/products/ip-phones">Add more phones</a>
            </p>
          </>
        )}
      </section>

      <fieldset class="quote-services">
        <legend class="quote-h2">Services you want quoted</legend>
        <div class="quote-services__list">
          {SERVICES.map((s) => {
            const on = state.services.includes(s.id);
            return (
              <div key={s.id} class="quote-service">
                {/* eslint-disable-next-line jsx-a11y/label-has-associated-control -- label text comes from {s.label} */}
                <label class="check">
                  <input
                    type="checkbox"
                    name="services"
                    value={s.id}
                    form="quote-form"
                    checked={on}
                    onChange={(e) =>
                      toggleService(s.id, (e.currentTarget as HTMLInputElement).checked)
                    }
                  />
                  <span>
                    <span class="check__label">{s.label}</span>
                    <span class="check__hint">{s.hint}</span>
                  </span>
                </label>
                {s.id === 'porting' && on && (
                  <label class="quote-porting">
                    <span>How many numbers?</span>
                    <input
                      class="field__control"
                      type="number"
                      name="portingNumbers"
                      form="quote-form"
                      inputMode="numeric"
                      min={1}
                      max={1000}
                      value={state.portingNumbers ?? ''}
                      onInput={(e) => {
                        const v = (e.currentTarget as HTMLInputElement).value;
                        setPortingNumbers(v === '' ? undefined : Number(v));
                      }}
                    />
                  </label>
                )}
              </div>
            );
          })}
        </div>
      </fieldset>
    </div>
  );
}
