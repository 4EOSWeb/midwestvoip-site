import { describe, expect, it } from 'vitest';
import { cleanProps, resolveProvider, shouldTrack, track } from '~/lib/analytics';

describe('analytics', () => {
  it('defaults to off for unknown providers', () => {
    expect(resolveProvider(undefined)).toBe('none');
    expect(resolveProvider('ga4')).toBe('none');
    expect(resolveProvider(' Plausible ')).toBe('plausible');
  });

  it('honors Global Privacy Control', () => {
    expect(shouldTrack('plausible', true)).toBe(false);
    expect(shouldTrack('none', false)).toBe(false);
    expect(shouldTrack('plausible', false)).toBe(true);
  });

  it('drops anything that looks personal', () => {
    expect(
      cleanProps({
        location: 'footer',
        email: 'a@b.com',
        phone: '(260) 555-0100',
        n: 3,
        nested: { a: 1 },
        long: 'x'.repeat(81),
      }),
    ).toEqual({ location: 'footer', n: 3 });
  });

  it('does nothing outside a browser', () => {
    expect(() => track('click_to_call', { location: 'footer' })).not.toThrow();
  });
});
