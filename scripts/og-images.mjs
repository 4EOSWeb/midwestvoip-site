#!/usr/bin/env node
/**
 * Renders 1200 x 630 social images into dist/client/og at build time (BUILD_PROMPT 19.4).
 * Reads each built page's og:url, og:image and og:title, so every page gets its own image.
 * Product pages show the product photo on a plinth.
 */
import { readFile, readdir, writeFile, mkdir } from 'node:fs/promises';
import { join, dirname, resolve } from 'node:path';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import sharp from 'sharp';

const DIST = 'dist/client';
const OUT = join(DIST, 'og');
const INK = '#161c2a';
const INK_RAISED = '#232b3d';
const PAPER = '#f4f6fa';
const MUTED = '#b4bccd';
const AMBER = '#f0b429';
const GREEN = '#3fb86f';
const KEY_OFF = '#6b7590';

const fonts = await Promise.all([
  loadFont('big-shoulders-display', 800, 'Big Shoulders Display'),
  loadFont('atkinson-hyperlegible-next', 500, 'Atkinson Hyperlegible Next'),
]);

async function loadFont(pkg, weight, name) {
  const file = `node_modules/@fontsource/${pkg}/files/${pkg}-latin-${weight}-normal.woff`;
  return { name, data: await readFile(file), weight, style: 'normal' };
}

async function walk(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true }).catch(() => [])) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (['_astro', 'data', 'docs', 'fonts', 'og', 'dev'].includes(entry.name)) continue;
      out.push(...(await walk(full)));
    } else if (entry.name.endsWith('.html')) out.push(full);
  }
  return out;
}

const meta = (html, property) =>
  html.match(new RegExp(`<meta property="${property}" content="([^"]*)"`))?.[1];
const decode = (s) =>
  s
    .replace(/&amp;/g, '&')
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');

const h = (type, style, children, props = {}) => ({
  type,
  props: { style: { display: 'flex', ...style }, children, ...props },
});

function keyMotif() {
  const keys = [GREEN, AMBER, KEY_OFF, KEY_OFF, KEY_OFF];
  return h(
    'div',
    { gap: 14, alignItems: 'center' },
    keys.map((c, i) =>
      h('div', { alignItems: 'center', gap: 10 }, [
        h('div', { width: 16, height: 16, borderRadius: 4, background: c }),
        h('div', { width: i === 0 ? 120 : 70, height: 6, background: INK_RAISED }),
      ]),
    ),
  );
}

function logo() {
  return h('div', { alignItems: 'center', gap: 16 }, [
    h('div', { flexDirection: 'column', gap: 6 }, [
      h('div', { width: 20, height: 20, borderRadius: 4, background: AMBER }),
      h('div', { width: 20, height: 20, borderRadius: 4, background: GREEN }),
      h('div', { width: 20, height: 20, borderRadius: 4, background: KEY_OFF }),
    ]),
    h(
      'div',
      { fontFamily: 'Big Shoulders Display', fontWeight: 800, fontSize: 44, color: PAPER },
      'Midwest VoIP',
    ),
  ]);
}

function card(title, photo) {
  const size = photo ? 76 : title.length > 52 ? 76 : title.length > 34 ? 92 : 108;
  const text = h('div', { flexDirection: 'column', justifyContent: 'center', flex: 1, gap: 20 }, [
    h(
      'div',
      {
        fontFamily: 'Big Shoulders Display',
        fontWeight: 800,
        fontSize: size,
        lineHeight: 1,
        color: PAPER,
        maxWidth: photo ? 660 : 1000,
      },
      title,
    ),
  ]);
  const body = photo
    ? h('div', { flex: 1, alignItems: 'center', gap: 40 }, [
        text,
        h(
          'div',
          {
            width: 380,
            height: 380,
            background: PAPER,
            borderRadius: 8,
            alignItems: 'center',
            justifyContent: 'center',
          },
          [
            {
              type: 'img',
              props: { src: photo, width: 300, height: 300, style: { objectFit: 'contain' } },
            },
          ],
        ),
      ])
    : text;
  return h(
    'div',
    {
      width: 1200,
      height: 630,
      boxSizing: 'border-box',
      background: INK,
      padding: 64,
      flexDirection: 'column',
      gap: 24,
    },
    [
      logo(),
      body,
      h('div', { justifyContent: 'space-between', alignItems: 'center' }, [
        keyMotif(),
        h(
          'div',
          { fontFamily: 'Atkinson Hyperlegible Next', fontSize: 28, color: MUTED },
          'midwestvoip.com',
        ),
      ]),
    ],
  );
}

async function productPhoto(slug) {
  try {
    const json = JSON.parse(await readFile(`src/content/products/${slug}.json`, 'utf8'));
    const rel = json.images?.[0]?.src;
    if (!rel) return undefined;
    const file = resolve(dirname(`src/content/products/${slug}.json`), rel);
    const png = await sharp(file).resize({ height: 600, fit: 'inside' }).png().toBuffer();
    return `data:image/png;base64,${png.toString('base64')}`;
  } catch {
    return undefined;
  }
}

async function render(name, title, photo) {
  const svg = await satori(card(title, photo), { width: 1200, height: 630, fonts });
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: 1200 } }).render().asPng();
  await writeFile(join(OUT, `${name}.png`), png);
}

const jobs = new Map();
for (const file of await walk(DIST)) {
  const html = await readFile(file, 'utf8');
  const image = meta(html, 'og:image');
  const title = meta(html, 'og:title');
  const url = meta(html, 'og:url');
  if (!image || !title || !url) continue;
  const name = new URL(image).pathname.replace(/^\/og\//, '').replace(/\.png$/, '');
  const path = new URL(url).pathname;
  jobs.set(name, { title: decode(title).split(' | ')[0], path });
}

const onDemand = JSON.parse(await readFile('src/config/og.json', 'utf8')).onDemand;
for (const [path, title] of Object.entries(onDemand)) {
  const name = path === '/' ? 'home' : path.slice(1).replace(/\//g, '-');
  if (!jobs.has(name)) jobs.set(name, { title, path });
}
jobs.set('default', { title: 'Business phone systems in Fort Wayne', path: '/' });

await mkdir(OUT, { recursive: true });
let count = 0;
for (const [name, { title, path }] of jobs) {
  const product = path.match(/^\/products\/[^/]+\/([^/]+)$/);
  await render(name, title, product ? await productPhoto(product[1]) : undefined);
  count += 1;
}
console.log(`og-images: wrote ${count} images to ${OUT}`);
