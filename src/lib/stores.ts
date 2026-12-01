import { atom, computed, map } from 'nanostores';
import { track } from '~/lib/analytics';

export type QuoteLine = { id: string; kind: 'product' | 'accessory'; qty: number; note?: string };
export type QuoteService = 'install' | 'porting' | 'network-check' | 'training' | 'support-plan';
export type QuoteState = {
  lines: QuoteLine[];
  services: QuoteService[];
  portingNumbers?: number;
  finder?: Record<string, string>;
  updatedAt: string;
};

export const QUOTE_KEY = 'mv-quote-v1';
export const COMPARE_KEY = 'mv-compare-v1';
export const COMPARE_MAX = 3;
export const QTY_MAX = 500;
const SERVICES: readonly QuoteService[] = [
  'install',
  'porting',
  'network-check',
  'training',
  'support-plan',
];

const emptyQuote = (): QuoteState => ({
  lines: [],
  services: [],
  updatedAt: new Date(0).toISOString(),
});

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

/** Accepts anything that was stored and returns a safe state; never throws. */
export function sanitizeQuote(raw: unknown): QuoteState {
  if (!isRecord(raw)) return emptyQuote();
  const lines: QuoteLine[] = [];
  if (Array.isArray(raw.lines)) {
    for (const l of raw.lines) {
      if (
        !isRecord(l) ||
        typeof l.id !== 'string' ||
        (l.kind !== 'product' && l.kind !== 'accessory')
      )
        continue;
      const qty = Math.min(QTY_MAX, Math.max(1, Math.floor(Number(l.qty)) || 1));
      lines.push({
        id: l.id,
        kind: l.kind,
        qty,
        ...(typeof l.note === 'string' ? { note: l.note.slice(0, 300) } : {}),
      });
    }
  }
  const services = Array.isArray(raw.services)
    ? (raw.services.filter((s): s is QuoteService =>
        SERVICES.includes(s as QuoteService),
      ) as QuoteService[])
    : [];
  const state: QuoteState = {
    lines,
    services: [...new Set(services)],
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date(0).toISOString(),
  };
  if (typeof raw.portingNumbers === 'number' && raw.portingNumbers >= 0) {
    state.portingNumbers = Math.floor(raw.portingNumbers);
  }
  if (isRecord(raw.finder)) {
    const finder: Record<string, string> = {};
    for (const [k, v] of Object.entries(raw.finder))
      if (typeof v === 'string') finder[k] = v.slice(0, 80);
    state.finder = finder;
  }
  return state;
}

function readJson(key: string): unknown {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as unknown) : undefined;
  } catch {
    return undefined;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Private mode or full storage: the list still works for this page view.
  }
}

/**
 * The quote store starts empty on the server and on first client render, then hydrates from storage
 * once, so server and client markup agree. Call `hydrateStores()` from any island that reads them.
 */
export const quote = map<QuoteState>(emptyQuote());
export const compareIds = atom<string[]>([]);
/** Polite live-region message for assistive tech. */
export const announcement = atom<string>('');

let hydrated = false;

export function hydrateStores(): void {
  if (hydrated || typeof window === 'undefined') return;
  hydrated = true;
  quote.set(sanitizeQuote(readJson(QUOTE_KEY)));
  const ids = readJson(COMPARE_KEY);
  const fromUrl = new URLSearchParams(location.search).get('ids');
  const list = fromUrl ? fromUrl.split(',') : Array.isArray(ids) ? ids : [];
  compareIds.set(
    [
      ...new Set(
        list.filter((x): x is string => typeof x === 'string' && /^[a-z0-9-]{1,60}$/.test(x)),
      ),
    ].slice(0, COMPARE_MAX),
  );
  quote.listen((state) => writeJson(QUOTE_KEY, state));
  compareIds.listen((ids2) => writeJson(COMPARE_KEY, ids2));
  window.addEventListener('storage', (e) => {
    if (e.key === QUOTE_KEY) quote.set(sanitizeQuote(readJson(QUOTE_KEY)));
    if (e.key === COMPARE_KEY && Array.isArray(readJson(COMPARE_KEY))) {
      compareIds.set((readJson(COMPARE_KEY) as string[]).slice(0, COMPARE_MAX));
    }
  });
}

export const quoteCount = computed(quote, (q) => q.lines.reduce((n, l) => n + l.qty, 0));

const touch = (state: QuoteState, patch: Partial<QuoteState>): QuoteState => ({
  ...state,
  ...patch,
  updatedAt: new Date().toISOString(),
});

export function addToQuote(
  id: string,
  kind: QuoteLine['kind'],
  displayName: string,
  qty = 1,
  source = 'product',
): void {
  const state = quote.get();
  const add = Math.min(QTY_MAX, Math.max(1, Math.floor(qty)));
  const existing = state.lines.find((l) => l.id === id && l.kind === kind);
  const lines = existing
    ? state.lines.map((l) => (l === existing ? { ...l, qty: Math.min(QTY_MAX, l.qty + add) } : l))
    : [...state.lines, { id, kind, qty: add }];
  const fresh = state.lines.length === 0 && state.services.length === 0;
  quote.set(touch(state, { lines, ...(fresh ? { services: ['install' as const] } : {}) }));
  track('quote_item_added', { item_id: id, kind, source });
  const total = quoteCount.get();
  announcement.set(
    `${displayName} added to your quote list. ${total} ${total === 1 ? 'item' : 'items'} in total.`,
  );
}

export function setQuoteQty(id: string, kind: QuoteLine['kind'], qty: number): void {
  const state = quote.get();
  const lines = state.lines
    .map((l) =>
      l.id === id && l.kind === kind ? { ...l, qty: Math.min(QTY_MAX, Math.floor(qty)) } : l,
    )
    .filter((l) => l.qty > 0);
  quote.set(touch(state, { lines }));
}

export function removeFromQuote(id: string, kind: QuoteLine['kind'], displayName: string): void {
  const state = quote.get();
  quote.set(touch(state, { lines: state.lines.filter((l) => !(l.id === id && l.kind === kind)) }));
  const total = quoteCount.get();
  announcement.set(
    `${displayName} removed from your quote list. ${total} ${total === 1 ? 'item' : 'items'} in total.`,
  );
}

export function setLineNote(id: string, kind: QuoteLine['kind'], note: string): void {
  const state = quote.get();
  quote.set(
    touch(state, {
      lines: state.lines.map((l) =>
        l.id === id && l.kind === kind ? { ...l, note: note.slice(0, 300) } : l,
      ),
    }),
  );
}

export function toggleService(service: QuoteService, on: boolean): void {
  const state = quote.get();
  const services = on
    ? [...new Set([...state.services, service])]
    : state.services.filter((s) => s !== service);
  quote.set(touch(state, { services }));
}

export function setPortingNumbers(n: number | undefined): void {
  const next = touch(quote.get(), {});
  if (n === undefined) delete next.portingNumbers;
  else next.portingNumbers = Math.max(0, Math.floor(n));
  quote.set(next);
}

export function setFinderAnswers(answers: Record<string, string>): void {
  quote.set(touch(quote.get(), { finder: answers }));
}

export function clearQuote(): void {
  quote.set(emptyQuote());
}

export function toggleCompare(id: string, displayName: string): void {
  const ids = compareIds.get();
  if (ids.includes(id)) {
    compareIds.set(ids.filter((x) => x !== id));
    announcement.set(`${displayName} removed from compare. ${ids.length - 1} selected.`);
  } else if (ids.length < COMPARE_MAX) {
    compareIds.set([...ids, id]);
    announcement.set(`${displayName} added to compare. ${ids.length + 1} selected.`);
  } else {
    announcement.set('You can compare up to 3 phones.');
  }
}

export function clearCompare(): void {
  compareIds.set([]);
}
