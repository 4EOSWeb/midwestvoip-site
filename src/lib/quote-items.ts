import { QTY_MAX } from './stores';
import type { LineView } from './mail/templates';

export interface CatalogEntry {
  name: string;
  kind: 'product' | 'accessory';
}

export interface ParsedItems {
  lines: (LineView & { kind: 'product' | 'accessory' })[];
  dropped: number;
}

/**
 * Re-checks what the browser sent against the catalog. Unknown ids are dropped, quantities are
 * clamped to 1-500, and a product and an accessory with the same id stay separate.
 */
export function parseItems(raw: string, catalog: Map<string, CatalogEntry>): ParsedItems {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return { lines: [], dropped: 0 };
  }
  if (!Array.isArray(data)) return { lines: [], dropped: 0 };
  const lines: ParsedItems['lines'] = [];
  let dropped = 0;
  for (const entry of data.slice(0, 100)) {
    if (typeof entry !== 'object' || entry === null) {
      dropped += 1;
      continue;
    }
    const { id, kind, qty } = entry as Record<string, unknown>;
    const k = kind === 'accessory' ? 'accessory' : 'product';
    const known = typeof id === 'string' ? catalog.get(`${k}:${id}`) : undefined;
    if (typeof id !== 'string' || !known) {
      dropped += 1;
      continue;
    }
    const q = Math.min(QTY_MAX, Math.max(1, Math.floor(Number(qty)) || 1));
    const existing = lines.find((l) => l.id === id && l.kind === k);
    if (existing) existing.qty = Math.min(QTY_MAX, existing.qty + q);
    else lines.push({ id, kind: k, name: known.name, qty: q });
  }
  return { lines, dropped };
}

export function parseFinder(raw: string | undefined): Record<string, string> | undefined {
  if (!raw) return undefined;
  try {
    const data = JSON.parse(raw) as unknown;
    if (typeof data !== 'object' || data === null || Array.isArray(data)) return undefined;
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(data)) {
      if (['r', 'l', 'w', 'm', 'p', 's'].includes(k) && typeof v === 'string')
        out[k] = v.slice(0, 80);
    }
    return out;
  } catch {
    return undefined;
  }
}
