import { defineConfig } from 'astro/config';
import preact from '@astrojs/preact';
import node from '@astrojs/node';
import sitemap from '@astrojs/sitemap';
import mdx from '@astrojs/mdx';
import icon from 'astro-icon';
import { readFileSync, existsSync } from 'node:fs';

const redirectsPath = new URL('./src/config/redirects.generated.json', import.meta.url);
const redirects = existsSync(redirectsPath) ? JSON.parse(readFileSync(redirectsPath, 'utf8')) : {};

const site = process.env.SITE_URL || 'https://www.midwestvoip.com';

export default defineConfig({
  site,
  output: 'static',
  adapter: node({ mode: 'standalone' }),
  trailingSlash: 'never',
  redirects,
  build: { format: 'directory' },
  prefetch: { prefetchAll: false, defaultStrategy: 'hover' },
  integrations: [
    preact({ compat: false }),
    mdx(),
    icon(),
    sitemap({
      filter: (page) => !/\/(quote\/thanks|compare|404|dev\/|dev$|healthz|api\/)/.test(page),
      customPages: [`${site.replace(/\/$/, '')}/contact`, `${site.replace(/\/$/, '')}/quote`],
    }),
  ],
  devToolbar: { enabled: false },
  vite: { build: { cssCodeSplit: true } },
});
