import { beforeEach, describe, expect, it } from 'vitest';
import {
  REF_PATTERN,
  allowRequest,
  clientIp,
  looksLikeSpam,
  makeRef,
  resetRateLimit,
} from '../../src/lib/protect';
import { parseFinder, parseItems, type CatalogEntry } from '../../src/lib/quote-items';

describe('spam checks', () => {
  const now = 1_000_000;
  it('rejects a filled honeypot', () => {
    expect(looksLikeSpam({ website: 'http://spam', startedAt: String(now - 60_000) }, now)).toBe(
      true,
    );
  });
  it('rejects submissions under three seconds', () => {
    expect(looksLikeSpam({ startedAt: String(now - 2999) }, now)).toBe(true);
    expect(looksLikeSpam({ startedAt: String(now - 3000) }, now)).toBe(false);
  });
  it('rejects a missing or junk timestamp', () => {
    expect(looksLikeSpam({}, now)).toBe(true);
    expect(looksLikeSpam({ startedAt: 'abc' }, now)).toBe(true);
  });
});

describe('rate limit', () => {
  beforeEach(resetRateLimit);
  it('allows ten per hour per address and then blocks', () => {
    const t = 5_000_000;
    for (let i = 0; i < 10; i += 1) expect(allowRequest('1.2.3.4', t + i, 10)).toBe(true);
    expect(allowRequest('1.2.3.4', t + 11, 10)).toBe(false);
    expect(allowRequest('5.6.7.8', t + 11, 10)).toBe(true);
  });
  it('frees the address after an hour', () => {
    const t = 5_000_000;
    for (let i = 0; i < 10; i += 1) allowRequest('1.2.3.4', t, 10);
    expect(allowRequest('1.2.3.4', t + 3_600_001, 10)).toBe(true);
  });
});

describe('client address and references', () => {
  it('ignores forwarded headers unless the proxy is trusted', () => {
    const req = new Request('http://x', { headers: { 'x-forwarded-for': '9.9.9.9, 1.1.1.1' } });
    expect(clientIp(req, '10.0.0.1')).toBe('10.0.0.1');
  });
  it('makes references in the expected shape', () => {
    for (let i = 0; i < 50; i += 1) expect(makeRef()).toMatch(REF_PATTERN);
  });
});

describe('parseItems', () => {
  const catalog = new Map<string, CatalogEntry>([
    ['product:a', { name: 'Phone A', kind: 'product' }],
    ['accessory:a', { name: 'Adapter A', kind: 'accessory' }],
  ]);
  it('keeps known lines, drops unknown ids and clamps quantities', () => {
    const out = parseItems(
      JSON.stringify([
        { id: 'a', kind: 'product', qty: 9999 },
        { id: 'a', kind: 'accessory', qty: 0 },
        { id: 'ghost', kind: 'product', qty: 2 },
        'junk',
      ]),
      catalog,
    );
    expect(out.lines).toEqual([
      { id: 'a', kind: 'product', name: 'Phone A', qty: 500 },
      { id: 'a', kind: 'accessory', name: 'Adapter A', qty: 1 },
    ]);
    expect(out.dropped).toBe(2);
  });
  it('merges duplicate lines', () => {
    const out = parseItems(
      JSON.stringify([
        { id: 'a', kind: 'product', qty: 2 },
        { id: 'a', kind: 'product', qty: 3 },
      ]),
      catalog,
    );
    expect(out.lines[0]?.qty).toBe(5);
  });
  it('returns nothing for invalid JSON', () => {
    expect(parseItems('{nope', catalog).lines).toEqual([]);
    expect(parseItems('{"a":1}', catalog).lines).toEqual([]);
  });
  it('keeps only known finder keys', () => {
    expect(parseFinder(JSON.stringify({ r: 'office', evil: 'x', l: 6 }))).toEqual({ r: 'office' });
    expect(parseFinder('nope')).toBeUndefined();
  });
});
