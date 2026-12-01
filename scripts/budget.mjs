import { chromium } from '@playwright/test';
import { gzipSync } from 'node:zlib';
const b = await chromium.launch({
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist'],
});
for (const [label, lowpower, w] of [
  ['mobile375', false, 375],
  ['desktop-no3d', true, 1440],
  ['desktop-3d', false, 1440],
]) {
  const ctx = await b.newContext({ viewport: { width: w, height: 900 } });
  if (lowpower)
    await ctx.addInitScript(() =>
      Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 2 }),
    );
  const page = await ctx.newPage();
  const res = [];
  page.on('response', async (r) => {
    try {
      const buf = await r.body();
      res.push([
        r.url().replace('http://127.0.0.1:4321', ''),
        r.request().resourceType(),
        gzipSync(buf).length,
      ]);
    } catch {
      // body unavailable (redirect or aborted request)
    }
  });
  await page.goto('http://127.0.0.1:4321/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  const sum = (t) => res.filter((x) => x[1] === t).reduce((a, x) => a + x[2], 0);
  console.log(
    label,
    'js',
    sum('script'),
    'css',
    sum('stylesheet'),
    'img',
    sum('image'),
    'font',
    sum('font'),
    'doc',
    sum('document'),
    'total',
    res.reduce((a, x) => a + x[2], 0),
  );
  if (label === 'desktop-3d')
    console.log(
      res
        .filter((x) => x[1] === 'script')
        .map((x) => x.join(' '))
        .join('\n'),
    );
  await ctx.close();
}
await b.close();
