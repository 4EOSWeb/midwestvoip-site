import { beforeEach, describe, expect, it } from 'vitest';
import {
  QTY_MAX,
  addToQuote,
  clearQuote,
  clearCompare,
  compareIds,
  quote,
  quoteCount,
  removeFromQuote,
  sanitizeQuote,
  setPortingNumbers,
  setQuoteQty,
  toggleCompare,
  toggleService,
} from '../../src/lib/stores';

beforeEach(() => {
  clearQuote();
  clearCompare();
});

describe('quote store', () => {
  it('adds a line and checks installation by default on a fresh quote', () => {
    addToQuote('yealink-t46s', 'product', 'Yealink T46S');
    expect(quote.get().lines).toEqual([{ id: 'yealink-t46s', kind: 'product', qty: 1 }]);
    expect(quote.get().services).toEqual(['install']);
  });

  it('merges quantities for the same product', () => {
    addToQuote('a', 'product', 'A', 2);
    addToQuote('a', 'product', 'A', 3);
    expect(quote.get().lines).toHaveLength(1);
    expect(quoteCount.get()).toBe(5);
  });

  it('keeps a product and an accessory with the same id separate', () => {
    addToQuote('a', 'product', 'A');
    addToQuote('a', 'accessory', 'A');
    expect(quote.get().lines).toHaveLength(2);
  });

  it('clamps quantity to the maximum', () => {
    addToQuote('a', 'product', 'A', 9999);
    expect(quote.get().lines[0]?.qty).toBe(QTY_MAX);
    setQuoteQty('a', 'product', 100000);
    expect(quote.get().lines[0]?.qty).toBe(QTY_MAX);
  });

  it('removes a line when quantity drops to zero or on remove', () => {
    addToQuote('a', 'product', 'A');
    addToQuote('b', 'product', 'B');
    setQuoteQty('a', 'product', 0);
    expect(quote.get().lines.map((l) => l.id)).toEqual(['b']);
    removeFromQuote('b', 'product', 'B');
    expect(quote.get().lines).toEqual([]);
  });

  it('toggles services without duplicates and stores porting numbers', () => {
    toggleService('porting', true);
    toggleService('porting', true);
    expect(quote.get().services.filter((s) => s === 'porting')).toHaveLength(1);
    setPortingNumbers(12);
    expect(quote.get().portingNumbers).toBe(12);
    toggleService('porting', false);
    expect(quote.get().services).not.toContain('porting');
  });
});

describe('sanitizeQuote (migration of stored data)', () => {
  it('returns an empty quote for junk', () => {
    expect(sanitizeQuote(null).lines).toEqual([]);
    expect(sanitizeQuote('nope').lines).toEqual([]);
    expect(sanitizeQuote({ lines: 'x' }).lines).toEqual([]);
  });

  it('drops malformed lines and clamps quantities', () => {
    const q = sanitizeQuote({
      v: 1,
      lines: [
        { id: 'a', kind: 'product', qty: 7 },
        { id: 'b', kind: 'product', qty: 9999 },
        { id: 5, kind: 'product', qty: 1 },
        { id: 'c', kind: 'weird', qty: 1 },
      ],
      services: ['install', 'bogus'],
    });
    expect(q.lines.map((l) => [l.id, l.qty])).toEqual([
      ['a', 7],
      ['b', QTY_MAX],
    ]);
    expect(q.services).toEqual(['install']);
  });
});

describe('compare store', () => {
  it('holds at most three phones', () => {
    for (const id of ['a', 'b', 'c', 'd']) toggleCompare(id, id);
    expect(compareIds.get()).toEqual(['a', 'b', 'c']);
    toggleCompare('b', 'b');
    expect(compareIds.get()).toEqual(['a', 'c']);
  });
});
