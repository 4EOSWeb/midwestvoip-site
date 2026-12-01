#!/usr/bin/env node
/**
 * Capture full-page screenshots at the QA widths.
 * Usage: node scripts/shots.mjs <outDir> <path> [path...]   (BASE defaults to http://127.0.0.1:4321)
 */
import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

const [outDir, ...paths] = process.argv.slice(2);
if (!outDir || paths.length === 0) {
  console.error('Usage: node scripts/shots.mjs <outDir> <path> [path...]');
  process.exit(1);
}
const base = process.env.BASE ?? 'http://127.0.0.1:4321';
const widths = (process.env.WIDTHS ?? '375,768,1024,1440').split(',').map(Number);
await mkdir(outDir, { recursive: true });

const browser = await chromium.launch();
for (const path of paths) {
  for (const width of widths) {
    const context = await browser.newContext({
      viewport: { width, height: 900 },
      reducedMotion: 'reduce',
    });
    const page = await context.newPage();
    await page.goto(base + path, { waitUntil: 'networkidle' });
    await page.evaluate('document.fonts.ready');
    const name = `${path === '/' ? 'home' : path.replace(/^\//, '').replace(/[^a-z0-9]+/gi, '-')}-${width}.png`;
    await page.screenshot({ path: `${outDir}/${name}`, fullPage: true });
    await context.close();
    console.log(`${outDir}/${name}`);
  }
}
await browser.close();
