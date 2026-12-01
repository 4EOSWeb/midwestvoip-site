import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  canonicalPath,
  descriptionIssues,
  duplicateIssues,
  isNoindexPath,
  ogImagePath,
  ogSlug,
  shortTitle,
  titleIssues,
} from '~/lib/seo';

describe('canonicalPath', () => {
  it('lowercases and drops query, hash and trailing slash', () => {
    expect(canonicalPath('/Products/IP-Phones/?color=black#top')).toBe('/products/ip-phones');
    expect(canonicalPath('/')).toBe('/');
    expect(canonicalPath('')).toBe('/');
  });
});

describe('social image names', () => {
  it('maps paths to file names', () => {
    expect(ogSlug('/')).toBe('home');
    expect(ogSlug('/phone-systems/hosted/')).toBe('phone-systems-hosted');
    expect(ogImagePath('/products/ip-phones/yealink-t46s')).toBe(
      '/og/products-ip-phones-yealink-t46s.png',
    );
  });
});

describe('length checks', () => {
  it('warns on long titles and out-of-range descriptions', () => {
    expect(titleIssues('Short title')).toEqual([]);
    expect(titleIssues('x'.repeat(61))[0]?.level).toBe('warn');
    expect(titleIssues('')[0]?.level).toBe('error');
    expect(descriptionIssues('x'.repeat(130))).toEqual([]);
    expect(descriptionIssues('x'.repeat(50))[0]?.level).toBe('warn');
    expect(descriptionIssues('x'.repeat(200))[0]?.level).toBe('warn');
  });
});

describe('duplicateIssues', () => {
  it('flags repeated titles and descriptions regardless of case', () => {
    const errors = duplicateIssues([
      { path: '/a', title: 'Same', description: 'One' },
      { path: '/b', title: 'same', description: 'Two' },
      { path: '/c', title: 'Other', description: 'one' },
    ]);
    expect(errors).toHaveLength(2);
    expect(errors[0]).toContain('/a and /b');
    expect(errors[1]).toContain('/a and /c');
  });

  it('passes when everything is unique', () => {
    expect(
      duplicateIssues([
        { path: '/a', title: 'A', description: 'a' },
        { path: '/b', title: 'B', description: 'b' },
      ]),
    ).toEqual([]);
  });
});

describe('noindex paths', () => {
  it('covers thanks, compare, dev and api', () => {
    for (const p of ['/quote/thanks', '/compare', '/dev/kitchen-sink', '/api/x', '/healthz']) {
      expect(isNoindexPath(p)).toBe(true);
    }
    for (const p of ['/', '/quote', '/contact', '/products/ip-phones']) {
      expect(isNoindexPath(p)).toBe(false);
    }
  });
});

describe('shortTitle', () => {
  it('drops the site suffix', () => {
    expect(shortTitle('Keep Your Business Phone Number | Midwest VoIP')).toBe(
      'Keep Your Business Phone Number',
    );
  });
});

describe.runIf(existsSync('dist/client/sitemap-0.xml'))('built site', () => {
  it('has no duplicate titles or descriptions and valid structured data', () => {
    expect(() =>
      execFileSync('node', ['scripts/check-seo.mjs', '--quiet'], { stdio: 'pipe' }),
    ).not.toThrow();
  });
});
