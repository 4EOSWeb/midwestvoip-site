import { describe, expect, it } from 'vitest';
import {
  clampCalls,
  estimate,
  formatMbps,
  neededMbps,
  verdictFor,
  MAX_CALLS,
} from '../../src/lib/bandwidth';

describe('bandwidth', () => {
  it('plans 2.4 Mbps for 20 calls', () => {
    expect(neededMbps(20)).toBeCloseTo(2.4, 10);
    expect(formatMbps(neededMbps(20))).toBe('2.4');
  });

  it('clamps call counts to 1 to 200', () => {
    expect(clampCalls(0)).toBe(1);
    expect(clampCalls(-5)).toBe(1);
    expect(clampCalls(Number.NaN)).toBe(1);
    expect(clampCalls(999)).toBe(MAX_CALLS);
    expect(clampCalls(12.6)).toBe(13);
  });

  it('draws verdict lines at 25 and 50 percent', () => {
    expect(verdictFor(0.2499)).toBe('comfortable');
    expect(verdictFor(0.25)).toBe('tight');
    expect(verdictFor(0.5)).toBe('tight');
    expect(verdictFor(0.5001)).toBe('talk-to-us');
  });

  it('judges by the slower direction', () => {
    const r = estimate(20, 100, 10);
    expect(r.usage).toBeCloseTo(0.24, 5);
    expect(r.verdict).toBe('comfortable');
    expect(estimate(20, 5, 100).verdict).toBe('tight');
    expect(estimate(20, 3, 3).verdict).toBe('talk-to-us');
  });

  it('gives no verdict without a usable speed', () => {
    expect(estimate(10).verdict).toBeUndefined();
    expect(estimate(10, 0, undefined).verdict).toBeUndefined();
    expect(estimate(10, Number.NaN, -4).verdict).toBeUndefined();
  });

  it('uses a single speed when only one is given', () => {
    expect(estimate(20, undefined, 10).verdict).toBe('comfortable');
  });

  it('formats large values as whole numbers', () => {
    expect(formatMbps(24)).toBe('24');
    expect(formatMbps(0.12)).toBe('0.1');
  });
});
