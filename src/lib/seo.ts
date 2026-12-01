import og from '~/config/og.json';

export const TITLE_MAX = 60;
export const DESCRIPTION_MIN = 110;
export const DESCRIPTION_MAX = 160;

/** Query strings and trailing slashes never belong in a canonical path. */
export function canonicalPath(path: string): string {
  const clean = (path.split(/[?#]/)[0] ?? '/').toLowerCase().replace(/\/+$/, '');
  return clean === '' ? '/' : clean;
}

/** Social image name for a page path: "/" is "home", "/phone-systems/hosted" is "phone-systems-hosted". */
export function ogSlug(path: string): string {
  const clean = canonicalPath(path);
  return clean === '/' ? 'home' : clean.slice(1).replace(/\//g, '-');
}

export function ogImagePath(path: string): string {
  return `/og/${ogSlug(path)}.png`;
}

export const onDemandOgPages = og.onDemand as Record<string, string>;

export interface SeoIssue {
  level: 'error' | 'warn';
  message: string;
}

export function titleIssues(title: string): SeoIssue[] {
  const issues: SeoIssue[] = [];
  if (!title.trim()) issues.push({ level: 'error', message: 'Title is empty.' });
  else if (title.length > TITLE_MAX) {
    issues.push({
      level: 'warn',
      message: `Title is ${title.length} characters (max ${TITLE_MAX}).`,
    });
  }
  return issues;
}

export function descriptionIssues(description: string): SeoIssue[] {
  const issues: SeoIssue[] = [];
  if (!description.trim()) issues.push({ level: 'error', message: 'Description is empty.' });
  else if (description.length < DESCRIPTION_MIN || description.length > DESCRIPTION_MAX) {
    issues.push({
      level: 'warn',
      message: `Description is ${description.length} characters (aim for ${DESCRIPTION_MIN} to ${DESCRIPTION_MAX}).`,
    });
  }
  return issues;
}

export interface PageMeta {
  path: string;
  title: string;
  description: string;
}

/** Returns an error for each title or description used on more than one page. */
export function duplicateIssues(pages: PageMeta[]): string[] {
  const errors: string[] = [];
  for (const key of ['title', 'description'] as const) {
    const seen = new Map<string, string>();
    for (const p of pages) {
      const value = p[key].trim().toLowerCase();
      const first = seen.get(value);
      if (first) errors.push(`Duplicate ${key} on ${first} and ${p.path}: "${p[key]}"`);
      else seen.set(value, p.path);
    }
  }
  return errors;
}

/** Pages that must stay out of search results and the sitemap. */
export function isNoindexPath(path: string): boolean {
  const p = canonicalPath(path);
  return (
    p === '/compare' ||
    p === '/quote/thanks' ||
    p === '/404' ||
    p === '/healthz' ||
    p.startsWith('/dev/') ||
    p === '/dev' ||
    p.startsWith('/api/')
  );
}

/** The visible name of a page, without the site suffix, for social images. */
export function shortTitle(title: string): string {
  return title.split(' | ')[0]?.trim() || title;
}
